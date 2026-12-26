import { useMemo, useState } from "react";
import { Copy, Download, Plus, Printer, Trash2 } from "lucide-react";
import { LANG_PACKS } from "../lib/i18n";
import { diagnoseFunnelBottleneck } from "../lib/pipeline";
import { qrToSvgPath } from "../lib/qr";
import { BetaTester, FounderProfile, LangCode } from "../types/b2b";

interface BetaPmfViewProps {
  profile: FounderProfile;
  lang: LangCode;
  testers: BetaTester[];
  extraQrScans: number;
  onAddTester: (t: Omit<BetaTester, "id" | "date">) => void;
  onCycleStage: (id: string) => void;
  onDeleteTester: (id: string) => void;
  onBumpScans: () => void;
}

const STAGE_ORDER: BetaTester["stage"][] = [
  "scanned",
  "interested",
  "paid",
  "repeat",
];

const STAGE_LABELS: Record<BetaTester["stage"], string> = {
  scanned: "QR Scanned",
  interested: "Interested",
  paid: "Paid Trial",
  repeat: "Repeat Order",
};

export function BetaPmfView({
  profile,
  lang,
  testers,
  extraQrScans,
  onAddTester,
  onCycleStage,
  onDeleteTester,
  onBumpScans,
}: BetaPmfViewProps) {
  const pack = LANG_PACKS[lang];

  // Pivot / Iterate simulator state
  const [simPrice, setSimPrice] = useState(profile.unitEconomics.sellingPrice);
  const [simPortionPct, setSimPortionPct] = useState(100);
  const [simSegment, setSimSegment] = useState<"hostel" | "gym" | "office">(
    "hostel"
  );

  // Add tester form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [segment, setSegment] = useState("Hostel B");
  const [copiedWa, setCopiedWa] = useState(false);

  const counts = useMemo(() => {
    const scannedOnly = testers.filter((t) => t.stage === "scanned").length;
    const interestedOnly = testers.filter((t) => t.stage === "interested").length;
    const paidOnly = testers.filter((t) => t.stage === "paid").length;
    const repeatOnly = testers.filter((t) => t.stage === "repeat").length;

    const repeat = repeatOnly;
    const paid = paidOnly + repeatOnly;
    const interested = interestedOnly + paid;
    const scans = extraQrScans + scannedOnly + interested;
    return { scans, interested, paid, repeat };
  }, [testers, extraQrScans]);

  const bottleneck = diagnoseFunnelBottleneck(
    counts.scans,
    counts.interested,
    counts.paid,
    counts.repeat
  );

  const qrData = `https://wa.me/${profile.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
    `Hi! I want 1 beta spot for ${profile.ideaTitle}`
  )}`;
  const qr = useMemo(() => qrToSvgPath(qrData), [qrData]);

  // Pivot simulation calculations
  const simVarCost = Math.round(
    profile.unitEconomics.variableCost * (simPortionPct / 100)
  );
  const simMargin = simPrice - simVarCost;
  const priceRatio =
    simPrice / Math.max(1, profile.unitEconomics.sellingPrice);
  const segmentBoost = simSegment === "gym" ? 1.12 : simSegment === "office" ? 1.08 : 1.0;
  const convMult =
    Math.max(0.55, Math.min(1.45, 1.35 - (priceRatio - 0.8) * 0.7)) * segmentBoost;
  const baseRepeatPct =
    counts.paid > 0 ? Math.round((counts.repeat / counts.paid) * 100) : 20;
  const projRepeatPct = Math.min(72, Math.round(baseRepeatPct * convMult));
  const simDaily10k =
    simMargin > 0
      ? Math.ceil((10000 / 30 + profile.unitEconomics.fixedDailyCost) / simMargin)
      : 999;

  const handleExportCsv = () => {
    const header = ["Name", "Phone", "Segment", "Stage", "OrderAmount", "Date", "Note"];
    const rows = testers.map((t) => [
      `"${t.name.replace(/"/g, '""')}"`,
      t.phone,
      `"${t.segment}"`,
      t.stage,
      String(t.orderAmount),
      t.date,
      `"${t.note.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `b2b-beta-testers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(profile.starterWhatsApp);
      setCopiedWa(true);
      window.setTimeout(() => setCopiedWa(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddTester({
      name: name.trim(),
      phone: phone.trim() || "—",
      segment: segment.trim() || "Campus",
      stage: "interested",
      orderAmount: 0,
      note: "Added from Beta Lab",
    });
    setName("");
    setPhone("");
  };

  const funnelStages = [
    { label: "QR Scans", count: counts.scans, color: "#0B3D2E" },
    { label: "Interested", count: counts.interested, color: "#145A44" },
    { label: "Paid Trial", count: counts.paid, color: "#1F7A5C" },
    { label: "Repeat Order", count: counts.repeat, color: "#D97706" },
  ];

  const maxFunnel = Math.max(1, counts.scans);

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#7DD3FC] tracking-tight">
            Beta-to-PMF Lab
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track real conversion drop-offs, simulate pivots, export testers,
            and print your A4 campus poster.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBumpScans}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0F1F3A] text-[#7DD3FC] border border-[#243B63] hover:border-[#38BDF8] cursor-pointer"
          >
            +1 QR Scan
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#0F1F3A] text-[#7DD3FC] border border-[#243B63] hover:border-[#38BDF8] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print A4 Poster
          </button>
        </div>
      </div>

      {/* Top Split: SVG Funnel Chart + Pivot Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        {/* SVG Funnel Chart */}
        <section className="lg:col-span-7 rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-[#7DD3FC]">
              Cohort & Conversion Funnel
            </h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              PMF Repeat Goal: 25%+
            </span>
          </div>

          <svg
            viewBox="0 0 560 220"
            className="w-full h-auto"
            aria-label="Beta conversion funnel chart"
          >
            {funnelStages.map((st, idx) => {
              const barMaxW = 310;
              const width = Math.max(36, (st.count / maxFunnel) * barMaxW);
              const y = 14 + idx * 52;
              const prevCount = idx === 0 ? st.count : funnelStages[idx - 1].count;
              const conv =
                idx === 0 || prevCount === 0
                  ? 100
                  : Math.round((st.count / prevCount) * 100);
              return (
                <g key={st.label}>
                  <text
                    x="0"
                    y={y + 24}
                    fontSize="13"
                    fontWeight="600"
                    fill="#F8FAFC"
                  >
                    {st.label}
                  </text>
                  <rect
                    x="130"
                    y={y + 4}
                    width={barMaxW}
                    height="32"
                    rx="8"
                    fill="#1A3054"
                  />
                  <rect
                    x="130"
                    y={y + 4}
                    width={width}
                    height="32"
                    rx="8"
                    fill={st.color}
                  />
                  <text
                    x={130 + width + 10}
                    y={y + 25}
                    fontSize="13"
                    fontWeight="600"
                    fill="#1E40AF"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {st.count}
                  </text>
                  {idx > 0 && (
                    <text
                      x="555"
                      y={y + 25}
                      textAnchor="end"
                      fontSize="11"
                      fill={conv < 35 ? "#B45309" : "#526158"}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {conv}% step
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Automatic Jev Bottleneck Diagnosis */}
          <div className="p-4 rounded-xl bg-[#1A2945] border border-[#F59E0B]/40 text-xs space-y-1">
            <p className="font-semibold text-[#FBBF24]">
              Jev Bottleneck Diagnosis · {bottleneck.stage}
            </p>
            <p className="text-slate-100">{bottleneck.diagnosis}</p>
            <p className="text-slate-400">
              <strong>Next Fix:</strong> {bottleneck.fix}
            </p>
          </div>
        </section>

        {/* Pivot / Iterate Simulator */}
        <section className="lg:col-span-5 rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] p-6 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-[#7DD3FC]">
            Pivot / Iterate Simulator
          </h2>
          <p className="text-xs text-slate-400">
            Test pricing, portion size, and target segment before printing your
            next batch.
          </p>

          <div className="space-y-4 pt-1">
            <div>
              <label className="flex justify-between text-xs font-medium text-slate-100 mb-1.5">
                <span>Test Price</span>
                <span className="font-mono font-semibold text-[#7DD3FC] tabular-nums">
                  ₹{simPrice}
                </span>
              </label>
              <input
                type="range"
                min={Math.max(25, Math.round(profile.unitEconomics.sellingPrice * 0.6))}
                max={Math.round(profile.unitEconomics.sellingPrice * 1.6)}
                step={5}
                value={simPrice}
                onChange={(e) => setSimPrice(Number(e.target.value))}
                className="w-full accent-[#38BDF8]"
              />
            </div>

            <div>
              <label className="flex justify-between text-xs font-medium text-slate-100 mb-1.5">
                <span>Portion / Scope Size</span>
                <span className="font-mono font-semibold text-[#7DD3FC] tabular-nums">
                  {simPortionPct}%
                </span>
              </label>
              <input
                type="range"
                min={70}
                max={130}
                step={5}
                value={simPortionPct}
                onChange={(e) => setSimPortionPct(Number(e.target.value))}
                className="w-full accent-[#D97706]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-100 mb-1.5">
                Target Segment
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "hostel", label: "Hostels" },
                    { id: "gym", label: "Gym Crew" },
                    { id: "office", label: "Offices" },
                  ] as const
                ).map((seg) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setSimSegment(seg.id)}
                    className={`py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                      simSegment === seg.id
                        ? "bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] border-[#0B3D2E]"
                        : "bg-[#13284A] text-slate-300 border-[#284573]"
                    }`}
                  >
                    {seg.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#1F3559] grid grid-cols-3 gap-3 text-center font-mono tabular-nums">
            <div>
              <p className="text-[11px] font-sans text-slate-400">Margin</p>
              <p
                className={`text-base font-semibold ${
                  simMargin > 0 ? "text-[#7DD3FC]" : "text-red-700"
                }`}
              >
                ₹{simMargin}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-sans text-slate-400">₹10k/mo</p>
              <p className="text-base font-semibold text-slate-100">
                {simDaily10k}/day
              </p>
            </div>
            <div>
              <p className="text-[11px] font-sans text-slate-400">Proj. Repeat</p>
              <p className="text-base font-semibold text-[#D97706]">
                {projRepeatPct}%
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Split: Tester CRM + Printable A4 Poster Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] overflow-hidden no-print">
          <div className="p-5 border-b border-[#243B63] flex flex-wrap items-center justify-between gap-3 bg-[#0C1A33]">
            <h2 className="font-display text-lg font-extrabold text-[#7DD3FC]">
              Beta Tester Pipeline ({testers.length})
            </h2>
            <button
              type="button"
              onClick={handleCopyWa}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7DD3FC] hover:text-[#FBBF24] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {copiedWa ? "WhatsApp text copied" : "Copy WhatsApp broadcast"}
            </button>
          </div>

          <form
            onSubmit={handleAdd}
            className="p-4 border-b border-[#1F3559] grid grid-cols-1 sm:grid-cols-4 gap-2"
          >
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tester name"
              className="px-3 py-2 rounded-lg text-xs bg-[#13284A]/90 border border-[#284573] focus:outline-none focus:border-[#38BDF8]"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone / WhatsApp"
              className="px-3 py-2 rounded-lg text-xs font-mono bg-[#13284A]/90 border border-[#284573] focus:outline-none focus:border-[#38BDF8]"
            />
            <input
              type="text"
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              placeholder="Hostel / Segment"
              className="px-3 py-2 rounded-lg text-xs bg-[#13284A]/90 border border-[#284573] focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add tester
            </button>
          </form>

          <div className="divide-y divide-[#1F3559] max-h-80 overflow-y-auto">
            {testers.map((t) => (
              <div
                key={t.id}
                className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-100 truncate">
                    {t.name}
                  </p>
                  <p className="text-slate-400 truncate">
                    {t.segment} · {t.phone}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCycleStage(t.id)}
                    title="Click to advance funnel stage"
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                      t.stage === "repeat"
                        ? "bg-[#F59E0B]/20 text-[#FCD34D]"
                        : t.stage === "paid"
                          ? "bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675]"
                          : "bg-[#1A3560] text-slate-200"
                    }`}
                  >
                    {STAGE_LABELS[t.stage]} →
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTester(t.id)}
                    aria-label={`Remove ${t.name}`}
                    className="p-1 text-slate-500 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="px-5 py-2.5 text-[11px] text-slate-400 bg-[#0B172E] border-t border-[#1F3559]">
            Tip: Click any stage button ({STAGE_ORDER.map((s) => STAGE_LABELS[s]).join(" → ")}) to update conversion metrics live.
          </p>
        </section>

        {/* Printable A4 Campus Beta Poster */}
        <section className="lg:col-span-5 print-only-poster">
          <div className="w-full max-w-md mx-auto rounded-2xl bg-[#F8FAFC] border-2 border-[#38BDF8] p-7 text-center shadow-xl space-y-5 text-[#0B1930]">
            <div className="flex items-center justify-between text-xs font-semibold text-[#0B1930]">
              <span>{pack.whatsappHeader}</span>
              <span className="bg-[#D97706] text-white px-2.5 py-1 rounded-md">
                {pack.limitedSpots}
              </span>
            </div>

            <div>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1930] leading-tight">
                {profile.ideaTitle}
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                {profile.betaHeadline}
              </p>
            </div>

            <div className="font-mono text-3xl font-extrabold text-[#0B1930] tabular-nums">
              ₹{profile.unitEconomics.sellingPrice}
              <span className="text-xs font-sans font-normal text-slate-400 ml-1.5">
                trial price · {profile.city}
              </span>
            </div>

            {/* Real Scannable ISO QR SVG */}
            <div className="inline-block p-3 bg-white rounded-xl border border-[#243B63]">
              <svg
                viewBox={`0 0 ${qr.size} ${qr.size}`}
                className="w-40 h-40"
                shapeRendering="crispEdges"
                aria-label="WhatsApp order QR code"
              >
                <rect width={qr.size} height={qr.size} fill="#FFFFFF" />
                <path d={qr.path} fill="#0B1930" />
              </svg>
            </div>

            <div className="text-xs text-[#0B1930] space-y-1">
              <p className="font-semibold">Scan to claim your slot on WhatsApp</p>
              <p className="font-mono text-sm text-[#1E3A8A] font-extrabold">
                {profile.whatsapp}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
