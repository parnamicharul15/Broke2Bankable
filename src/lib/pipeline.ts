import {
  BetaTester,
  ChatMessage,
  FounderProfile,
  LangCode,
  PipelineTrace,
} from "../types/b2b";
import { detectLanguage } from "./i18n";
import { retrieveRagChunks } from "./ragData";

export interface JevComputedStats {
  marginPerUnit: number;
  marginPct: number;
  affordableUnits: number;
  dailyOrdersFor10k: number;
  paybackDays: number;
  gstThresholdRupees: number;
  gstLabel: string;
  projectedAnnualTurnover: number;
  gstStatus: "EXEMPT" | "APPROACHING" | "REGISTER";
  totalCapExLean: number;
  totalCapExSaved: number;
}

export function computeJevUnitStats(profile: FounderProfile): JevComputedStats {
  const { sellingPrice, variableCost, fixedDailyCost, gstCategory } =
    profile.unitEconomics;
  const marginPerUnit = Math.max(1, sellingPrice - variableCost);
  const marginPct = Math.round((marginPerUnit / Math.max(1, sellingPrice)) * 100);
  const affordableUnits = Math.max(
    1,
    Math.floor(profile.capital / Math.max(1, variableCost))
  );
  const dailyOrdersFor10k = Math.max(
    1,
    Math.ceil((10000 / 30 + fixedDailyCost) / marginPerUnit)
  );
  const dailyNetAt10 = Math.max(1, dailyOrdersFor10k * marginPerUnit - fixedDailyCost);
  const totalCapExLean = profile.capExSwaps.reduce((a, s) => a + s.leanCost, 0);
  const totalCapExSaved = profile.capExSwaps.reduce((a, s) => a + s.saved, 0);
  const paybackDays = Math.max(
    1,
    Math.ceil(Math.max(500, totalCapExLean || profile.capital * 0.4) / dailyNetAt10)
  );
  const gstThresholdRupees = gstCategory === "services" ? 2000000 : 4000000;
  const projectedAnnualTurnover = dailyOrdersFor10k * sellingPrice * 300;
  const gstStatus =
    projectedAnnualTurnover >= gstThresholdRupees
      ? "REGISTER"
      : projectedAnnualTurnover >= gstThresholdRupees * 0.8
        ? "APPROACHING"
        : "EXEMPT";

  return {
    marginPerUnit,
    marginPct,
    affordableUnits,
    dailyOrdersFor10k,
    paybackDays,
    gstThresholdRupees,
    gstLabel: gstCategory === "services" ? "₹20 Lakh" : "₹40 Lakh",
    projectedAnnualTurnover,
    gstStatus,
    totalCapExLean,
    totalCapExSaved,
  };
}

export function diagnoseFunnelBottleneck(
  scans: number,
  interested: number,
  paid: number,
  repeat: number
): { stage: string; diagnosis: string; fix: string } {
  const interestRate = scans > 0 ? interested / scans : 0;
  const paidRate = interested > 0 ? paid / interested : 0;
  const repeatRate = paid > 0 ? repeat / paid : 0;

  if (scans < 15) {
    return {
      stage: "Top of Funnel (QR Visibility)",
      diagnosis: "Low scan volume — not enough campus eyes seeing your offer yet.",
      fix: "Print the A4 Campus Beta Poster and place it near mess exits, library stairs, and hostel boards.",
    };
  }
  if (interestRate < 0.35) {
    return {
      stage: "Poster → Interested",
      diagnosis: `Only ${Math.round(interestRate * 100)}% of scanners showed interest. Headline or price hook feels weak.`,
      fix: "Sharpen the beta headline around a crisp outcome (time saved, protein, price) and highlight 'Limited 25 Spots'.",
    };
  }
  if (paidRate < 0.45) {
    return {
      stage: "Interested → Paid Trial",
      diagnosis: `${Math.round(paidRate * 100)}% conversion to paid. Buyers may hesitate on portion size or payment friction.`,
      fix: "Test a smaller trial pack or instant UPI QR link in your WhatsApp follow-up [RAG:UPI-ZERO].",
    };
  }
  if (repeatRate < 0.25) {
    return {
      stage: "Paid → Repeat Order",
      diagnosis: `Repeat rate is ${Math.round(repeatRate * 100)}% (below 25% PMF target [RAG:PMF-40]).`,
      fix: "Message the last 5 buyers on WhatsApp asking what single tweak would make them reorder weekly.",
    };
  }
  return {
    stage: "Strong Early PMF Signal",
    diagnosis: `Healthy funnel (${Math.round(repeatRate * 100)}% repeat rate [RAG:PMF-40]). Ready to expand radius.`,
    fix: "Document UPI receipts and start your free Udyam registration for Mudra Shishu readiness [RAG:UDYAM-FREE].",
  };
}

