import {
  BetaTester,
  FounderProfile,
  LangCode,
  PersistedState,
  SprintTask,
  VentureCategory,
  X402Source,
} from "../types/b2b";

export const INDIAN_CITIES = [
  { city: "Jaipur", state: "Rajasthan" },
  { city: "Indore", state: "Madhya Pradesh" },
  { city: "Lucknow", state: "Uttar Pradesh" },
  { city: "Coimbatore", state: "Tamil Nadu" },
  { city: "Siliguri", state: "West Bengal" },
  { city: "Patna", state: "Bihar" },
  { city: "Surat", state: "Gujarat" },
  { city: "Nagpur", state: "Maharashtra" },
  { city: "Bhubaneswar", state: "Odisha" },
];

export const CATEGORY_LABELS: Record<VentureCategory, string> = {
  food: "Food & Tiffin",
  craft: "Handmade & D2C",
  services: "Campus Services / Tech",
  agri: "Agri & Farm Direct",
  apparel: "Thrift & Apparel",
};

export function generateOfflineBlueprint(params: {
  ideaText: string;
  category: VentureCategory;
  city: string;
  stateName: string;
  capital: number;
  dailyHours: number;
  whatsapp?: string;
  lang?: LangCode;
}): FounderProfile {
  const cap = Math.max(500, Math.min(50000, Math.round(params.capital)));
  const title =
    params.ideaText.trim() || "Campus Protein Poha & Sprout Tiffin";
  const isService = params.category === "services";

  const templates: Record<
    VentureCategory,
    {
      price: number;
      varCost: number;
      fixedDaily: number;
      fssai: boolean;
      headline: string;
      wa: string;
      swaps: Array<{
        item: string;
        traditionalCost: number;
        leanOption: string;
        ratio: number;
        note: string;
      }>;
    }
  > = {
    food: {
      price: 85,
      varCost: 38,
      fixedDaily: 120,
      fssai: true,
      headline: `Hot, macro-packed campus drop in ${params.city}`,
      wa: `Hey! Launching ${title} near campus in ${params.city}. Fresh daily batch at ₹85 (only 25 trial spots). Reply YES to reserve yours!`,
      swaps: [
        {
          item: "Commercial Kitchen Rent",
          traditionalCost: 22000,
          leanOption: "Shared Home/Hostel Pre-Order Batch",
          ratio: 0.14,
          note: "Zero lock-in rent until 25+ repeat orders.",
        },
        {
          item: "Printed Custom Boxes",
          traditionalCost: 8500,
          leanOption: "Food-Grade Kraft Pouches + Stamp Seal",
          ratio: 0.18,
          note: "Looks artisanal at ₹4/pack.",
        },
        {
          item: "Delivery Fleet / Aggregator",
          traditionalCost: 14000,
          leanOption: "Campus Pickup Point + WhatsApp Window",
          ratio: 0.08,
          note: "Saves 28% aggregator commission [RAG:ONDC-SELL].",
        },
      ],
    },
    craft: {
      price: 299,
      varCost: 130,
      fixedDaily: 80,
      fssai: false,
      headline: `Small-batch handmade drop crafted in ${params.city}`,
      wa: `Introducing ${title} — limited handmade drop in ${params.city} at ₹299. Only 25 beta pieces available! Reply ORDER to claim.`,
      swaps: [
        {
          item: "Bulk Raw Inventory",
          traditionalCost: 18000,
          leanOption: "Pre-Order Micro-Batch (Made to Order)",
          ratio: 0.28,
          note: "Eliminates dead stock risk.",
        },
        {
          item: "Shopify + Paid Ads",
          traditionalCost: 12000,
          leanOption: "Instagram Reels + Direct UPI QR Link",
          ratio: 0.05,
          note: "Zero MDR settlement [RAG:UPI-ZERO].",
        },
        {
          item: "Custom Mould Packaging",
          traditionalCost: 6000,
          leanOption: "Local Print Shop Thank-You Card + Jute Tie",
          ratio: 0.15,
          note: "Unbox-worthy feel under ₹12/order.",
        },
      ],
    },
    services: {
      price: 499,
      varCost: 90,
      fixedDaily: 50,
      fssai: false,
      headline: `Fast, reliable ${title} right in ${params.city}`,
      wa: `Need help fast? Offering ${title} in ${params.city} at founder beta rate ₹499 (first 25 slots only). Ping me on WhatsApp!`,
      swaps: [
        {
          item: "Co-Working Office Lease",
          traditionalCost: 15000,
          leanOption: "Library/Home Desk + Google Meet Slot",
          ratio: 0.0,
          note: "Keep fixed overhead zero during PoC.",
        },
        {
          item: "Paid SaaS CRM Suite",
          traditionalCost: 7500,
          leanOption: "Google Sheet + WhatsApp Broadcast List",
          ratio: 0.04,
          note: "Good enough for first 100 clients.",
        },
        {
          item: "Agency Portfolio Website",
          traditionalCost: 18000,
          leanOption: "1-Page Notion/QR Beta Poster",
          ratio: 0.06,
          note: "Launch in 2 hours instead of 2 weeks.",
        },
      ],
    },
    agri: {
      price: 160,
      varCost: 78,
      fixedDaily: 110,
      fssai: true,
      headline: `Direct-from-farm fresh harvest drop in ${params.city}`,
      wa: `Farm-direct ${title} arriving this Sunday in ${params.city}! Zero middlemen, ₹160/pack. Reply FRESH to book one of 25 slots.`,
      swaps: [
        {
          item: "Cold Storage Unit",
          traditionalCost: 35000,
          leanOption: "Sunday Pre-Booked Harvest Window",
          ratio: 0.12,
          note: "Sell out within 8 hours of pickup.",
        },
        {
          item: "Wholesale Truck Lease",
          traditionalCost: 18000,
          leanOption: "Shared Tempo / Morning Auto Slot",
          ratio: 0.2,
          note: "Split cost per trip across 25 orders.",
        },
        {
          item: "Retail Shopfront Deposit",
          traditionalCost: 30000,
          leanOption: "Society Gate Pop-Up + UPI Standee",
          ratio: 0.06,
          note: "Turn residential societies into weekly hubs.",
        },
      ],
    },
    apparel: {
      price: 449,
      varCost: 210,
      fixedDaily: 90,
      fssai: false,
      headline: `Curated limited drop — ${title} in ${params.city}`,
      wa: `New campus drop live! ${title} starting ₹449 in ${params.city}. Only 25 curated pieces — DM or reply DROP to lock size.`,
      swaps: [
        {
          item: "Full Size-Run Stock",
          traditionalCost: 28000,
          leanOption: "Curated 10-Piece Drop + Restock Votes",
          ratio: 0.34,
          note: "Only stock sizes your beta group votes for.",
        },
        {
          item: "Studio Photoshoot",
          traditionalCost: 12000,
          leanOption: "Golden-Hour Terrace Shoot on Phone",
          ratio: 0.02,
          note: "Authentic campus shots outperform studio.",
        },
        {
          item: "Retail Rack Space",
          traditionalCost: 16000,
          leanOption: "Hostel Fest Pop-Up Table",
          ratio: 0.1,
          note: "High impulse traffic with zero monthly rent.",
        },
      ],
    },
  };

  const t = templates[params.category];
  const rawSwapSum = t.swaps.reduce(
    (acc, s) => acc + Math.max(150, Math.round(cap * s.ratio)),
    0
  );
  const scaleFactor = rawSwapSum > cap * 0.72 ? (cap * 0.72) / rawSwapSum : 1;

  const capExSwaps = t.swaps.map((s, idx) => {
    const leanCost =
      s.ratio === 0 ? 0 : Math.round(Math.max(100, cap * s.ratio * scaleFactor));
    return {
      id: `swap-${idx + 1}`,
      item: s.item,
      traditionalCost: s.traditionalCost,
      leanOption: s.leanOption,
      leanCost,
      saved: Math.max(0, s.traditionalCost - leanCost),
      note: s.note,
    };
  });

  return {
    ideaTitle: title,
    ideaPitch: `${title} built lean for ${params.city}, ${params.stateName} with ₹${cap.toLocaleString("en-IN")} starting capital and ${params.dailyHours} hrs/day.`,
    category: params.category,
    city: params.city || "Jaipur",
    stateName: params.stateName || "Rajasthan",
    capital: cap,
    dailyHours: params.dailyHours || 2,
    whatsapp: params.whatsapp || "+91 98290 00125",
    betaHeadline: t.headline,
    starterWhatsApp: t.wa,
    udyamRegistered: false,
    fssaiNeeded: t.fssai,
    capExSwaps,
    unitEconomics: {
      sellingPrice: t.price,
      variableCost: t.varCost,
      marginPerUnit: t.price - t.varCost,
      fixedDailyCost: t.fixedDaily,
      estimatedMonthlyUnits: Math.max(
        30,
        Math.round((cap * 0.85) / Math.max(15, t.varCost))
      ),
      gstCategory: isService ? "services" : "goods",
      gstThreshold: isService ? 2000000 : 4000000,
    },
  };
}

