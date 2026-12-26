import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Mic,
  MicOff,
  RefreshCw,
  X,
} from "lucide-react";
import { LANG_PACKS } from "../lib/i18n";
import {
  CATEGORY_LABELS,
  generateOfflineBlueprint,
  INDIAN_CITIES,
} from "../lib/templates";
import { FounderProfile, LangCode, VentureCategory } from "../types/b2b";

interface OnboardingWizardProps {
  open: boolean;
  lang: LangCode;
  initialProfile?: FounderProfile;
  onClose: () => void;
  onComplete: (profile: FounderProfile) => void;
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

export function OnboardingWizard({
  open,
  lang,
  initialProfile,
  onClose,
  onComplete,
}: OnboardingWizardProps) {
  const t = LANG_PACKS[lang].onboarding;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [ideaText, setIdeaText] = useState(
    initialProfile?.ideaTitle || ""
  );
  const [capital, setCapital] = useState(initialProfile?.capital || 6000);
  const [dailyHours, setDailyHours] = useState(initialProfile?.dailyHours || 2);
  const [cityIndex, setCityIndex] = useState(0);
  const [category, setCategory] = useState<VentureCategory>(
    initialProfile?.category || "food"
  );
  const [whatsapp, setWhatsapp] = useState(
    initialProfile?.whatsapp || "+91 98290 00125"
  );
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [blueprint, setBlueprint] = useState<FounderProfile | null>(null);
  const [generationMode, setGenerationMode] = useState<"live" | "offline">(
    "offline"
  );

  if (!open) return null;

  const selectedLoc = INDIAN_CITIES[cityIndex] || INDIAN_CITIES[0];

  const handleVoiceCapture = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceNote("Voice input is not supported in this browser.");
      return;
    }
    setVoiceNote(null);
    const recog = new SpeechCtor();
    recog.lang = LANG_PACKS[lang].speechLocale;
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    setListening(true);

    recog.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript || "";
      if (spoken) {
        setIdeaText((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
    };
    recog.onerror = () => {
      setVoiceNote("Could not capture audio. Please type your idea instead.");
      setListening(false);
    };
    recog.onend = () => setListening(false);
    recog.start();
  };

  const handleGenerateBlueprint = async () => {
    setGenerating(true);
    const fallback = generateOfflineBlueprint({
      ideaText: ideaText || "Campus Tiffin Service",
      category,
      city: selectedLoc.city,
      stateName: selectedLoc.state,
      capital,
      dailyHours,
      whatsapp,
      lang,
    });

    try {
      const res = await fetch("/api/onboarding/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ideaText: ideaText || fallback.ideaTitle,
          category,
          city: selectedLoc.city,
          stateName: selectedLoc.state,
          capital,
          dailyHours,
          lang,
        }),
      });
      if (!res.ok) throw new Error("offline");
      const data = await res.json();
      const swaps = Array.isArray(data.capExSwaps)
        ? data.capExSwaps.map(
            (
              s: {
                item: string;
                traditionalCost: number;
                leanOption: string;
                leanCost: number;
                note: string;
              },
              idx: number
            ) => ({
              id: `swap-${idx + 1}`,
              item: s.item,
              traditionalCost: Math.max(0, Math.round(Number(s.traditionalCost) || 0)),
              leanOption: s.leanOption,
              leanCost: Math.max(0, Math.round(Number(s.leanCost) || 0)),
              saved: Math.max(
                0,
                Math.round(
                  (Number(s.traditionalCost) || 0) - (Number(s.leanCost) || 0)
                )
              ),
              note: s.note,
            })
          )
        : fallback.capExSwaps;

      const sp = Math.max(10, Math.round(Number(data.sellingPrice) || fallback.unitEconomics.sellingPrice));
      const vc = Math.max(5, Math.round(Number(data.variableCost) || fallback.unitEconomics.variableCost));
      const fdc = Math.max(0, Math.round(Number(data.fixedDailyCost) || fallback.unitEconomics.fixedDailyCost));

