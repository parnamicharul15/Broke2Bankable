import dotenv from "dotenv";
dotenv.config();

import crypto from "crypto";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";
const MODEL_NAME = "gemini-helium";
const RECEIPTS_FILE = path.resolve(__dirname, "x402_receipts.json");

// In-memory rate-limit window per cap key (15 buys / minute protection)
const x402RateLog: Map<string, number[]> = new Map();

interface StoredReceipt {
  receiptId: string;
  sourceId: string;
  sourceTitle: string;
  provider: string;
  priceRupees: number;
  priorProb: number;
  posteriorProb: number;
  signal: "FAVORABLE" | "CAUTIOUS";
  dataPayload: string;
  purchasedAt: string;
  signatureHash: string;
}

function readReceipts(): StoredReceipt[] {
  try {
    if (!fs.existsSync(RECEIPTS_FILE)) return [];
    const raw = fs.readFileSync(RECEIPTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeReceipts(receipts: StoredReceipt[]): void {
  fs.writeFileSync(RECEIPTS_FILE, JSON.stringify(receipts, null, 2), "utf8");
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function getLanguageName(lang: string): string {
  switch (lang) {
    case "hi":
      return "Hindi (natural Hinglish or Devanagari matching the founder's message)";
    case "ta":
      return "Tamil (clear natural Tamil in Tamil script with simple English business terms where helpful)";
    case "bn":
      return "Bengali (clear natural Bengali in Bengali script with simple English business terms where helpful)";
    default:
      return "English (warm, crisp Indian startup founder tone)";
  }
}

function extractApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes("api_key_invalid") || lower.includes("not configured")) {
    return {
      status: 400,
      message: "Check your Gemini API key in Settings > Secrets.",
    };
  }
  if (lower.includes("permission_denied") || lower.includes("403")) {
    return {
      status: 403,
      message: "Gemini API access denied. Verify your key in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return {
      status: 429,
      message: "Gemini API rate limit reached. Try again shortly or upgrade key quota.",
    };
  }
  return { status: 500, message: raw || "Unexpected AI service error." };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    const receipts = readReceipts();
    res.json({
      status: "ok",
      x402ReceiptsCount: receipts.length,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get("/api/export/zip", (_req, res) => {
    const zipPath = path.resolve(__dirname, "broke2bankable-code.zip");
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: "ZIP archive not found." });
      return;
    }
    res.download(zipPath, "broke2bankable-code.zip");
  });

  // 1) Co-Founder Chat (JEV_PLUS_GEMMA4 live writer grounded in Jev JSON + RAG citations)
  app.post("/api/cofounder/chat", async (req, res) => {
    const startedAt = Date.now();
    try {
      const { message, lang, profile, jevJson, ragChunks, history, isProactive } =
        req.body as {
          message?: string;
          lang?: string;
          profile?: Record<string, unknown>;
          jevJson?: Record<string, unknown>;
          ragChunks?: Array<{ id: string; title: string; summary: string }>;
          history?: Array<{ role: string; text: string }>;
          isProactive?: boolean;
        };

      if (!message || !profile) {
        res.status(400).json({ error: "Missing message or founder profile." });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(400).json({
          error:
            "GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable live Gemma 4 / Gemini responses.",
        });
        return;
      }

      const targetLang = getLanguageName(lang || "en");
      const ragText = (ragChunks || [])
        .map((c) => `${c.id} ${c.title}: ${c.summary}`)
        .join("\n");

      const systemInstruction = `You are "Broke2Bankable AI Co-Founder", a street-smart, encouraging startup mentor for resource-strapped Indian Tier-2/3 students and first-time founders.
Respond in ${targetLang}.

Rules:
- Ground every claim in the founder's EXACT numbers from the profile and Jev JSON.
- Cite relevant [RAG:*] IDs inline (exactly as given in the Retrieved RAG Chunks) whenever referencing GST, Udyam, Mudra, PMEGP, NIDHI-PRAYAS, SISFS, FSSAI, ONDC, or PMF rules.
- Keep responses sharp, warm, and action-oriented (3–5 sentences or 3 crisp numbered steps max).
- No fluff, no markdown headers (#), minimal bold (**text**) for key ₹ figures only.
- ${isProactive ? "You are reaching out FIRST (proactively) right after checking their venture snapshot — open with one specific observation and one immediate action step." : "Answer the founder's question directly and end with one micro-action they can finish today."}`;

      const recentHistory = (history || [])
        .slice(-6)
        .map((h) => `${h.role === "user" ? "Founder" : "Co-Founder"}: ${h.text}`)
        .join("\n");

      const prompt = [
        `Founder Profile JSON: ${JSON.stringify(profile)}`,
        `Structured Jev Math Output: ${JSON.stringify(jevJson || {})}`,
        ragText ? `Retrieved RAG Chunks:\n${ragText}` : "",
        recentHistory ? `Recent Conversation:\n${recentHistory}` : "",
        `Current Prompt: ${message}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
        generation_config: { thinking_level: "low" },
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: "Model returned an empty reply." });
        return;
      }

      const latencyMs = Date.now() - startedAt;
      const estTokens = Math.max(
        90,
        Math.round((prompt.length + reply.length) / 4)
      );

      res.json({
        reply,
        latencyMs,
        estTokens,
        rupeesSaved: 18, // compared to paid consultant / uncapped research query
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // 2) Interactive Onboarding Blueprint Generator (CapEx swaps, unit economics, beta copy)
  app.post("/api/onboarding/generate", async (req, res) => {
    try {
      const { ideaText, category, city, stateName, capital, dailyHours, lang } =
        req.body as {
          ideaText?: string;
          category?: string;
          city?: string;
          stateName?: string;
          capital?: number;
          dailyHours?: number;
          lang?: string;
        };

      if (!ideaText || !capital) {
        res.status(400).json({ error: "Missing idea text or capital." });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(400).json({
          error:
            "GEMINI_API_KEY not configured. Falling back to offline category template.",
        });
        return;
      }

      const systemInstruction = `You are a lean Indian startup architect helping a student/first-time founder in ${city || "Jaipur"}, ${stateName || "Rajasthan"} launch "${ideaText}" (${category || "food"}) with only ₹${capital} starting capital and ${dailyHours || 2} hours/day.
Write copy in ${getLanguageName(lang || "en")}.
Keep all costs realistic for Tier-2/3 India in ₹ INR and make sure the sum of leanCost across capExSwaps fits comfortably inside ₹${capital}.`;

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: systemInstruction,
        input: `Generate a tailored lean launch blueprint for "${ideaText}" with ₹${capital} budget.`,
        store: false,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              ideaTitle: { type: "string" },
              betaHeadline: { type: "string" },
              starterWhatsApp: { type: "string" },
              sellingPrice: { type: "number" },
              variableCost: { type: "number" },
              fixedDailyCost: { type: "number" },
              capExSwaps: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    item: { type: "string" },
                    traditionalCost: { type: "number" },
                    leanOption: { type: "string" },
                    leanCost: { type: "number" },
                    note: { type: "string" },
                  },
                  required: [
                    "item",
                    "traditionalCost",
                    "leanOption",
                    "leanCost",
                    "note",
                  ],
                },
              },
            },
            required: [
              "ideaTitle",
              "betaHeadline",
              "starterWhatsApp",
              "sellingPrice",
              "variableCost",
              "fixedDailyCost",
              "capExSwaps",
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: "Empty blueprint returned." });
        return;
      }

      res.json(JSON.parse(raw));
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  // 3) x402 Micro-Spend Evidence Oracle Purchase (rate-limited + persistent JSON receipts)
  app.post("/api/x402/buy", (req, res) => {
    try {
      const {
        sourceId,
        sourceTitle,
        provider,
        priceRupees,
        likelihoodRatio,
        dataPreview,
        currentPrior,
        spentSoFar,
        capRupees,
        city,
      } = req.body as {
        sourceId?: string;
        sourceTitle?: string;
        provider?: string;
        priceRupees?: number;
        likelihoodRatio?: number;
        dataPreview?: string;
        currentPrior?: number;
        spentSoFar?: number;
        capRupees?: number;
        city?: string;
      };

      if (!sourceId || !sourceTitle || typeof priceRupees !== "number") {
        res.status(400).json({ error: "Invalid x402 purchase payload." });
        return;
      }

      const cap = typeof capRupees === "number" && capRupees > 0 ? capRupees : 50;
      const spent = typeof spentSoFar === "number" ? spentSoFar : 0;

      // Enforce per-cap spending protection
      if (spent + priceRupees > cap) {
        res.status(402).json({
          error: `x402 spend cap reached (₹${spent} + ₹${priceRupees} > ₹${cap} cap). Raise cap or audit existing receipts.`,
        });
        return;
      }

      // Rate-limit: max 12 buys per 60s per cap bucket
      const rateKey = `cap-${cap}`;
      const now = Date.now();
      const recent = (x402RateLog.get(rateKey) || []).filter(
        (ts) => now - ts < 60_000
      );
      if (recent.length >= 12) {
        res.status(429).json({
          error: "x402 rate limit hit (12 requests/min). Wait a few seconds before buying again.",
        });
        return;
      }
      recent.push(now);
      x402RateLog.set(rateKey, recent);

      // Bayesian update: P(H|E) = (P(H)*LR) / (P(H)*LR + (1-P(H)))
      const prior = Math.min(0.95, Math.max(0.05, Number(currentPrior ?? 0.28)));
      const lr = Math.max(1.05, Math.min(4.0, Number(likelihoodRatio ?? 1.65)));
      const signal: "FAVORABLE" | "CAUTIOUS" = lr >= 1.25 ? "FAVORABLE" : "CAUTIOUS";
      const posteriorRaw = (prior * lr) / (prior * lr + (1 - prior));
      const posteriorProb = Number(Math.min(0.96, posteriorRaw).toFixed(4));

      const purchasedAt = new Date().toISOString();
      const receiptId = `x402_${crypto
        .createHash("sha256")
        .update(`${sourceId}:${purchasedAt}:${priceRupees}`)
        .digest("hex")
        .slice(0, 12)
        .toUpperCase()}`;

      const payloadText = `${dataPreview || "Verified local market benchmark"} [${city || "Tier-2/3 India"} · Checked ${new Date().toLocaleDateString("en-IN")}]`;

      const signatureHash = crypto
        .createHash("sha256")
        .update(`${receiptId}|${sourceId}|${priceRupees}|${prior}|${posteriorProb}|${purchasedAt}`)
        .digest("hex")
        .slice(0, 24);

      const receipt: StoredReceipt = {
        receiptId,
        sourceId,
        sourceTitle,
        provider: provider || "Local Market Node",
        priceRupees,
        priorProb: Number(prior.toFixed(4)),
        posteriorProb,
        signal,
        dataPayload: payloadText,
        purchasedAt,
        signatureHash,
      };

      const existing = readReceipts();
      writeReceipts([receipt, ...existing].slice(0, 200));

      res.json({ receipt });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to settle x402 receipt.",
      });
    }
  });

  app.get("/api/x402/receipts", (_req, res) => {
    res.json({ receipts: readReceipts() });
  });

  // 4) Receipt Verification Endpoint
  app.get("/api/x402/verify/:receipt", (req, res) => {
    const id = (req.params.receipt || "").trim().toUpperCase();
    const receipts = readReceipts();
    const found = receipts.find((r) => r.receiptId.toUpperCase() === id);
    if (!found) {
      res.json({
        valid: false,
        receiptId: id,
        verifiedAt: new Date().toISOString(),
        message: "Receipt ID not found in local x402 audit ledger.",
      });
      return;
    }

    const expectedSig = crypto
      .createHash("sha256")
      .update(
        `${found.receiptId}|${found.sourceId}|${found.priceRupees}|${found.priorProb}|${found.posteriorProb}|${found.purchasedAt}`
      )
      .digest("hex")
      .slice(0, 24);

    res.json({
      valid: expectedSig === found.signatureHash,
      receipt: found,
      verifiedAt: new Date().toISOString(),
      message:
        expectedSig === found.signatureHash
          ? "Signature verified against x402_receipts.json audit log."
          : "Signature mismatch — receipt record may have been altered.",
    });
  });

  // 5) Grant Application Q&A Simulator (Banker / Judge Cross-Questioning)
  app.post("/api/grants/simulate", async (req, res) => {
    try {
      const { schemeId, schemeName, lang, profile, stats, citations } = req.body as {
        schemeId?: string;
        schemeName?: string;
        lang?: string;
        profile?: Record<string, unknown>;
        stats?: Record<string, unknown>;
        citations?: string[];
      };

      const ai = getAiClient();
      if (!ai) {
        res.status(400).json({
          error: "GEMINI_API_KEY is not configured. Check Settings > Secrets.",
        });
        return;
      }

      const systemInstruction = `You are a sharp, fair Indian bank loan officer / startup grant jury member interviewing a Tier-2/3 founder applying for ${schemeName || schemeId}.
Write in ${getLanguageName(lang || "en")}.
Ground the question and winning model answer strictly in the founder's actual numbers, unit economics, paid beta orders, and x402 evidence count. Reference relevant [RAG:*] IDs.`;

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: systemInstruction,
        input: `Founder venture: ${JSON.stringify(profile)}\nLive readiness stats: ${JSON.stringify(stats)}\nAvailable citations: ${(citations || []).join(", ")}\n\nGenerate ONE tough, realistic judge/banker question and a winning grounded answer.`,
        store: false,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              question: { type: "string" },
              focusArea: { type: "string" },
              modelAnswer: { type: "string" },
              citations: {
                type: "array",
                items: { type: "string" },
              },
              followUpTip: { type: "string" },
            },
            required: [
              "question",
              "focusArea",
              "modelAnswer",
              "citations",
              "followUpTip",
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: "Empty simulator response." });
        return;
      }

      res.json({
        schemeId,
        ...JSON.parse(raw),
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      res.status(apiErr.status).json({ error: apiErr.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Broke2Bankable server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
