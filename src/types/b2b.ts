export type LangCode = "en" | "hi" | "ta" | "bn";
export type LangSetting = LangCode | "auto";
export type AppTab = "cofounder" | "oracle" | "beta" | "grants" | "sprint";

export type VentureCategory =
  | "food"
  | "craft"
  | "services"
  | "agri"
  | "apparel";

export interface CapExSwap {
  id: string;
  item: string;
  traditionalCost: number;
  leanOption: string;
  leanCost: number;
  saved: number;
  note: string;
}

export interface UnitEconomics {
  sellingPrice: number;
  variableCost: number;
  marginPerUnit: number;
  fixedDailyCost: number;
  estimatedMonthlyUnits: number;
  gstCategory: "goods" | "services";
  gstThreshold: number;
}

export interface FounderProfile {
  ideaTitle: string;
  ideaPitch: string;
  category: VentureCategory;
  city: string;
  stateName: string;
  capital: number;
  dailyHours: number;
  whatsapp: string;
  betaHeadline: string;
  starterWhatsApp: string;
  udyamRegistered: boolean;
  fssaiNeeded: boolean;
  capExSwaps: CapExSwap[];
  unitEconomics: UnitEconomics;
}

export interface RagChunk {
  id: string; // e.g. [RAG:GST-40L]
  title: string;
  category: "Tax" | "Grants" | "Compliance" | "Distribution" | "UnitEcon";
  summary: string;
  details: string;
  keywords: string[];
  source: string;
}

export interface PipelineTrace {
  detectedLang: LangCode;
  routerRule: string;
  path: "JEV_ONLY" | "JEV_PLUS_GEMMA4";
  jevJson: Record<string, string | number | boolean>;
  ragChunks: Array<{ id: string; title: string }>;
  finalWriterSummary: string;
  latencyMs: number;
  estTokens: number;
  rupeesSaved: number;
  offlineFallback?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  lang: LangCode;
  proactive?: boolean;
  trace?: PipelineTrace;
}

export interface X402Source {
  id: string;
  title: string;
  provider: string;
  category: "Market Rate" | "Footfall" | "Competitor" | "Input Cost" | "Policy";
  priceRupees: number;
  likelihoodRatio: number; // Bayesian multiplier if positive
  summaryHint: string;
  dataPreview: string;
  confidenceBoost: number; // display % boost estimate
}

export interface X402Receipt {
  receiptId: string;
  sourceId: string;
  sourceTitle: string;
  provider: string;
  priceRupees: number;
  priorProb: number; // 0..1
  posteriorProb: number; // 0..1
  signal: "FAVORABLE" | "CAUTIOUS";
  dataPayload: string;
  purchasedAt: string;
  signatureHash: string;
}

export interface BetaTester {
  id: string;
  name: string;
  phone: string;
  segment: string;
  stage: "scanned" | "interested" | "paid" | "repeat";
  orderAmount: number;
  note: string;
  date: string;
}

export interface GrantScheme {
  id: "NIDHI-PRAYAS" | "MUDRA-SHISHU" | "PMEGP" | "SISFS";
  name: string;
  maxAmount: string;
  citationId: string;
  summary: string;
  criteria: Array<{
    id: string;
    label: string;
    check: "paid_orders" | "repeat_orders" | "udyam" | "x402_buys" | "margin_positive" | "capital_plan";
    target?: number;
  }>;
}

export interface GrantQaTurn {
  schemeId: GrantScheme["id"];
  question: string;
  focusArea: string;
  modelAnswer: string;
  citations: string[];
  followUpTip: string;
}

export interface SprintTask {
  id: string;
  title: string;
  minutes: number;
  impact: string;
  block: "Build" | "Sell" | "Evidence" | "Finance";
  completed: boolean;
}

export interface PersistedState {
  hasOnboarded: boolean;
  langSetting: LangSetting;
  profile: FounderProfile;
  x402CapRupees: number;
  x402Receipts: X402Receipt[];
  priorProb: number;
  testers: BetaTester[];
  extraQrScans: number;
  sprintTasks: SprintTask[];
  streakDays: number;
  lastActiveDate: string;
  activeScheme: GrantScheme["id"];
}