export function getX402Catalog(profile: FounderProfile): X402Source[] {
  const city = profile.city || "Jaipur";
  if (profile.category === "food" || profile.category === "agri") {
    return [
      {
        id: "mandi-pulse",
        title: `Live Mandi Wholesale Rate Sheet (${city})`,
        provider: "AgMarkNet Micro-Node",
        category: "Input Cost",
        priceRupees: 4,
        likelihoodRatio: 1.75,
        summaryHint: "Verify ingredient/raw pack cost against local mandi prices.",
        dataPreview: `Wholesale input basket in ${city} trending 11% below retail kirana; bulk weekly buy trims ₹7/unit.`,
        confidenceBoost: 14,
      },
      {
        id: "hostel-footfall",
        title: `Campus & Hostel Meal Gap Index`,
        provider: "Hyperlocal Pulse India",
        category: "Footfall",
        priceRupees: 6,
        likelihoodRatio: 1.9,
        summaryHint: "Check evening snack/tiffin demand spikes around colleges.",
        dataPreview: `Peak ordering window 7:30–9:30 PM within 1.5 km of student clusters; 62% prefer subscription packs.`,
        confidenceBoost: 16,
      },
      {
        id: "comp-pricing",
        title: `Local Competitor Price Benchmark`,
        provider: "BazaarScan Micro-API",
        category: "Competitor",
        priceRupees: 5,
        likelihoodRatio: 1.55,
        summaryHint: "Compare 8 nearby sellers' menu price and pack size.",
        dataPreview: `Median competitor sells at ₹${profile.unitEconomics.sellingPrice + 25} on aggregators; direct ₹${profile.unitEconomics.sellingPrice} stays 18% sharper.`,
        confidenceBoost: 11,
      },
      {
        id: "fssai-check",
        title: `${profile.stateName} Micro-Food Compliance Ping`,
        provider: "ComplianceLite Node",
        category: "Policy",
        priceRupees: 3,
        likelihoodRatio: 1.35,
        summaryHint: "Confirm ₹100/yr FSSAI Basic eligibility vs full license.",
        dataPreview: `Turnover under ₹12L qualifies for FSSAI Basic Registration (₹100/yr on FoSCoS) [RAG:FSSAI-BASIC].`,
        confidenceBoost: 8,
      },
      {
        id: "packaging-rate",
        title: `Kraft Pouch Wholesale Cluster Quotes`,
        provider: "Indiamart Spot Oracle",
        category: "Input Cost",
        priceRupees: 6,
        likelihoodRatio: 1.5,
        summaryHint: "Spot-rate MOQ 100 biodegradable pouches near your district.",
        dataPreview: `Local distributor offers 100 food-grade pouches at ₹380 (₹3.80/unit) with same-day pickup.`,
        confidenceBoost: 10,
      },
    ];
  }

  return [
    {
      id: "demand-pulse",
      title: `${city} Search & Campus Demand Pulse`,
      provider: "Hyperlocal Pulse India",
      category: "Footfall",
      priceRupees: 5,
      likelihoodRatio: 1.82,
      summaryHint: "Measure monthly local queries & willingness to pay.",
      dataPreview: `Tier-2/3 ${city} cluster shows +34% YoY inquiry growth for affordable ${profile.category} offerings.`,
      confidenceBoost: 15,
    },
    {
      id: "comp-benchmark",
      title: `Top 10 Nearby Price & Delivery Audit`,
      provider: "BazaarScan Micro-API",
      category: "Competitor",
      priceRupees: 6,
      likelihoodRatio: 1.65,
      summaryHint: "Benchmark turnaround speed and pricing of rivals.",
      dataPreview: `Direct WhatsApp booking undercuts online platforms by 21% while preserving ${Math.round((profile.unitEconomics.marginPerUnit / Math.max(1, profile.unitEconomics.sellingPrice)) * 100)}% margin.`,
      confidenceBoost: 13,
    },
    {
      id: "supplier-moq",
      title: `Small-Batch Supplier MOQ Index`,
      provider: "Indiamart Spot Oracle",
      category: "Input Cost",
      priceRupees: 4,
      likelihoodRatio: 1.48,
      summaryHint: "Find suppliers willing to serve orders under ₹5,000.",
      dataPreview: `3 verified regional vendors accept ₹1,500 trial MOQ with UPI escrow comfort.`,
      confidenceBoost: 10,
    },
    {
      id: "udyam-grant-match",
      title: `${profile.stateName} Grant Window Check`,
      provider: "PolicyLedger x402",
      category: "Policy",
      priceRupees: 5,
      likelihoodRatio: 1.4,
      summaryHint: "Check active Mudra Shishu / incubator cohort deadlines.",
      dataPreview: `Regional banks prioritizing digital-UPI micro-units with 10+ verified orders [RAG:MUDRA-SHISHU].`,
      confidenceBoost: 9,
    },
  ];
}

