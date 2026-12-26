/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Plus, RotateCcw } from "lucide-react";
import { BetaPmfView } from "./components/BetaPmfView";
import { DailySprintView } from "./components/DailySprintView";
import { FloatingAiBot } from "./components/FloatingAiBot";
import { GrantsRagView } from "./components/GrantsRagView";
import { OnboardingWizard } from "./components/OnboardingWizard";
import { OverviewCoFounder } from "./components/OverviewCoFounder";
import { X402OracleView } from "./components/X402OracleView";
import { LANG_PACKS } from "./lib/i18n";
import { runCoFounderPipeline } from "./lib/pipeline";
import { buildSprintTasks, createInitialDemoState } from "./lib/templates";
import {
  AppTab,
  BetaTester,
  ChatMessage,
  FounderProfile,
  GrantScheme,
  LangCode,
  LangSetting,
  PersistedState,
  SprintTask,
  X402Receipt,
} from "./types/b2b";

const STORAGE_KEY = "b2b_cofounder_v2";

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDemoState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed.profile || !Array.isArray(parsed.testers)) {
      return createInitialDemoState();
    }
    const base = createInitialDemoState();
    return {
      ...base,
      ...parsed,
      profile: {
        ...base.profile,
        ...parsed.profile,
      },
      x402Receipts: Array.isArray(parsed.x402Receipts)
        ? parsed.x402Receipts
        : [],
      sprintTasks: Array.isArray(parsed.sprintTasks)
        ? parsed.sprintTasks
        : base.sprintTasks,
    };
  } catch {
    return createInitialDemoState();
  }
}

