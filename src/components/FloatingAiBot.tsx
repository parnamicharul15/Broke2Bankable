import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { LANG_PACKS } from "../lib/i18n";
import { AppTab, ChatMessage, LangCode, LangSetting } from "../types/b2b";
import { AiBotAvatar } from "./AiBotAvatar";

interface FloatingAiBotProps {
  open: boolean;
  onToggleOpen: (next: boolean) => void;
  activeTab: AppTab;
  ideaTitle: string;
  langSetting: LangSetting;
  effectiveLang: LangCode;
  onChangeLang: (lang: LangSetting) => void;
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  unreadCount: number;
  peekMessage: ChatMessage | null;
  onDismissPeek: () => void;
  onSendMessage: (text: string) => void;
  onProactivePing: () => void;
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

function renderStyledReply(text: string) {
  return text.split(/\n+/).map((para, pIdx) => {
    const tokens = para.split(/(\*\*[^*]+\*\*|\[RAG:[A-Z0-9-]+\])/g);
    return (
      <p key={pIdx} className={pIdx > 0 ? "mt-2" : ""}>
        {tokens.map((tok, i) => {
          if (tok.startsWith("**") && tok.endsWith("**")) {
            return (
              <strong key={i} className="font-extrabold text-white">
                {tok.slice(2, -2)}
              </strong>
            );
          }
          if (tok.startsWith("[RAG:") && tok.endsWith("]")) {
            return (
              <span
                key={i}
                className="font-mono text-[10px] font-bold text-[#7DD3FC] bg-[#38BDF8]/15 px-1.5 py-0.5 rounded mx-0.5"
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

const CONTEXT_PROMPTS: Record<AppTab, string[]> = {
  cofounder: [
    "Daily target for ₹10,000/mo profit",
    "GST threshold check",
    "How do I get my first 10 paid orders?",
  ],
  oracle: [
    "Which x402 signal should I buy first?",
    "How does Bayesian confidence work here?",
    "Payback period in days",
  ],
  beta: [
    "How can I double my repeat orders?",
    "Rewrite my WhatsApp beta invite",
    "What is a good campus PMF rate?",
  ],
  grants: [
    "Am I ready for Mudra Shishu loan?",
    "How to register Udyam for free?",
    "Prepare me for NIDHI-PRAYAS judges",
  ],
  sprint: [
    "Plan my next 60 minutes for sales",
    "How many units can I afford?",
    "Give me a crisp closing script",
  ],
};

export function FloatingAiBot({
  open,
  onToggleOpen,
  activeTab,
  ideaTitle,
  langSetting,
  effectiveLang,
  onChangeLang,
  messages,
  loading,
  error,
  unreadCount,
  peekMessage,
  onDismissPeek,
  onSendMessage,
  onProactivePing,
}: FloatingAiBotProps) {
  const [input, setInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [listening, setListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [openTraceId, setOpenTraceId] = useState<string | null>(null);
  const [happyFlash, setHappyFlash] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef(messages.length);

  const pack = LANG_PACKS[effectiveLang];

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, loading, open]);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      const latest = messages[messages.length - 1];
      if (latest?.role === "assistant") {
        setHappyFlash(true);
        const t = window.setTimeout(() => setHappyFlash(false), 1800);
        prevCountRef.current = messages.length;
        return () => window.clearTimeout(t);
      }
    }
    prevCountRef.current = messages.length;
  }, [messages]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const avatarMood: "idle" | "thinking" | "happy" | "listening" = listening
    ? "listening"
    : loading
      ? "thinking"
      : happyFlash
        ? "happy"
        : "idle";

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    onSendMessage(trimmed);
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
      if (spoken) setInput(spoken);
    };
    recog.onerror = () => setListening(false);
    recog.onend = () => setListening(false);
    recog.start();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSpeak = (msg: ChatMessage) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = msg.text
      .replace(/\[RAG:[A-Z0-9-]+\]/g, "")
      .replace(/\*\*/g, "");
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = LANG_PACKS[msg.lang]?.speechLocale || pack.speechLocale;
    utter.rate = 1.02;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  const contextualPrompts = CONTEXT_PROMPTS[activeTab];

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3 no-print">
      {/* Proactive Speech Peek Bubble */}
      {!open && peekMessage && (
        <div className="w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[#0F1F3A]/95 backdrop-blur-xl border border-[#F59E0B]/45 shadow-2xl shadow-black/50 p-4 animate-bot-panel">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <AiBotAvatar size={26} mood="happy" variant="dark" />
              <span className="text-xs font-extrabold text-white">
                Mitra · Proactive tip
              </span>
            </div>
            <button
              type="button"
              onClick={onDismissPeek}
              aria-label="Dismiss tip"
              className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-200 leading-relaxed line-clamp-3">
            {peekMessage.text.replace(/\*\*/g, "")}
          </p>
          <button
            type="button"
            onClick={() => onToggleOpen(true)}
            className="mt-3 text-xs font-bold text-[#FBBF24] hover:text-[#FCD34D] underline underline-offset-4 cursor-pointer"
          >
            Reply to Mitra →
          </button>
        </div>
      )}

      {/* Expanded Navy Frosted Chat Window */}
      {open && (
        <section
          aria-label="Mitra AI Assistant"
          className={`flex flex-col rounded-[24px] bg-[#0B172E]/96 backdrop-blur-2xl border border-[#2A4573] shadow-[0_24px_72px_-12px_rgba(2,6,23,0.75)] overflow-hidden animate-bot-panel transition-[width,height] duration-200 ${
            expanded
              ? "w-[calc(100vw-2rem)] sm:w-[540px] h-[min(82vh,700px)]"
              : "w-[calc(100vw-2rem)] sm:w-[392px] h-[min(74vh,590px)]"
          }`}
        >
          {/* Deep Royal Navy Header */}
          <div className="relative bg-gradient-to-br from-[#132952] via-[#0E2040] to-[#09152B] text-white px-4 py-3.5 border-b border-[#243E6B] shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <AiBotAvatar size={42} mood={avatarMood} variant="light" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-extrabold leading-tight tracking-tight">
                      Mitra AI
                    </h2>
                    <span className="text-[11px] font-mono font-bold text-[#FBBF24]">
                      {loading
                        ? "thinking…"
                        : listening
                          ? "listening…"
                          : pack.nativeName}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-slate-300 truncate">
                    Co-Founder for {ideaTitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onProactivePing}
                  disabled={loading}
                  title="Fresh proactive check-in"
                  aria-label="Fresh proactive check-in"
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  title={expanded ? "Compact view" : "Expand chat"}
                  aria-label={expanded ? "Compact view" : "Expand chat"}
                  className="hidden sm:inline-flex p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {expanded ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleOpen(false)}
                  aria-label="Minimize assistant"
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto">
              {(
                [
                  { id: "auto", label: "Auto" },
                  { id: "en", label: "EN" },
                  { id: "hi", label: "हिन्दी" },
                  { id: "ta", label: "தமிழ்" },
                  { id: "bn", label: "বাংলা" },
                ] as Array<{ id: LangSetting; label: string }>
              ).map((l) => {
                const active = langSetting === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onChangeLang(l.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-[#F59E0B] text-[#081120]"
                        : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-[#081326]/90">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const traceShown = openTraceId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start items-end"}`}
                >
                  {!isUser && (
                    <AiBotAvatar
                      size={28}
                      mood="idle"
                      variant="dark"
                      className="mb-5"
                    />
                  )}

                  <div
                    className={`flex flex-col max-w-[82%] ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-[13px] font-medium leading-relaxed ${
                        isUser
                          ? "bg-[#2563EB] text-white rounded-br-md font-semibold"
                          : msg.proactive
                            ? "bg-[#1A2942] border border-[#F59E0B]/40 text-slate-100 rounded-bl-md"
                            : "bg-[#10203C] border border-[#243B63] text-slate-200 rounded-bl-md"
                      }`}
                    >
                      {!isUser && msg.proactive && (
                        <p className="text-[10px] font-bold text-[#FBBF24] mb-1">
                          Proactive nudge
                        </p>
                      )}
                      {isUser ? msg.text : renderStyledReply(msg.text)}
                    </div>

                    <div className="mt-1 px-1 flex items-center gap-2 text-[10px] text-slate-400 font-mono font-medium tabular-nums">
                      <span>{msg.timestamp}</span>
                      {!isUser && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSpeak(msg)}
                            title={
                              speakingId === msg.id ? "Stop speaking" : "Read aloud"
                            }
                            aria-label={
                              speakingId === msg.id ? "Stop speaking" : "Read aloud"
                            }
                            className="hover:text-[#7DD3FC] cursor-pointer"
                          >
                            {speakingId === msg.id ? (
                              <VolumeX className="w-3 h-3 text-[#FBBF24]" />
                            ) : (
                              <Volume2 className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.text)}
                            title="Copy reply"
                            aria-label="Copy reply"
                            className="hover:text-[#7DD3FC] cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3 h-3 text-[#34D399]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                          {msg.trace && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenTraceId(traceShown ? null : msg.id)
                              }
                              className="text-[#7DD3FC] hover:text-[#FBBF24] cursor-pointer font-bold"
                            >
                              {msg.trace.path === "JEV_ONLY" ? "JEV" : "AI"} ·{" "}
                              {msg.trace.latencyMs}ms
                            </button>
                          )}
                        </>
                      )}
                    </div>

                    {traceShown && msg.trace && (
                      <div className="mt-1.5 w-full rounded-xl bg-[#060E1D] border border-[#243B63] text-slate-100 p-2.5 text-[10px] font-mono space-y-1">
                        <p className="text-[#FBBF24] font-bold">
                          {msg.trace.routerRule} · {msg.trace.detectedLang.toUpperCase()}
                        </p>
                        <p className="text-slate-300">
                          {msg.trace.ragChunks.map((c) => c.id).join(" ")}
                        </p>
                        <p className="text-[#34D399] font-bold">
                          Saved ₹{msg.trace.rupeesSaved} · {msg.trace.estTokens} tok
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-end gap-2.5">
                <AiBotAvatar size={28} mood="thinking" variant="dark" />
                <div className="rounded-2xl rounded-bl-md bg-[#10203C] border border-[#243B63] px-4 py-3 flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] animate-typing-dot"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] animate-typing-dot"
                    style={{ animationDelay: "180ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] animate-typing-dot"
                    style={{ animationDelay: "360ms" }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl px-3.5 py-2.5 bg-red-950/60 border border-red-500/40 text-xs font-semibold text-red-200">
                {error}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Contextual Prompt Strip */}
          <div className="px-3.5 py-2 bg-[#0B172E] border-t border-[#1D3256] flex items-center gap-1.5 overflow-x-auto">
            {contextualPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => onSendMessage(prompt)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#122545] border border-[#27426E] text-slate-100 hover:border-[#38BDF8] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[#091427] border-t border-[#1F3559] flex items-end gap-2"
          >
            <button
              type="button"
              onClick={handleVoice}
              title={pack.listenLabel}
              aria-label={pack.listenLabel}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                listening
                  ? "bg-[#F59E0B]/20 text-[#FBBF24] border-[#F59E0B]"
                  : "bg-[#122545] text-slate-200 border-[#27426E] hover:border-[#38BDF8]"
              }`}
            >
              {listening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={pack.chatPlaceholder}
              className="flex-1 resize-none max-h-24 px-3 py-2.5 rounded-xl text-sm font-medium bg-[#10203C] border border-[#27426E] text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label={pack.sendLabel}
              className="p-2.5 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-[#081120] hover:brightness-110 disabled:opacity-35 transition cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Stylish Bot Launcher Pill */}
      {!open && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-label="Open Mitra AI assistant"
          className="group relative inline-flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full bg-gradient-to-r from-[#102447] to-[#19366B] text-white border border-[#38BDF8]/50 shadow-[0_14px_36px_-6px_rgba(2,6,23,0.75)] hover:border-[#F59E0B] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
        >
          <AiBotAvatar size={38} mood="idle" variant="light" />
          <div className="text-left leading-tight">
            <span className="block font-display text-sm font-extrabold">
              Ask Mitra
            </span>
            <span className="block text-[10px] font-bold text-[#FBBF24]">
              AI Assistant
            </span>
          </div>
          {unreadCount > 0 && (
            <span className="ml-0.5 min-w-[20px] h-5 px-1.5 rounded-full bg-[#F59E0B] text-[#081120] font-mono text-[11px] font-extrabold flex items-center justify-center tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