export function buildSprintTasks(dailyHours: number, profile: FounderProfile): SprintTask[] {
  const totalMin = Math.max(60, Math.round(dailyHours * 60));
  const b1 = Math.round(totalMin * 0.25);
  const b2 = Math.round(totalMin * 0.35);
  const b3 = Math.round(totalMin * 0.2);
  const b4 = Math.max(15, totalMin - b1 - b2 - b3);

  return [
    {
      id: "sp-1",
      title: `Run 1 x402 market check for ${profile.city} input prices`,
      minutes: b1,
      impact: "Raises Bayesian confidence & trims unit cost",
      block: "Evidence",
      completed: false,
    },
    {
      id: "sp-2",
      title: `Print or share Campus Beta Poster with 10 target buyers`,
      minutes: b2,
      impact: "Target: 3–5 new paid trial orders today",
      block: "Sell",
      completed: false,
    },
    {
      id: "sp-3",
      title: `Follow up with last beta buyers on WhatsApp for repeat orders`,
      minutes: b3,
      impact: "Boosts PMF retention toward 25%+",
      block: "Build",
      completed: false,
    },
    {
      id: "sp-4",
      title: `Reconcile today's UPI QR receipts & update Grant Checklist`,
      minutes: b4,
      impact: "Builds Mudra Shishu / PMEGP bank trail",
      block: "Finance",
      completed: false,
    },
  ];
}

