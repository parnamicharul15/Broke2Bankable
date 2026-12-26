import { useState } from "react";
import {
  CheckCircle2,
  Circle,
  MessageSquare,
  RefreshCw,
  Search,
} from "lucide-react";
import { GRANT_SCHEMES, RAG_CHUNKS } from "../lib/ragData";
import {
  FounderProfile,
  GrantQaTurn,
  GrantScheme,
  LangCode,
} from "../types/b2b";

interface GrantsRagViewProps {
  profile: FounderProfile;
  lang: LangCode;
  paidOrders: number;
  repeatOrders: number;
  x402Buys: number;
  activeScheme: GrantScheme["id"];
  onSelectScheme: (id: GrantScheme["id"]) => void;
  onToggleUdyam: () => void;
}

export function GrantsRagView({
  profile,
  lang,
  paidOrders,
  repeatOrders,
  x402Buys,
  activeScheme,
  onSelectScheme,
  onToggleUdyam,
}: GrantsRagViewProps) {
  const [query, setQuery] = useState("");
  const [qaResult, setQaResult] = useState<GrantQaTurn | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  const evalCriterion = (c: GrantScheme["criteria"][number]) => {
    switch (c.check) {
      case "udyam":
        return {
          done: profile.udyamRegistered,
          missing: "Register free Udyam PDF (toggle below)",
        };
      case "paid_orders": {
        const tgt = c.target || 10;
        const left = Math.max(0, tgt - paidOrders);
        return {
          done: paidOrders >= tgt,
          missing: `Need ${left} more paid beta orders (${paidOrders}/${tgt})`,
        };
      }
      case "repeat_orders": {
        const tgt = c.target || 3;
        const left = Math.max(0, tgt - repeatOrders);
        return {
          done: repeatOrders >= tgt,
          missing: `Need ${left} more repeat orders (${repeatOrders}/${tgt})`,
        };
      }
      case "x402_buys": {
        const tgt = c.target || 2;
        const left = Math.max(0, tgt - x402Buys);
        return {
          done: x402Buys >= tgt,
          missing: `Run ${left} more x402 market checks (${x402Buys}/${tgt})`,
        };
      }
      case "margin_positive":
        return {
          done: profile.unitEconomics.marginPerUnit > 0,
          missing: "Make selling price higher than variable cost",
        };
      case "capital_plan":
        return {
          done: profile.capExSwaps.length > 0,
          missing: "Complete onboarding wizard CapEx swaps",
        };
    }
  };

  const selectedSchemeObj =
    GRANT_SCHEMES.find((s) => s.id === activeScheme) || GRANT_SCHEMES[0];

  const handleSimulateQa = async () => {
    setSimulating(true);
    setSimError(null);
    try {
      const res = await fetch("/api/grants/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schemeId: selectedSchemeObj.id,
          schemeName: selectedSchemeObj.name,
          lang,
          profile: {
            ideaTitle: profile.ideaTitle,
            city: profile.city,
            capital: profile.capital,
            unitEconomics: profile.unitEconomics,
          },
          stats: {
            paidOrders,
            repeatOrders,
            x402Buys,
            udyamRegistered: profile.udyamRegistered,
          },
          citations: [
            selectedSchemeObj.citationId,
            "[RAG:UDYAM-FREE]",
            "[RAG:UNIT-ECON]",
            "[RAG:PMF-40]",
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to run simulator.");
      setQaResult(data as GrantQaTurn);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : "Simulator failed.");
    } finally {
      setSimulating(false);
    }
  };

  const filteredChunks = RAG_CHUNKS.filter((ch) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      ch.id.toLowerCase().includes(q) ||
      ch.title.toLowerCase().includes(q) ||
      ch.summary.toLowerCase().includes(q) ||
      ch.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#7DD3FC] tracking-tight">
            Grant Readiness & MSME RAG
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Exact missing steps before applying to Mudra Shishu, NIDHI-PRAYAS,
            PMEGP, or SISFS.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleUdyam}
          className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer self-start sm:self-auto ${
            profile.udyamRegistered
              ? "bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] border-[#0B3D2E]"
              : "bg-[#112445] text-slate-100 border-[#27426E] hover:border-[#38BDF8]"
          }`}
        >
          {profile.udyamRegistered
            ? "Udyam Registered ✓"
            : "Mark Udyam Registered"}
        </button>
      </div>

      {/* Grant Readiness Scoreboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {GRANT_SCHEMES.map((scheme) => {
          const results = scheme.criteria.map((c) => ({
            c,
            r: evalCriterion(c),
          }));
          const doneCount = results.filter((x) => x.r.done).length;
          const pct = Math.round((doneCount / scheme.criteria.length) * 100);
          const active = scheme.id === activeScheme;

          return (
            <button
              key={scheme.id}
              type="button"
              onClick={() => onSelectScheme(scheme.id)}
              className={`text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                active
                  ? "bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] border-[#0B3D2E]"
                  : "bg-[#0F1F3A]/85 text-slate-100 border-[#243B63] hover:border-[#38BDF8]"
              }`}
            >
              <div>
                <p
                  className={`text-xs font-mono ${
                    active ? "text-[#FCD34D]" : "text-[#FBBF24]"
                  }`}
                >
                  {scheme.maxAmount}
                </p>
                <h2 className="font-display text-lg font-extrabold mt-1">
                  {scheme.name}
                </h2>
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    active ? "text-slate-300" : "text-slate-400"
                  }`}
                >
                  {scheme.summary}
                </p>
              </div>
              <div>
                <div className="flex justify-between text-xs font-mono tabular-nums mb-1.5">
                  <span>Readiness</span>
                  <span>{pct}%</span>
                </div>
                <div
                  className={`h-1.5 rounded-full overflow-hidden ${
                    active ? "bg-white/20" : "bg-[#1B3359]"
                  }`}
                >
                  <div
                    className={`h-full rounded-full ${
                      active ? "bg-[#FBBF24]" : "bg-[#38BDF8]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Scheme Missing Checklist + 1-Click Q&A Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-[#7DD3FC]">
              {selectedSchemeObj.name} Checklist
            </h2>
            <span className="font-mono text-[11px] text-slate-400">
              {selectedSchemeObj.citationId}
            </span>
          </div>

          <ul className="divide-y divide-[#1F3559]">
            {selectedSchemeObj.criteria.map((c) => {
              const res = evalCriterion(c);
              return (
                <li key={c.id} className="py-3 flex items-start gap-3 text-xs">
                  {res.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#7DD3FC] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p
                      className={`font-medium ${
                        res.done ? "text-[#7DD3FC]" : "text-slate-100"
                      }`}
                    >
                      {c.label}
                    </p>
                    {!res.done && (
                      <p className="text-[#FBBF24] mt-0.5">{res.missing}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#7DD3FC] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#D97706]" />
                Grant Judge / Banker Q&A Simulator
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Practice tough questions grounded in your live metrics (
                {lang.toUpperCase()}).
              </p>
            </div>
            <button
              type="button"
              disabled={simulating}
              onClick={handleSimulateQa}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {simulating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              1-Click Mock Question
            </button>
          </div>

          {simError && (
            <div className="rounded-lg p-3 bg-red-950/60 border border-red-500/40 text-xs text-red-200">
              {simError}
            </div>
          )}

          {!qaResult && !simulating && !simError && (
            <div className="p-6 rounded-xl bg-[#0B172E] border border-dashed border-[#2C4875] text-center text-xs text-slate-400">
              Click <strong>1-Click Mock Question</strong> to practice answering
              a {selectedSchemeObj.name} panelist using your exact unit margins
              and paid beta traction.
            </div>
          )}

          {qaResult && (
            <div className="space-y-3 rounded-xl bg-[#13284A]/90 border border-[#284573] p-5 text-sm">
              <div>
                <p className="text-[11px] font-mono text-[#FBBF24]">
                  Judge asks · {qaResult.focusArea}
                </p>
                <p className="font-display text-base font-extrabold text-[#7DD3FC] mt-1">
                  “{qaResult.question}”
                </p>
              </div>
              <div className="pt-3 border-t border-[#1F3559]">
                <p className="text-xs font-semibold text-[#7DD3FC] mb-1">
                  Winning Grounded Answer
                </p>
                <p className="text-xs text-slate-100 leading-relaxed">
                  {qaResult.modelAnswer}
                </p>
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="font-mono text-[#7DD3FC]">
                  {qaResult.citations.join(" · ")}
                </span>
                <span>Tip: {qaResult.followUpTip}</span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Searchable MSME Citation Vault */}
      <section className="rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-extrabold text-[#7DD3FC]">
            Indian MSME RAG Citation Vault ({RAG_CHUNKS.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search GST, Mudra, FSSAI, ONDC…"
              className="w-full pl-9 pr-3 py-2 rounded-lg text-xs bg-[#13284A]/90 border border-[#284573] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChunks.map((ch) => (
            <div
              key={ch.id}
              className="p-4 rounded-xl bg-[#13284A]/90 border border-[#284573] space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-[#7DD3FC] font-semibold">{ch.id}</span>
                <span className="text-slate-400">{ch.category}</span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100">
                {ch.title}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {ch.summary}
              </p>
              <p className="text-[11px] text-slate-500">{ch.source}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