function classifyLocalRule(message: string): {
  isJevOnly: boolean;
  rule: string;
} {
  const lower = message.toLowerCase();
  if (/\b(gst|tax|turnover|लिट|लिमिट|வரி|কর)\b/.test(lower)) {
    return { isJevOnly: true, rule: "RULE_GST_THRESHOLD_CHECK" };
  }
  if (/\b(afford|units|kitne unit|பண்ண முடியும்|কতগুলো unit)\b/.test(lower)) {
    return { isJevOnly: true, rule: "RULE_AFFORDABLE_UNITS" };
  }
  if (
    /\b(10,?000|10k|daily target|profit target|தினசரி இலக்கு|দৈনিক টার্গেট)\b/.test(
      lower
    )
  ) {
    return { isJevOnly: true, rule: "RULE_DAILY_TARGET_10K" };
  }
  if (/\b(payback|recover|break.?even|திரும்பப் பெறும்|পে-ব্যাক|कितने दिन)\b/.test(lower)) {
    return { isJevOnly: true, rule: "RULE_PAYBACK_PERIOD_DAYS" };
  }
  return { isJevOnly: false, rule: "RULE_OPEN_STRATEGY_TO_GEMMA4" };
}

function formatJevOnlyReply(
  rule: string,
  stats: JevComputedStats,
  profile: FounderProfile,
  lang: LangCode
): string {
  const fmt = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
  const ragId =
    profile.unitEconomics.gstCategory === "services"
      ? "[RAG:GST-20L]"
      : "[RAG:GST-40L]";

  if (rule === "RULE_GST_THRESHOLD_CHECK") {
    if (lang === "hi") {
      return `**GST Check (${stats.gstStatus})**: आपके ${profile.unitEconomics.gstCategory} बिज़नेस के लिए सालाना छूट लिमिट **${stats.gstLabel}** है ${ragId}। अभी अनुमानित सालाना टर्नओवर ${fmt(stats.projectedAnnualTurnover)} है — इसलिए Day 1 पर GST एजेंट को पैसे देने की ज़रूरत नहीं, बस फ्री Udyam रजिस्ट्रेशन करें [RAG:UDYAM-FREE]।`;
    }
    if (lang === "ta") {
      return `**GST சரிபார்ப்பு (${stats.gstStatus})**: உங்கள் வணிகத்திற்கு ஆண்டு விலக்கு வரம்பு **${stats.gstLabel}** ${ragId}. தற்போதைய கணிப்பு ${fmt(stats.projectedAnnualTurnover)}. எனவே முதல் நாளில் GST அவசியமில்லை; இலவச Udyam பதிவு செய்யுங்கள் [RAG:UDYAM-FREE].`;
    }
    if (lang === "bn") {
      return `**GST চেক (${stats.gstStatus})**: আপনার ব্যবসার বার্ষিক ছাড়ের সীমা **${stats.gstLabel}** ${ragId}। আনুমানিক বার্ষিক টার্নওভার ${fmt(stats.projectedAnnualTurnover)} — তাই শুরুতেই GST লাগবে না, বিনামূল্যে Udyam রেজিস্ট্রেশন করুন [RAG:UDYAM-FREE]।`;
    }
    return `**GST Check (${stats.gstStatus})**: Intrastate ${profile.unitEconomics.gstCategory} ventures are exempt up to **${stats.gstLabel}/year** ${ragId}. At your projected turnover of ${fmt(stats.projectedAnnualTurnover)}/yr, focus on free Udyam registration and UPI QR receipts first [RAG:UDYAM-FREE] [RAG:UPI-ZERO].`;
  }

  if (rule === "RULE_AFFORDABLE_UNITS") {
    if (lang === "hi") {
      return `**Affordable Units**: ₹${profile.capital.toLocaleString("en-IN")} कैपिटल और ₹${profile.unitEconomics.variableCost}/unit लागत से आप एक बार में **${stats.affordableUnits} units** तैयार कर सकते हैं। बेचने पर कुल रेवेन्यू ${fmt(stats.affordableUnits * profile.unitEconomics.sellingPrice)} और मार्जिन ${stats.marginPct}% होगा [RAG:UNIT-ECON]।`;
    }
    return `**Affordable Batch**: With ${fmt(profile.capital)} capital and ${fmt(profile.unitEconomics.variableCost)} variable cost per unit, you can fund **${stats.affordableUnits} units** upfront. Selling that batch yields **${fmt(stats.affordableUnits * profile.unitEconomics.sellingPrice)}** revenue at a **${stats.marginPct}%** contribution margin [RAG:UNIT-ECON].`;
  }

  if (rule === "RULE_DAILY_TARGET_10K") {
    if (lang === "hi") {
      return `**₹10,000/महीना प्रॉफिट टारगेट**: ₹${stats.marginPerUnit}/unit मार्जिन और ₹${profile.unitEconomics.fixedDailyCost}/दिन फिक्स्ड खर्च के साथ आपको रोज़ सिर्फ़ **${stats.dailyOrdersFor10k} paid orders** चाहिए [RAG:UNIT-ECON]। पहले अपने 25 स्पॉट वाले कैंपस बीटा को भरने पर ध्यान दें!`;
    }
    return `**Target for ₹10,000/mo Profit**: With **${fmt(stats.marginPerUnit)}/unit** margin and ${fmt(profile.unitEconomics.fixedDailyCost)}/day fixed cost, you need **${stats.dailyOrdersFor10k} paid orders/day** [RAG:UNIT-ECON]. Lock 25 repeat campus buyers via WhatsApp first [RAG:PMF-40].`;
  }

  // RULE_PAYBACK_PERIOD_DAYS
  if (lang === "hi") {
    return `**Payback Period**: आपके लीन CapEx (${fmt(stats.totalCapExLean)}) की वसूली रोज़ ${stats.dailyOrdersFor10k} ऑर्डर पर लगभग **${stats.paybackDays} दिनों** में हो जाएगी। पारंपरिक सेटअप की तुलना में आपने **${fmt(stats.totalCapExSaved)}** बचाए हैं [RAG:UNIT-ECON]।`;
  }
  return `**Payback Estimate**: At ${stats.dailyOrdersFor10k} orders/day, your lean setup spend of **${fmt(stats.totalCapExLean)}** pays back in roughly **${stats.paybackDays} days**. Your CapEx swaps already preserved **${fmt(stats.totalCapExSaved)}** vs a traditional launch [RAG:UNIT-ECON].`;
}

