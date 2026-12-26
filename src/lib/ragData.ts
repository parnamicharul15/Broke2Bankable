import { GrantScheme, RagChunk } from "../types/b2b";

export const RAG_CHUNKS: RagChunk[] = [
  {
    id: "[RAG:GST-40L]",
    title: "GST Exemption for Goods (₹40 Lakh)",
    category: "Tax",
    summary:
      "Intrastate suppliers of goods enjoy GST registration exemption up to ₹40 lakh annual turnover in most Indian states (₹20 lakh in select special category states).",
    details:
      "Do not waste ₹3,000–₹5,000 on GST consultants on Day 1. Until your sales approach ₹35 lakh within your state (and assuming no inter-state e-commerce supply requiring mandatory registration), operate cleanly with Udyam + UPI merchant QR.",
    keywords: ["gst", "tax", "40", "turnover", "goods", "registration", "threshold", "लिमिट"],
    source: "CBIC GST Threshold Notification 10/2019-CT",
  },
  {
    id: "[RAG:GST-20L]",
    title: "GST Exemption for Services (₹20 Lakh)",
    category: "Tax",
    summary:
      "Service providers are exempt from GST registration up to ₹20 lakh aggregate annual turnover (₹10 lakh in specified special states).",
    details:
      "Freelancers, campus tutors, micro-agencies, and repair services can bill clients without charging GST until approaching ₹20L/year intrastate turnover.",
    keywords: ["gst", "service", "services", "20", "agency", "freelance", "threshold"],
    source: "CGST Act Section 22",
  },
  {
    id: "[RAG:UDYAM-FREE]",
    title: "Free Online Udyam MSME Registration",
    category: "Compliance",
    summary:
      "Udyam registration is 100% free, paperless, Aadhaar-linked, and issued directly via udyamregistration.gov.in — never pay middlemen.",
    details:
      "Unlocks Mudra loan eligibility, priority lending, trademark fee rebates (50% discount for micro enterprises), and collateral-free CGTMSE pathways.",
    keywords: ["udyam", "msme", "registration", "free", "aadhaar", "certificate"],
    source: "Ministry of MSME — Udyam Portal",
  },
  {
    id: "[RAG:MUDRA-SHISHU]",
    title: "PMMY Mudra Shishu Loan (Up to ₹50,000)",
    category: "Grants",
    summary:
      "Collateral-free working capital micro-loans up to ₹50,000 for early micro-businesses under Pradhan Mantri Mudra Yojana (Shishu tier).",
    details:
      "Banks love real transaction proof: show 15–30 days of consistent UPI receipts, unit economics sheet, Udyam certificate, and a simple 1-page cashflow projection.",
    keywords: ["mudra", "shishu", "loan", "50000", "bank", "grant", "working capital"],
    source: "PMMY Official Scheme Guidelines",
  },
  {
    id: "[RAG:PMEGP-SUBSIDY]",
    title: "PMEGP Credit-Linked Subsidy (15%–35%)",
    category: "Grants",
    summary:
      "Prime Minister's Employment Generation Programme offers 15%–35% capital subsidy for new manufacturing (up to ₹50L) and service (up to ₹20L) micro-enterprises.",
    details:
      "Rural and special-category Tier-2/3 founders get 25%–35% margin money subsidy. Requires 8th-pass minimum for larger projects, DPR, and KVIC/DIC application.",
    keywords: ["pmegp", "subsidy", "kvic", "loan", "grant", "rural", "tier-2"],
    source: "KVIC PMEGP Revised Guidelines",
  },
  {
    id: "[RAG:NIDHI-PRAYAS]",
    title: "DST NIDHI-PRAYAS Prototype Grant (Up to ₹10L)",
    category: "Grants",
    summary:
      "Non-dilutive prototype grant up to ₹10 lakh routed through DST-approved Technology Business Incubators (TBIs) for hardware or novel product ideas.",
    details:
      "Best suited for student innovators turning an idea into a working beta prototype. Showing paid beta interest and validated problem evidence strongly boosts selection odds.",
    keywords: ["nidhi", "prayas", "grant", "incubator", "prototype", "student", "dst"],
    source: "DST NIDHI-PRAYAS Framework",
  },
  {
    id: "[RAG:SISFS-SEED]",
    title: "Startup India Seed Fund Scheme (SISFS)",
    category: "Grants",
    summary:
      "Up to ₹20 lakh grant for PoC/prototype validation and up to ₹50 lakh convertible/debt funding for market entry via DPIIT incubators.",
    details:
      "Requires DPIIT recognition, incorporated entity (Pvt Ltd / LLP / Partnership), and strong early validation metrics such as repeat customers and clear unit margins.",
    keywords: ["sisfs", "seed fund", "dpiit", "startup india", "grant", "funding"],
    source: "DPIIT Startup India Seed Fund Guidelines",
  },
  {
    id: "[RAG:FSSAI-BASIC]",
    title: "FSSAI Basic Registration (₹100/year)",
    category: "Compliance",
    summary:
      "Small food businesses and tiffin services under ₹12 lakh annual turnover only need basic FSSAI registration costing ₹100 per year.",
    details:
      "Apply directly on FoSCoS (foscos.fssai.gov.in). Avoid paying full state license fees early; keep hygiene photo logs ready for hostel/college trust.",
    keywords: ["fssai", "food", "tiffin", "hygiene", "license", "foscos"],
    source: "FSSAI FoSCoS Basic Registration Rules",
  },
  {
    id: "[RAG:ONDC-SELL]",
    title: "ONDC Low-Commission Distribution",
    category: "Distribution",
    summary:
      "Open Network for Digital Commerce lets micro-sellers avoid 25%–30% aggregator commissions once ready to expand beyond WhatsApp/campus.",
    details:
      "Start with zero-fee WhatsApp + UPI QR inside 1 km radius. Once repeat orders exceed 25%/month, onboard a seller app on ONDC for neighborhood reach.",
    keywords: ["ondc", "swiggy", "zomato", "delivery", "commission", "whatsapp", "distribution"],
    source: "ONDC Seller Network Guide",
  },
  {
    id: "[RAG:PMF-40]",
    title: "Sean Ellis PMF & Repeat Rate Rule",
    category: "UnitEcon",
    summary:
      "For hyperlocal micro-businesses, >25% paid-to-repeat order conversion within 14 days signals stronger early PMF than raw Instagram likes.",
    details:
      "Track QR Scans → Interested → Paid Trial → Repeat Order. Fix the single steepest funnel drop-off before buying ads or expensive packaging.",
    keywords: ["pmf", "repeat", "retention", "funnel", "orders", "beta", "customers"],
    source: "Lean Micro-Venture PMF Heuristic",
  },
  {
    id: "[RAG:UNIT-ECON]",
    title: "Rule of 40%+ Contribution Margin",
    category: "UnitEcon",
    summary:
      "Aim for selling price at least 1.7× variable cost per unit so small discounts, wastage, and packaging still leave real cash profit.",
    details:
      "Daily target to earn ₹10,000/month profit = ceil((10000/30 + fixedDailyCost) / contributionMarginPerUnit).",
    keywords: ["margin", "price", "profit", "unit", "payback", "10000", "affordable", "cost"],
    source: "Broke2Bankable Unit Economics Engine",
  },
  {
    id: "[RAG:UPI-ZERO]",
    title: "Zero-MDR Merchant UPI QR",
    category: "Distribution",
    summary:
      "Personal and small-merchant UPI QR payments carry 0% MDR, giving instant settlement into your bank account for clean audit trails.",
    details:
      "Every ₹100 collected on a dedicated merchant QR automatically builds the bank statement proof required by Mudra Shishu and PMEGP lenders.",
    keywords: ["upi", "qr", "payment", "mdr", "bank", "cashflow"],
    source: "NPCI / DFS Zero-MDR Policy",
  },
];