export function createInitialDemoState(): PersistedState {
  const profile = generateOfflineBlueprint({
    ideaText: "Protein Poha & Sprout Tiffin",
    category: "food",
    city: "Jaipur",
    stateName: "Rajasthan",
    capital: 6000,
    dailyHours: 2,
    whatsapp: "+91 98290 00125",
  });

  const testers: BetaTester[] = [
    {
      id: "t-1",
      name: "Rohan Sharma",
      phone: "9829011201",
      segment: "Hostel B (Gym)",
      stage: "repeat",
      orderAmount: 170,
      note: "Ordered 2nd weekly pack",
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: "t-2",
      name: "Ananya Verma",
      phone: "9829011202",
      segment: "Hostel A",
      stage: "repeat",
      orderAmount: 85,
      note: "Loves low-oil option",
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: "t-3",
      name: "Vikram Meena",
      phone: "9829011203",
      segment: "PG Block 4",
      stage: "paid",
      orderAmount: 85,
      note: "Paid via UPI QR",
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: "t-4",
      name: "Pooja Saini",
      phone: "9829011204",
      segment: "Library Crew",
      stage: "paid",
      orderAmount: 85,
      note: "Asked about evening batch",
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: "t-5",
      name: "Karan Joshi",
      phone: "9829011205",
      segment: "Hostel B (Gym)",
      stage: "paid",
      orderAmount: 85,
      note: "First trial completed",
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: "t-6",
      name: "Neha Tiwari",
      phone: "9829011206",
      segment: "Hostel A",
      stage: "interested",
      orderAmount: 0,
      note: "Replied YES on WhatsApp",
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: "t-7",
      name: "Siddharth Rao",
      phone: "9829011207",
      segment: "PG Block 4",
      stage: "interested",
      orderAmount: 0,
      note: "Checking Jain/no-onion option",
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: "t-8",
      name: "Divya Nair",
      phone: "9829011208",
      segment: "Library Crew",
      stage: "scanned",
      orderAmount: 0,
      note: "Scanned canteen poster QR",
      date: new Date().toISOString().slice(0, 10),
    },
  ];

  return {
    hasOnboarded: true,
    langSetting: "auto",
    profile,
    x402CapRupees: 50,
    x402Receipts: [],
    priorProb: 0.28,
    testers,
    extraQrScans: 14,
    sprintTasks: buildSprintTasks(2, profile),
    streakDays: 4,
    lastActiveDate: new Date().toISOString().slice(0, 10),
    activeScheme: "MUDRA-SHISHU",
  };
}