export async function runCoFounderPipeline(params: {
  message: string;
  langSetting: LangCode | "auto";
  fallbackLang: LangCode;
  profile: FounderProfile;
  testers: BetaTester[];
  history: ChatMessage[];
  isProactive?: boolean;
}): Promise<{ reply: string; lang: LangCode; trace: PipelineTrace }> {
  const startedAt = performance.now();
  const detectedLang =
    params.langSetting === "auto"
      ? detectLanguage(params.message, params.fallbackLang)
      : params.langSetting;

  const stats = computeJevUnitStats(params.profile);
  const route = params.isProactive
    ? { isJevOnly: false, rule: "RULE_PROACTIVE_COFOUNDER_CHECKIN" }
    : classifyLocalRule(params.message);
  const ragChunks = retrieveRagChunks(
    `${params.message} ${params.profile.category} ${route.rule}`,
    3
  );

  const paidOrders = params.testers.filter(
    (t) => t.stage === "paid" || t.stage === "repeat"
  ).length;
  const repeatOrders = params.testers.filter((t) => t.stage === "repeat").length;

  const jevJson: Record<string, string | number | boolean> = {
    marginPerUnit: stats.marginPerUnit,
    marginPct: stats.marginPct,
    affordableUnits: stats.affordableUnits,
    dailyOrdersFor10k: stats.dailyOrdersFor10k,
    paybackDays: stats.paybackDays,
    gstStatus: stats.gstStatus,
    paidOrders,
    repeatOrders,
  };

  if (route.isJevOnly) {
    const reply = formatJevOnlyReply(
      route.rule,
      stats,
      params.profile,
      detectedLang
    );
    const latencyMs = Math.max(4, Math.round(performance.now() - startedAt));
    return {
      reply,
      lang: detectedLang,
      trace: {
        detectedLang,
        routerRule: route.rule,
        path: "JEV_ONLY",
        jevJson,
        ragChunks: ragChunks.map((c) => ({ id: c.id, title: c.title })),
        finalWriterSummary: "Deterministic Jev rule template (zero LLM spend)",
        latencyMs,
        estTokens: 0,
        rupeesSaved: 18,
      },
    };
  }

  // JEV_PLUS_GEMMA4 path via server-side Gemini endpoint
  const res = await fetch("/api/cofounder/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: params.message,
      lang: detectedLang,
      profile: params.profile,
      jevJson,
      ragChunks: ragChunks.map((c) => ({
        id: c.id,
        title: c.title,
        summary: c.summary,
      })),
      history: params.history.slice(-6).map((m) => ({
        role: m.role,
        text: m.text,
      })),
      isProactive: params.isProactive,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Unable to reach Co-Founder AI.");
  }

  return {
    reply: data.reply,
    lang: detectedLang,
    trace: {
      detectedLang,
      routerRule: route.rule,
      path: "JEV_PLUS_GEMMA4",
      jevJson,
      ragChunks: ragChunks.map((c) => ({ id: c.id, title: c.title })),
      finalWriterSummary: "Grounded Gemma/Gemini response with [RAG:*] citations",
      latencyMs:
        typeof data.latencyMs === "number"
          ? data.latencyMs
          : Math.round(performance.now() - startedAt),
      estTokens: typeof data.estTokens === "number" ? data.estTokens : 240,
      rupeesSaved: typeof data.rupeesSaved === "number" ? data.rupeesSaved : 18,
    },
  };
}