function timeNow(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STAGE_NEXT: Record<BetaTester["stage"], BetaTester["stage"]> = {
  scanned: "interested",
  interested: "paid",
  paid: "repeat",
  repeat: "scanned",
};

export default function App() {
  const [state, setState] = useState<PersistedState>(loadState);
  const [activeTab, setActiveTab] = useState<AppTab>("cofounder");
  const [wizardOpen, setWizardOpen] = useState(false);

  const effectiveLang: LangCode =
    state.langSetting === "auto" ? "en" : state.langSetting;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome-1",
      role: "assistant",
      proactive: true,
      lang: effectiveLang,
      timestamp: timeNow(),
      text: LANG_PACKS[effectiveLang].welcomeMessage(
        state.profile.ideaTitle,
        state.profile.city,
        state.profile.capital
      ),
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [botOpen, setBotOpen] = useState(false);
  const [botUnread, setBotUnread] = useState(0);
  const [peekMessage, setPeekMessage] = useState<ChatMessage | null>(null);
  const [zipStatus, setZipStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const botOpenRef = useRef(botOpen);
  botOpenRef.current = botOpen;
  const hydratedReceiptsRef = useRef(false);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Sync persisted x402 receipts from server's x402_receipts.json
  useEffect(() => {
    if (hydratedReceiptsRef.current) return;
    hydratedReceiptsRef.current = true;
    fetch("/api/x402/receipts")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.receipts) && data.receipts.length > 0) {
          setState((prev) => ({ ...prev, x402Receipts: data.receipts }));
        }
      })
      .catch(() => {
        // Offline-first: ignore server fetch failure cleanly
      });
  }, []);

  const paidOrders = state.testers.filter(
    (t) => t.stage === "paid" || t.stage === "repeat"
  ).length;
  const repeatOrders = state.testers.filter((t) => t.stage === "repeat").length;

  const handleSendMessage = useCallback(
    async (text: string, isProactive = false) => {
      const nextHistory = isProactive
        ? messages
        : [
            ...messages,
            {
              id: `u-${Date.now()}`,
              role: "user" as const,
              text,
              lang: effectiveLang,
              timestamp: timeNow(),
            },
          ];

      if (!isProactive) {
        setMessages(nextHistory);
      }

      setChatLoading(true);
      setChatError(null);

      try {
        const result = await runCoFounderPipeline({
          message: text,
          langSetting: state.langSetting,
          fallbackLang: effectiveLang,
          profile: state.profile,
          testers: state.testers,
          history: nextHistory,
          isProactive,
        });

        const newAssistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: result.reply,
          lang: result.lang,
          proactive: isProactive,
          trace: result.trace,
          timestamp: timeNow(),
        };

        setMessages((prev) => [...prev, newAssistantMsg]);

        if (!botOpenRef.current && isProactive) {
          setBotUnread((c) => c + 1);
          setPeekMessage(newAssistantMsg);
        }
      } catch (err) {
        setChatError(
          err instanceof Error
            ? err.message
            : "Could not reach Co-Founder AI."
        );
      } finally {
        setChatLoading(false);
      }
    },
    [effectiveLang, messages, state.langSetting, state.profile, state.testers]
  );

  const handleProactivePing = () => {
    const prompt =
      effectiveLang === "hi"
        ? `मेरे बिज़नेस (${state.profile.ideaTitle}) के लाइव नंबर और ${paidOrders} paid orders देखकर एक सबसे ज़रूरी अगला कदम बताओ।`
        : effectiveLang === "ta"
          ? `எனது வணிக (${state.profile.ideaTitle}) எண்கள் மற்றும் ${paidOrders} paid orders அடிப்படையில் அடுத்த சிறந்த நடவடிக்கையை கூறு.`
          : effectiveLang === "bn"
            ? `আমার ব্যবসা (${state.profile.ideaTitle}) ও ${paidOrders} paid orders দেখে পরের সবচেয়ে জরুরি পদক্ষেপটি বলো।`
            : `Review ${state.profile.ideaTitle} (${paidOrders} paid orders, ${state.x402Receipts.length} x402 receipts) and proactively give me the single highest-ROI next move today.`;
    handleSendMessage(prompt, true);
  };

  const handleCompleteOnboarding = (newProfile: FounderProfile) => {
    const newTasks = buildSprintTasks(newProfile.dailyHours, newProfile);
    setState((prev) => ({
      ...prev,
      hasOnboarded: true,
      profile: newProfile,
      sprintTasks: newTasks,
    }));
    setWizardOpen(false);
    setActiveTab("cofounder");
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        proactive: true,
        lang: effectiveLang,
        timestamp: timeNow(),
        text: LANG_PACKS[effectiveLang].welcomeMessage(
          newProfile.ideaTitle,
          newProfile.city,
          newProfile.capital
        ),
      },
    ]);
  };

  const handleBuyReceipt = (receipt: X402Receipt) => {
    setState((prev) => ({
      ...prev,
      x402Receipts: [receipt, ...prev.x402Receipts],
    }));
  };

  const handleUpdateCap = (cap: number) => {
    setState((prev) => ({ ...prev, x402CapRupees: cap }));
  };

  const handleAddTester = (entry: Omit<BetaTester, "id" | "date">) => {
    setState((prev) => ({
      ...prev,
      testers: [
        {
          ...entry,
          id: `t-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev.testers,
      ],
    }));
  };

  const handleCycleStage = (id: string) => {
    setState((prev) => ({
      ...prev,
      testers: prev.testers.map((t) => {
        if (t.id !== id) return t;
        const nextStage = STAGE_NEXT[t.stage];
        const nextAmt =
          nextStage === "repeat"
            ? prev.profile.unitEconomics.sellingPrice * 2
            : nextStage === "paid"
              ? prev.profile.unitEconomics.sellingPrice
              : 0;
        return { ...t, stage: nextStage, orderAmount: nextAmt };
      }),
    }));
  };

  const handleDeleteTester = (id: string) => {
    setState((prev) => ({
      ...prev,
      testers: prev.testers.filter((t) => t.id !== id),
    }));
  };

  const handleToggleTask = (id: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const nextTasks = prev.sprintTasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      );
      const anyDone = nextTasks.some((t) => t.completed);
      const streak =
        anyDone && prev.lastActiveDate !== today
          ? prev.streakDays + 1
          : prev.streakDays;
      return {
        ...prev,
        sprintTasks: nextTasks,
        streakDays: streak,
        lastActiveDate: today,
      };
    });
  };

  const handleAddSprintTask = (
    title: string,
    minutes: number,
    block: SprintTask["block"]
  ) => {
    setState((prev) => ({
      ...prev,
      sprintTasks: [
        ...prev.sprintTasks,
        {
          id: `sp-${Date.now()}`,
          title,
          minutes,
          block,
          impact: "Founder custom focus block",
          completed: false,
        },
      ],
    }));
  };

  const handleDeleteSprintTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      sprintTasks: prev.sprintTasks.filter((t) => t.id !== id),
    }));
  };

  const handleRegenerateSprint = () => {
    setState((prev) => ({
      ...prev,
      sprintTasks: buildSprintTasks(prev.profile.dailyHours, prev.profile),
    }));
  };

  const handleSetLang = (next: LangSetting) => {
    setState((prev) => ({ ...prev, langSetting: next }));
    const code: LangCode = next === "auto" ? "en" : next;
    setMessages((prev) => [
      ...prev,
      {
        id: `lang-${Date.now()}`,
        role: "assistant",
        proactive: true,
        lang: code,
        timestamp: timeNow(),
        text: LANG_PACKS[code].welcomeMessage(
          state.profile.ideaTitle,
          state.profile.city,
          state.profile.capital
        ),
      },
    ]);
  };

  const handleResetDemo = () => {
    const fresh = createInitialDemoState();
    setState(fresh);
    setMessages([
      {
        id: `reset-${Date.now()}`,
        role: "assistant",
        proactive: true,
        lang: "en",
        timestamp: timeNow(),
        text: LANG_PACKS.en.welcomeMessage(
          fresh.profile.ideaTitle,
          fresh.profile.city,
          fresh.profile.capital
        ),
      },
    ]);
  };

  const handleDownloadZip = async () => {
    setZipStatus("loading");
    try {
      const res = await fetch("/api/export/zip");
      if (!res.ok) throw new Error("ZIP unavailable");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "broke2bankable-code.zip";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setZipStatus("done");
      window.setTimeout(() => setZipStatus("idle"), 2500);
    } catch {
      setZipStatus("error");
      window.setTimeout(() => setZipStatus("idle"), 3000);
    }
  };

  const pack = LANG_PACKS[effectiveLang];
  const navItems: Array<{ id: AppTab; label: string }> = [
    { id: "cofounder", label: pack.nav.cofounder },
    { id: "oracle", label: pack.nav.oracle },
    { id: "beta", label: pack.nav.beta },
    { id: "grants", label: pack.nav.grants },
    { id: "sprint", label: pack.nav.sprint },
  ];

  return (
    <div className="min-h-screen flex flex-col b2b-canvas-bg text-[#F1F5F9]">
      {/* Top Bar Contract: Single row, 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#081120]/80 backdrop-blur-xl border-b border-[#1E355B] no-print">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("cofounder")}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Broke2Bankable
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-6"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[21px] h-[2.5px] bg-[#F59E0B]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold bg-[#F59E0B] text-[#081120] hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            {pack.newIdeaBtn}
          </button>
        </div>
      </header>

      {/* Mobile horizontal tab strip */}
      <div className="md:hidden px-4 py-2 flex items-center gap-2 overflow-x-auto border-b border-[#1E355B] bg-[#0B172E]/85 no-print">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-[#F59E0B] text-[#081120]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-8 py-7 sm:py-9">
        {activeTab === "cofounder" && (
          <OverviewCoFounder
            profile={state.profile}
            langSetting={state.langSetting}
            effectiveLang={effectiveLang}
            messages={messages}
            loading={chatLoading}
            error={chatError}
            streakDays={state.streakDays}
            x402Count={state.x402Receipts.length}
            paidOrders={paidOrders}
            onSendMessage={(text) => handleSendMessage(text, false)}
            onProactivePing={handleProactivePing}
            onOpenWizard={() => setWizardOpen(true)}
          />
        )}

        {activeTab === "oracle" && (
          <X402OracleView
            profile={state.profile}
            capRupees={state.x402CapRupees}
            priorProb={state.priorProb}
            receipts={state.x402Receipts}
            onBuyReceipt={handleBuyReceipt}
            onUpdateCap={handleUpdateCap}
          />
        )}

        {activeTab === "beta" && (
          <BetaPmfView
            profile={state.profile}
            lang={effectiveLang}
            testers={state.testers}
            extraQrScans={state.extraQrScans}
            onAddTester={handleAddTester}
            onCycleStage={handleCycleStage}
            onDeleteTester={handleDeleteTester}
            onBumpScans={() =>
              setState((prev) => ({
                ...prev,
                extraQrScans: prev.extraQrScans + 1,
              }))
            }
          />
        )}

        {activeTab === "grants" && (
          <GrantsRagView
            profile={state.profile}
            lang={effectiveLang}
            paidOrders={paidOrders}
            repeatOrders={repeatOrders}
            x402Buys={state.x402Receipts.length}
            activeScheme={state.activeScheme}
            onSelectScheme={(id: GrantScheme["id"]) =>
              setState((prev) => ({ ...prev, activeScheme: id }))
            }
            onToggleUdyam={() =>
              setState((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  udyamRegistered: !prev.profile.udyamRegistered,
                },
              }))
            }
          />
        )}

        {activeTab === "sprint" && (
          <DailySprintView
            profile={state.profile}
            tasks={state.sprintTasks}
            streakDays={state.streakDays}
            onToggleTask={handleToggleTask}
            onAddTask={handleAddSprintTask}
            onDeleteTask={handleDeleteSprintTask}
            onRegenerate={handleRegenerateSprint}
          />
        )}
      </main>

      {/* Quiet Footer with Language Switcher */}
      <footer className="border-t border-[#1E355B] bg-[#071021]/85 no-print">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400 font-medium">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-extrabold text-white">Broke2Bankable</span>
            <span aria-hidden="true">·</span>
            <div className="flex flex-wrap items-center gap-2">
              <span>Language:</span>
              {(
                [
                  { id: "auto", label: "Auto" },
                  { id: "en", label: "EN" },
                  { id: "hi", label: "हिन्दी" },
                  { id: "ta", label: "தமிழ்" },
                  { id: "bn", label: "বাংলা" },
                ] as Array<{ id: LangSetting; label: string }>
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => handleSetLang(l.id)}
                  className={`cursor-pointer ${
                    state.langSetting === l.id
                      ? "text-[#FBBF24] font-bold underline underline-offset-4"
                      : "hover:text-white"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={zipStatus === "loading"}
              className="inline-flex items-center gap-1.5 text-[#FBBF24] hover:text-[#FCD34D] font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {zipStatus === "loading"
                ? "Preparing ZIP…"
                : zipStatus === "done"
                  ? "ZIP Downloaded"
                  : zipStatus === "error"
                    ? "Retry ZIP"
                    : "Download ZIP"}
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset demo data
            </button>
          </div>
        </div>
      </footer>

      {/* 3-Step Multilingual Onboarding Wizard */}
      <OnboardingWizard
        open={wizardOpen}
        lang={effectiveLang}
        initialProfile={state.profile}
        onClose={() => setWizardOpen(false)}
        onComplete={handleCompleteOnboarding}
      />

      {/* Stylish Floating AI Chat Assistant Bot (accessible from every tab) */}
      <FloatingAiBot
        open={botOpen}
        onToggleOpen={(next) => {
          setBotOpen(next);
          if (next) {
            setBotUnread(0);
            setPeekMessage(null);
          }
        }}
        activeTab={activeTab}
        ideaTitle={state.profile.ideaTitle}
        langSetting={state.langSetting}
        effectiveLang={effectiveLang}
        onChangeLang={handleSetLang}
        messages={messages}
        loading={chatLoading}
        error={chatError}
        unreadCount={botUnread}
        peekMessage={peekMessage}
        onDismissPeek={() => setPeekMessage(null)}
        onSendMessage={(text) => handleSendMessage(text, false)}
        onProactivePing={handleProactivePing}
      />
    </div>
  );
}
