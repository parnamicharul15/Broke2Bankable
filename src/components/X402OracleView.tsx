import { useState } from "react";
import {
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { getX402Catalog } from "../lib/templates";
import { FounderProfile, X402Receipt, X402Source } from "../types/b2b";

interface X402OracleViewProps {
  profile: FounderProfile;
  capRupees: number;
  priorProb: number;
  receipts: X402Receipt[];
  onBuyReceipt: (receipt: X402Receipt) => void;
  onUpdateCap: (cap: number) => void;
}

export function X402OracleView({
  profile,
  capRupees,
  priorProb,
  receipts,
  onBuyReceipt,
  onUpdateCap,
}: X402OracleViewProps) {
  const catalog = getX402Catalog(profile);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifyInput, setVerifyInput] = useState("");
  const [verifyResult, setVerifyResult] = useState<{
    valid: boolean;
    message: string;
    receiptId?: string;
  } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const spentSoFar = receipts.reduce((a, r) => a + r.priceRupees, 0);
  const currentPosterior =
    receipts.length > 0 ? receipts[0].posteriorProb : priorProb;
  const currentConfPct = Math.round(currentPosterior * 100);
  const baseConfPct = Math.round(priorProb * 100);
  const gainedPct = Math.max(0, currentConfPct - baseConfPct);
  const confPerRupee =
    spentSoFar > 0 ? (gainedPct / spentSoFar).toFixed(2) : "—";
  const savedVsSub = Math.max(0, 15000 - spentSoFar);

  const boughtIds = new Set(receipts.map((r) => r.sourceId));

  const handleBuy = async (source: X402Source) => {
    setBuyingId(source.id);
    setError(null);
    try {
      const res = await fetch("/api/x402/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceId: source.id,
          sourceTitle: source.title,
          provider: source.provider,
          priceRupees: source.priceRupees,
          likelihoodRatio: source.likelihoodRatio,
          dataPreview: source.dataPreview,
          currentPrior: currentPosterior,
          spentSoFar,
          capRupees,
          city: profile.city,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Purchase failed.");
      }
      onBuyReceipt(data.receipt as X402Receipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not buy evidence.");
    } finally {
      setBuyingId(null);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await fetch(
        `/api/x402/verify/${encodeURIComponent(verifyInput.trim())}`
      );
      const data = await res.json();
      setVerifyResult({
        valid: Boolean(data.valid),
        message: data.message,
        receiptId: data.receipt?.receiptId || verifyInput.trim(),
      });
    } catch {
      setVerifyResult({
        valid: false,
        message: "Unable to verify receipt right now.",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleDownloadCertificate = () => {
    const cert = {
      certificate: "Broke2Bankable x402 Evidence Audit Certificate",
      issuedAt: new Date().toISOString(),
      venture: profile.ideaTitle,
      location: `${profile.city}, ${profile.stateName}`,
      startingCapitalRupees: profile.capital,
      totalSpentRupees: spentSoFar,
      capRupees,
      savedVsUncappedSubscriptionsRupees: savedVsSub,
      priorConfidence: `${baseConfPct}%`,
      posteriorConfidence: `${currentConfPct}%`,
      receipts: receipts.map((r) => ({
        receiptId: r.receiptId,
        source: r.sourceTitle,
        priceRupees: r.priceRupees,
        priorProb: r.priorProb,
        posteriorProb: r.posteriorProb,
        signatureHash: r.signatureHash,
        purchasedAt: r.purchasedAt,
      })),
    };
    const blob = new Blob([JSON.stringify(cert, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `x402-audit-certificate-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Build chronological Bayesian progression points
  const chronological = [...receipts].reverse();
  const points = [
    { label: "Prior", prob: priorProb },
    ...chronological.map((r, i) => ({ label: `Buy ${i + 1}`, prob: r.posteriorProb })),
  ];

  const svgW = 520;
  const svgH = 140;
  const padX = 32;
  const padY = 18;
  const polyline = points
    .map((pt, i) => {
      const x =
        points.length === 1
          ? svgW / 2
          : padX + (i / (points.length - 1)) * (svgW - padX * 2);
      const y = svgH - padY - pt.prob * (svgH - padY * 2);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="space-y-6 animate-enter">
      {/* Header + Cap Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#7DD3FC] tracking-tight">
            x402 Evidence Oracle
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Buy only the ₹3–₹6 local data signals you actually need — audited in{" "}
            <span className="font-mono text-xs text-[#7DD3FC]">
              x402_receipts.json
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs font-mono bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] rounded-lg px-3 py-2 tabular-nums">
            <span className="text-slate-400">Cap:</span>
            <select
              value={capRupees}
              onChange={(e) => onUpdateCap(Number(e.target.value))}
              className="bg-transparent font-semibold text-[#7DD3FC] focus:outline-none"
            >
              <option value={25}>₹25</option>
              <option value={50}>₹50</option>
              <option value={100}>₹100</option>
            </select>
            <span className="text-slate-500">|</span>
            <span className="text-[#FBBF24] font-semibold">
              ₹{spentSoFar} spent
            </span>
          </div>
          <button
            type="button"
            onClick={handleDownloadCertificate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Audit Certificate (JSON)
          </button>
        </div>
      </div>

      {/* Compare Mode: Blind Guess vs Uncapped Subscriptions vs Broke2Bankable x402 */}
      <section className="rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#223B64]">
        <div className="p-5">
          <p className="text-xs text-slate-400">Blind Guess</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            ₹0
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Confidence: {baseConfPct}% · High capital-waste risk
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Uncapped Subscriptions</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-500 line-through tabular-nums">
            ₹15,000/mo
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            ~78% conf · 0.004% conf per ₹1
          </p>
        </div>
        <div className="p-5 bg-[#142B52]/75">
          <p className="text-xs font-semibold text-[#7DD3FC]">
            Broke2Bankable x402
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#7DD3FC] tabular-nums">
            ₹{spentSoFar}{" "}
            <span className="text-xs font-normal text-[#FBBF24]">
              (Saved ₹{savedVsSub.toLocaleString("en-IN")})
            </span>
          </p>
          <p className="mt-1 text-xs text-[#7DD3FC] tabular-nums">
            Confidence: <strong>{currentConfPct}%</strong> · +{gainedPct}% gain
            ({confPerRupee}%/₹1)
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-xl px-4 py-3 bg-red-950/60 border border-red-500/40 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Main Grid: Evidence Catalog + Bayesian Step Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Oracle Marketplace */}
        <section className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-lg font-extrabold text-[#7DD3FC]">
            Micro-Evidence Signals
          </h2>
          <div className="divide-y divide-[#223B64] rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63]">
            {catalog.map((src) => {
              const owned = boughtIds.has(src.id);
              const capBlocked = spentSoFar + src.priceRupees > capRupees;
              return (
                <div
                  key={src.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">
                      {src.category} · {src.provider}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-100 mt-0.5">
                      {src.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {src.summaryHint}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs text-[#FBBF24] tabular-nums">
                      ~+{src.confidenceBoost}% conf
                    </span>
                    <button
                      type="button"
                      disabled={owned || capBlocked || buyingId === src.id}
                      onClick={() => handleBuy(src)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-colors cursor-pointer whitespace-nowrap disabled:cursor-default ${
                        owned
                          ? "bg-[#1A3560] text-[#7DD3FC]"
                          : capBlocked
                            ? "bg-red-950/60 text-red-200 border border-red-500/40"
                            : "bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8]"
                      }`}
                    >
                      {buyingId === src.id && (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      )}
                      {owned ? "Purchased" : `Buy ₹${src.priceRupees}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bayesian Step Log + Verifier */}
        <section className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] p-5">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <h2 className="font-display text-lg font-extrabold text-[#7DD3FC]">
                Bayesian Step Log
              </h2>
              <span className="font-mono text-xs text-[#7DD3FC] tabular-nums">
                {baseConfPct}% → {currentConfPct}%
              </span>
            </div>

            {/* Crisp SVG Line Graph */}
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-36 bg-[#0B172E] rounded-xl border border-[#243B63]"
              aria-label="Bayesian confidence step progression"
            >
              {[0.25, 0.5, 0.75].map((lv) => {
                const y = svgH - padY - lv * (svgH - padY * 2);
                return (
                  <line
                    key={lv}
                    x1={padX}
                    x2={svgW - padX}
                    y1={y}
                    y2={y}
                    stroke="#243B63"
                    strokeDasharray="3 3"
                  />
                );
              })}
              {points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  points={polyline}
                />
              )}
              {points.map((pt, i) => {
                const x =
                  points.length === 1
                    ? svgW / 2
                    : padX + (i / (points.length - 1)) * (svgW - padX * 2);
                const y = svgH - padY - pt.prob * (svgH - padY * 2);
                return (
                  <g key={pt.label}>
                    <circle
                      cx={x}
                      cy={y}
                      r="5"
                      fill={i === points.length - 1 ? "#D97706" : "#0B3D2E"}
                    />
                    <text
                      x={x}
                      y={y - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#F8FAFC"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {Math.round(pt.prob * 100)}%
                    </text>
                    <text
                      x={x}
                      y={svgH - 4}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#94A3B8"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Step rows */}
            {receipts.length === 0 ? (
              <p className="text-xs text-slate-400 mt-3">
                Buy your first ₹3–₹6 local data check to log a verifiable
                Prior → Posterior step.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#1F3559] max-h-56 overflow-y-auto">
                {receipts.map((r) => (
                  <div key={r.receiptId} className="py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#7DD3FC]">
                        {r.receiptId}
                      </span>
                      <span className="font-mono tabular-nums text-[#FBBF24]">
                        {Math.round(r.priorProb * 100)}% →{" "}
                        {Math.round(r.posteriorProb * 100)}%
                      </span>
                    </div>
                    <p className="text-slate-100 mt-0.5">{r.dataPayload}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Receipt Audit Verifier */}
          <div className="rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] p-5">
            <h3 className="font-display text-base font-extrabold text-[#7DD3FC] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D97706]" />
              Verify Receipt Audit ID
            </h3>
            <form onSubmit={handleVerify} className="mt-3 flex gap-2">
              <input
                type="text"
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder={receipts[0]?.receiptId || "x402_XXXXXXXXXXXX"}
                className="flex-1 px-3 py-2 rounded-lg text-xs font-mono bg-[#13284A]/90 border border-[#284573] focus:outline-none focus:border-[#38BDF8]"
              />
              <button
                type="submit"
                disabled={verifying || !verifyInput.trim()}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8] disabled:opacity-40 cursor-pointer"
              >
                {verifying ? "…" : "Verify"}
              </button>
            </form>
            {verifyResult && (
              <div
                className={`mt-3 rounded-lg p-3 text-xs flex items-start gap-2 ${
                  verifyResult.valid
                    ? "bg-emerald-950/60 text-emerald-200 border border-emerald-500/40"
                    : "bg-red-950/60 text-red-200 border border-red-500/40"
                }`}
              >
                {verifyResult.valid ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 text-red-700 mt-0.5" />
                )}
                <span>{verifyResult.message}</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
