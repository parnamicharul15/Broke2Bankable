import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Terminal,
} from "lucide-react";
import { LANG_PACKS } from "../lib/i18n";
import { computeJevUnitStats } from "../lib/pipeline";
import { AiBotAvatar } from "./AiBotAvatar";
import {
  ChatMessage,
  FounderProfile,
  LangCode,
  LangSetting,
  PipelineTrace,
} from "../types/b2b";

interface OverviewCoFounderProps {
  profile: FounderProfile;
  langSetting: LangSetting;
  effectiveLang: LangCode;
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  streakDays: number;
  x402Count: number;
  paidOrders: number;
  onSendMessage: (text: string) => void;
  onProactivePing: () => void;
  onOpenWizard: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function renderRichText(text: string) {
  return text.split(/\n+/).map((para, pIdx) => {
    const tokens = para.split(/(\*\*[^*]+\*\*|\[RAG:[A-Z0-9-]+\])/g);
    return (
      <p key={pIdx} className={pIdx > 0 ? "mt-2" : ""}>
        {tokens.map((tok, i) => {
          if (tok.startsWith("**") && tok.endsWith("**")) {
            return (
              <strong key={i} className="font-semibold">
                {tok.slice(2, -2)}
              </strong>
            );
          }
          if (tok.startsWith("[RAG:") && tok.endsWith("]")) {
            return (
              <span
                key={i}
                className="font-mono text-[11px] font-medium text-[#7DD3FC] bg-[#38BDF8]/15 px-1 py-0.5 rounded mx-0.5"
              >
                {tok}
              </span>
            );
          }
          return <span key={i}>{tok}</span>;
        })}
      </p>
    );
  });
}

export function OverviewCoFounder({
  profile,
  langSetting,
  effectiveLang,
  messages,
  loading,
  error,
  streakDays,
  x402Count,
  paidOrders,
  onSendMessage,
  onProactivePing,
  onOpenWizard,
}: OverviewCoFounderProps) {
  const [input, setInput] = useState("");
  const [traceOpen, setTraceOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [selectedTrace, setSelectedTrace] = useState<PipelineTrace | null>(
    null
  );
  const endRef = useRef<HTMLDivElement | null>(null);

  const pack = LANG_PACKS[effectiveLang];
  const stats = computeJevUnitStats(profile);

  const latestTrace =
    selectedTrace ||
    [...messages].reverse().find((m) => m.trace)?.trace ||
    null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSendMessage(input.trim());
    setInput("");
  };

  const handleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) return;
    const recog = new SpeechCtor();
    recog.lang = pack.speechLocale;
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    setListening(true);
    recog.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript;
      if (spoken) {
        setInput(spoken);
      }
    };
    recog.onerror = () => setListening(false);
    recog.onend = () => setListening(false);
    recog.start();
  };

  return (
    <div className="space-y-6 animate-enter">
      {/* Top Venture Hero Banner (Deep Forest Emerald) */}
      <section className="rounded-2xl bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs text-[#FCD34D]">
              {profile.city}, {profile.stateName} · {profile.dailyHours} hrs/day
              · {streakDays}-day sprint streak
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">
              {profile.ideaTitle}
            </h1>
            <p className="mt-2 text-sm text-slate-200 leading-relaxed">
              {profile.betaHeadline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onProactivePing}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#D97706] text-white hover:bg-[#B45309] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Proactive check-in
            </button>
            <button
              type="button"
              onClick={onOpenWizard}
              className="px-4 py-2.5 rounded-lg text-xs font-medium bg-white/10 text-white hover:bg-white/20 border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              Edit idea wizard
            </button>
          </div>
        </div>

        {/* Clean 4-Metric Hairline Strip */}
        <div className="mt-7 pt-6 border-t border-white/15 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-300">Starting capital</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              ₹{profile.capital.toLocaleString("en-IN")}
            </p>
            <p className="text-[11px] text-[#FCD34D] mt-0.5 tabular-nums">
              Saved ₹{stats.totalCapExSaved.toLocaleString("en-IN")} via swaps
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Unit margin</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              ₹{stats.marginPerUnit}
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
              {stats.marginPct}% of ₹{profile.unitEconomics.sellingPrice} price
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">For ₹10k/mo profit</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {stats.dailyOrdersFor10k} / day
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
              Payback ~{stats.paybackDays} days
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-300">Validation proof</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {paidOrders} paid
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
              {x402Count} x402 audits · GST {stats.gstStatus.toLowerCase()}
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Co-Founder Chat + CapEx Swaps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Co-Founder Chat Workspace */}
        <section className="lg:col-span-8 rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] overflow-hidden flex flex-col">
          {/* Chat Top Bar + Trace Toggle */}
          <div className="px-5 py-3.5 border-b border-[#243B63] flex flex-wrap items-center justify-between gap-3 bg-[#0C1A33]">
            <div className="flex items-center gap-3">
              <AiBotAvatar
                size={36}
                mood={listening ? "listening" : loading ? "thinking" : "idle"}
                variant="dark"
              />
              <div>
                <h2 className="font-display text-base font-extrabold text-[#7DD3FC]">
                  Mitra · Co-Founder Chat
                </h2>
                <p className="text-xs text-slate-400">
                  Mode: {langSetting === "auto" ? `Auto (${pack.nativeName})` : pack.nativeName} · Instant Jev math + Grounded Gemma/Gemini
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTraceOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#7DD3FC] bg-[#142B52] hover:bg-[#1C3A6B] border border-[#243B63] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Terminal className="w-3.5 h-3.5" />
              {pack.traceTitle}
              {traceOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Collapsible Live Pipeline Trace Drawer */}
          {traceOpen && (
            <div className="px-5 py-4 bg-[#060E1F] text-slate-100 border-b border-[#243B63] space-y-3 text-xs font-mono">
              {!latestTrace ? (
                <p className="text-slate-300">
                  Send a message or click a quick chip to inspect the live
                  Router → Jev → RAG → Gemma trace.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                    <span>
                      Lang:{" "}
                      <strong className="text-[#FCD34D]">
                        {latestTrace.detectedLang.toUpperCase()}
                      </strong>
                    </span>
                    <span>
                      Rule:{" "}
                      <strong className="text-white">
                        {latestTrace.routerRule}
                      </strong>
                    </span>
                    <span>
                      Path:{" "}
                      <strong
                        className={
                          latestTrace.path === "JEV_ONLY"
                            ? "text-emerald-300"
                            : "text-[#FCD34D]"
                        }
                      >
                        {latestTrace.path}
                      </strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                      <p className="text-[10px] text-slate-400 mb-1">
                        Structured Jev JSON Output
                      </p>
                      <pre className="text-[11px] overflow-x-auto text-emerald-200 leading-relaxed">
                        {JSON.stringify(latestTrace.jevJson, null, 2)}
                      </pre>
                    </div>
                    <div className="p-3 rounded-lg bg-black/25 border border-white/10 space-y-2">
                      <div>
                        <p className="text-[10px] text-slate-400 mb-1">
                          Retrieved RAG Chunks
                        </p>
                        <ul className="space-y-1 text-[11px] text-[#FCD34D]">
                          {latestTrace.ragChunks.map((c) => (
                            <li key={c.id}>
                              {c.id} · {c.title}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-2 border-t border-white/10 text-[11px] text-slate-200">
                        Writer: {latestTrace.finalWriterSummary}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-slate-200 pt-1 tabular-nums">
                    <span>Latency: {latestTrace.latencyMs}ms</span>
                    <span>Est. Tokens: {latestTrace.estTokens}</span>
                    <span className="text-emerald-300 font-semibold">
                      Est. Saved: ₹{latestTrace.rupeesSaved}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Messages List */}
          <div className="px-5 py-5 space-y-4 max-h-[380px] min-h-[260px] overflow-y-auto">
            {messages.map((m) => {
              const isUser = m.role === "user";
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675]"
                        : m.proactive
                          ? "bg-[#1B2B4B] border border-[#F59E0B]/45 text-slate-100"
                          : "bg-[#13284A]/90 border border-[#284573] text-slate-100"
                    }`}
                  >
                    {!isUser && m.proactive && (
                      <p className="text-[11px] font-semibold text-[#FBBF24] mb-1">
                        Proactive check-in
                      </p>
                    )}
                    {isUser ? m.text : renderRichText(m.text)}
                  </div>
                  <div className="mt-1 px-1 flex items-center gap-2 text-[10px] text-slate-400 font-mono tabular-nums">
                    <span>{m.timestamp}</span>
                    {m.trace && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTrace(m.trace!);
                          setTraceOpen(true);
                        }}
                        className="text-[#7DD3FC] hover:underline cursor-pointer"
                      >
                        {m.trace.path} · {m.trace.latencyMs}ms
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl px-4 py-3 bg-[#13284A]/90 border border-[#284573] text-xs text-slate-400 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#7DD3FC]" />
                  Routing through Jev & Gemma…
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl px-4 py-3 bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                {error}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Quick Chips */}
          <div className="px-5 pb-3 flex items-center gap-2 overflow-x-auto">
            {pack.quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={loading}
                onClick={() => onSendMessage(chip)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#13284A]/90 border border-[#284573] text-[#7DD3FC] hover:bg-[#1D355C] hover:border-[#F59E0B] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-[#243B63] bg-[#0B172E] flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleVoice}
              title={pack.listenLabel}
              aria-label={pack.listenLabel}
              className={`p-2.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                listening
                  ? "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]"
                  : "bg-[#13284A] text-slate-100 border-[#284573] hover:border-[#38BDF8]"
              }`}
            >
              {listening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={pack.chatPlaceholder}
              className="flex-1 px-3.5 py-2.5 rounded-lg text-sm bg-[#0B172E] border border-[#284573] text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {pack.sendLabel}
            </button>
          </form>
        </section>

        {/* CapEx Asset Swaps Rail */}
        <section className="lg:col-span-4 rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-[#7DD3FC]">
              CapEx Asset Swaps
            </h2>
            <span className="font-mono text-xs font-semibold text-[#FBBF24] tabular-nums">
              −₹{stats.totalCapExSaved.toLocaleString("en-IN")}
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Lean local substitutions keeping your launch comfortably inside ₹
            {profile.capital.toLocaleString("en-IN")}.
          </p>

          <div className="divide-y divide-[#1F3559]">
            {profile.capExSwaps.map((swap) => (
              <div key={swap.id} className="py-3.5 first:pt-1 last:pb-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-100">
                    {swap.item}
                  </span>
                  <span className="font-mono tabular-nums text-[#7DD3FC] font-semibold shrink-0">
                    ₹{swap.leanCost.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-[#7DD3FC] mt-0.5">
                  Swap: {swap.leanOption}
                </p>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  {swap.note}{" "}
                  <span className="line-through text-slate-500 font-mono tabular-nums">
                    ₹{swap.traditionalCost.toLocaleString("en-IN")}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