export function retrieveRagChunks(query: string, maxChunks = 3): RagChunk[] {
  const lower = query.toLowerCase();
  const scored = RAG_CHUNKS.map((chunk) => {
    let score = 0;
    for (const kw of chunk.keywords) {
      if (lower.includes(kw)) score += 2;
    }
    if (lower.includes(chunk.category.toLowerCase())) score += 1;
    return { chunk, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return [RAG_CHUNKS[10], RAG_CHUNKS[2]]; // default UnitEcon + Udyam
  }
  return scored.slice(0, maxChunks).map((s) => s.chunk);
}

export const GRANT_SCHEMES: GrantScheme[] = [
  {
    id: "MUDRA-SHISHU",
    name: "Mudra Shishu",
    maxAmount: "Up to ₹50,000",
    citationId: "[RAG:MUDRA-SHISHU]",
    summary:
      "Fastest collateral-free micro-loan for Tier-2/3 founders with early UPI sales proof.",
    criteria: [
      { id: "c1", label: "Udyam MSME registered (free online)", check: "udyam" },
      { id: "c2", label: "At least 10 paid beta orders logged", check: "paid_orders", target: 10 },
      { id: "c3", label: "At least 2 x402 market evidence checks", check: "x402_buys", target: 2 },
      { id: "c4", label: "Positive unit contribution margin", check: "margin_positive" },
    ],
  },
  {
    id: "NIDHI-PRAYAS",
    name: "NIDHI-PRAYAS",
    maxAmount: "Up to ₹10 Lakh",
    citationId: "[RAG:NIDHI-PRAYAS]",
    summary:
      "Non-dilutive prototype grant for student & hardware/product innovators via TBIs.",
    criteria: [
      { id: "p1", label: "At least 12 paid beta trials completed", check: "paid_orders", target: 12 },
      { id: "p2", label: "At least 3 repeat customer orders", check: "repeat_orders", target: 3 },
      { id: "p3", label: "At least 3 x402 evidence audits bought", check: "x402_buys", target: 3 },
      { id: "p4", label: "Lean CapEx swap plan documented", check: "capital_plan" },
    ],
  },
  {
    id: "PMEGP",
    name: "PMEGP Subsidy",
    maxAmount: "15%–35% Subsidy",
    citationId: "[RAG:PMEGP-SUBSIDY]",
    summary:
      "Credit-linked subsidy under KVIC/DIC for new micro-manufacturing & service setups.",
    criteria: [
      { id: "g1", label: "Udyam MSME registered", check: "udyam" },
      { id: "g2", label: "At least 15 paid orders for DPR proof", check: "paid_orders", target: 15 },
      { id: "g3", label: "CapEx lean swap sheet ready", check: "capital_plan" },
      { id: "g4", label: "At least 2 mandi/rate x402 checks", check: "x402_buys", target: 2 },
    ],
  },
  {
    id: "SISFS",
    name: "Startup India Seed Fund",
    maxAmount: "Up to ₹20L Grant",
    citationId: "[RAG:SISFS-SEED]",
    summary:
      "PoC & market-entry validation capital via DPIIT-approved incubators.",
    criteria: [
      { id: "s1", label: "At least 20 paid beta orders", check: "paid_orders", target: 20 },
      { id: "s2", label: "At least 5 repeat orders (PMF proof)", check: "repeat_orders", target: 5 },
      { id: "s3", label: "At least 3 x402 verified receipts", check: "x402_buys", target: 3 },
      { id: "s4", label: "Positive contribution margin > 0", check: "margin_positive" },
    ],
  },
];