      setBlueprint({
        ...fallback,
        ideaTitle: data.ideaTitle || fallback.ideaTitle,
        betaHeadline: data.betaHeadline || fallback.betaHeadline,
        starterWhatsApp: data.starterWhatsApp || fallback.starterWhatsApp,
        capExSwaps: swaps,
        unitEconomics: {
          ...fallback.unitEconomics,
          sellingPrice: sp,
          variableCost: vc,
          marginPerUnit: Math.max(1, sp - vc),
          fixedDailyCost: fdc,
        },
      });
      setGenerationMode("live");
    } catch {
      setBlueprint(fallback);
      setGenerationMode("offline");
    } finally {
      setGenerating(false);
      setStep(3);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040B18]/75 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] shadow-2xl overflow-hidden animate-enter">
        {/* Progress Header */}
        <div className="px-6 py-4 bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#FCD34D] font-mono tabular-nums">
              Step {step} of 3
            </p>
            <h2
              id="onboarding-title"
              className="font-display text-xl font-extrabold mt-0.5"
            >
              {step === 1
                ? t.step1Title
                : step === 2
                  ? t.step2Title
                  : t.step3Title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wizard"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#14294D]/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator Line */}
        <div className="h-1 bg-[#1B3359] flex">
          <div
            className="h-full bg-[#D97706] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-slate-400">{t.step1Sub}</p>
              <div className="relative">
                <textarea
                  rows={4}
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                  placeholder={t.step1Placeholder}
                  className="w-full p-4 rounded-xl bg-[#13284A]/90 border border-[#284573] text-slate-100 text-sm placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#0B3D2E]/10"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleVoiceCapture}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    listening
                      ? "bg-[#F59E0B]/20 text-[#FCD34D] border-[#F59E0B]"
                      : "bg-[#13284A] text-white border-[#284573] hover:border-[#38BDF8]"
                  }`}
                >
                  {listening ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                  {listening
                    ? LANG_PACKS[lang].listeningLabel
                    : `${LANG_PACKS[lang].listenLabel} (${LANG_PACKS[lang].speechLocale})`}
                </button>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Protein Poha Tiffin",
                    "Handmade Soy Candles",
                    "Resume & PPT Sprint Service",
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setIdeaText(sample)}
                      className="text-xs text-slate-400 hover:text-[#7DD3FC] underline underline-offset-4 cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
              {voiceNote && (
                <p className="text-xs text-[#FBBF24]">{voiceNote}</p>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <p className="text-sm text-slate-400">{t.step2Sub}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center justify-between text-xs font-medium text-slate-100 mb-2">
                    <span>Starting Capital</span>
                    <span className="font-mono font-semibold text-[#7DD3FC] tabular-nums">
                      ₹{capital.toLocaleString("en-IN")}
                    </span>
                  </label>
                  <input
                    type="range"
                    min={500}
                    max={50000}
                    step={500}
                    value={capital}
                    onChange={(e) => setCapital(Number(e.target.value))}
                    className="w-full accent-[#38BDF8]"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                    <span>₹500</span>
                    <span>₹25,000</span>
                    <span>₹50,000</span>
                  </div>
                </div>

                <div>
                  <label className="flex items-center justify-between text-xs font-medium text-slate-100 mb-2">
                    <span>Daily Hours Available</span>
                    <span className="font-mono font-semibold text-[#7DD3FC] tabular-nums">
                      {dailyHours} hrs / day
                    </span>
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={0.5}
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                    className="w-full accent-[#D97706]"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                    <span>1 hr (student)</span>
                    <span>8 hrs (full-time)</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-100 mb-1.5">
                    City / State
                  </label>
                  <select
                    value={cityIndex}
                    onChange={(e) => setCityIndex(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#13284A]/90 border border-[#284573] text-slate-100 focus:outline-none focus:border-[#38BDF8]"
                  >
                    {INDIAN_CITIES.map((c, idx) => (
                      <option key={c.city} value={idx}>
                        {c.city}, {c.state}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-100 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as VentureCategory)
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#13284A]/90 border border-[#284573] text-slate-100 focus:outline-none focus:border-[#38BDF8]"
                  >
                    {(Object.keys(CATEGORY_LABELS) as VentureCategory[]).map(
                      (k) => (
                        <option key={k} value={k}>
                          {CATEGORY_LABELS[k]}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-100 mb-1.5">
                  WhatsApp Number (for Campus Beta QR Poster)
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+91 98290 00125"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm font-mono bg-[#13284A]/90 border border-[#284573] text-slate-100 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>
          )}

          {step === 3 && blueprint && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>{t.step3Sub}</span>
                <span className="font-mono text-[#7DD3FC] shrink-0">
                  {generationMode === "live"
                    ? "Generated via live AI"
                    : "Smart offline template"}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#13284A]/90 border border-[#284573] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[#7DD3FC]">
                    {blueprint.ideaTitle}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {blueprint.betaHeadline}
                  </p>
                </div>
                <div className="flex items-center gap-5 font-mono text-xs tabular-nums">
                  <div>
                    <span className="block text-slate-400">Price</span>
                    <span className="text-[#7DD3FC] font-semibold">
                      ₹{blueprint.unitEconomics.sellingPrice}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Unit Cost</span>
                    <span className="text-slate-100 font-semibold">
                      ₹{blueprint.unitEconomics.variableCost}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Margin</span>
                    <span className="text-[#FBBF24] font-semibold">
                      ₹{blueprint.unitEconomics.marginPerUnit}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#7DD3FC] mb-2">
                  Lean CapEx Asset Swaps
                </p>
                <div className="divide-y divide-[#1F3559] rounded-xl bg-[#13284A]/90 border border-[#284573]">
                  {blueprint.capExSwaps.map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-slate-100">
                          {s.item} →{" "}
                          <span className="text-[#7DD3FC]">{s.leanOption}</span>
                        </p>
                        <p className="text-slate-400 mt-0.5">{s.note}</p>
                      </div>
                      <div className="font-mono tabular-nums shrink-0 text-right">
                        <span className="line-through text-slate-500 mr-2">
                          ₹{s.traditionalCost.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[#7DD3FC] font-semibold">
                          ₹{s.leanCost.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#1A2945] border border-[#F59E0B]/40 text-xs text-slate-100">
                <p className="font-semibold text-[#FBBF24] mb-1">
                  Starter WhatsApp Broadcast
                </p>
                <p className="leading-relaxed">{blueprint.starterWhatsApp}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 bg-[#0B172E] border-t border-[#223B64] flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-[#7DD3FC] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.back}
            </button>
          ) : (
            <span />
          )}

          {step === 1 && (
            <button
              type="button"
              disabled={!ideaText.trim()}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8] disabled:opacity-40 transition-colors cursor-pointer"
            >
              {t.next}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {step === 2 && (
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateBlueprint}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {generating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              {t.generate}
            </button>
          )}

          {step === 3 && blueprint && (
            <button
              type="button"
              onClick={() => onComplete(blueprint)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#D97706] text-white hover:bg-[#B45309] transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {t.launch}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
