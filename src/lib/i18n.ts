import { LangCode } from "../types/b2b";

export interface LangStrings {
  code: LangCode;
  nativeName: string;
  speechLocale: string;
  brandTag: string;
  nav: {
    cofounder: string;
    oracle: string;
    beta: string;
    grants: string;
    sprint: string;
  };
  newIdeaBtn: string;
  welcomeMessage: (ideaTitle: string, city: string, capital: number) => string;
  chatPlaceholder: string;
  sendLabel: string;
  listenLabel: string;
  listeningLabel: string;
  quickChips: string[];
  traceTitle: string;
  whatsappHeader: string;
  limitedSpots: string;
  onboarding: {
    step1Title: string;
    step1Sub: string;
    step1Placeholder: string;
    step2Title: string;
    step2Sub: string;
    step3Title: string;
    step3Sub: string;
    next: string;
    back: string;
    launch: string;
    generate: string;
  };
}

export const LANG_PACKS: Record<LangCode, LangStrings> = {
  en: {
    code: "en",
    nativeName: "English",
    speechLocale: "en-IN",
    brandTag: "AI Co-Founder",
    nav: {
      cofounder: "Co-Founder",
      oracle: "x402 Oracle",
      beta: "Beta & PMF",
      grants: "Grants",
      sprint: "Daily Sprint",
    },
    newIdeaBtn: "New Idea",
    welcomeMessage: (idea, city, capital) =>
      `Welcome back, founder! I reviewed **${idea}** in ${city} (₹${capital.toLocaleString("en-IN")} capital). Ask me instant math like "daily target for ₹10,000 profit", "GST check", or "payback period" — or open **x402 Oracle** to validate local demand under ₹25.`,
    chatPlaceholder: "Ask your co-founder anything (auto-detects language)…",
    sendLabel: "Send",
    listenLabel: "Speak",
    listeningLabel: "Listening…",
    quickChips: [
      "GST threshold check",
      "Daily target for ₹10,000/mo profit",
      "How many units can I afford?",
      "Payback period in days",
      "How do I get my first 10 paid orders?",
    ],
    traceTitle: "Live Pipeline Trace",
    whatsappHeader: "Campus Beta Drop",
    limitedSpots: "Limited 25 Spots",
    onboarding: {
      step1Title: "What do you want to sell?",
      step1Sub: "Type or speak your rough idea in English, Hindi, Tamil, or Bengali.",
      step1Placeholder: "e.g. Homemade protein poha tiffin for hostel students",
      step2Title: "Your starting constraints",
      step2Sub: "We design lean CapEx swaps that fit comfortably inside your real budget.",
      step3Title: "Your lean launch blueprint",
      step3Sub: "Review asset swaps, unit economics, and campus beta copy before launching.",
      next: "Continue",
      back: "Back",
      launch: "Launch Co-Founder",
      generate: "Build Blueprint",
    },
  },
  hi: {
    code: "hi",
    nativeName: "हिन्दी",
    speechLocale: "hi-IN",
    brandTag: "AI को-फाउंडर",
    nav: {
      cofounder: "को-फाउंडर",
      oracle: "x402 ओरेकल",
      beta: "बीटा और PMF",
      grants: "ग्रांट्स",
      sprint: "आज का स्प्रिंट",
    },
    newIdeaBtn: "नया आइडिया",
    welcomeMessage: (idea, city, capital) =>
      `नमस्ते फाउंडर! मैंने ${city} में **${idea}** (₹${capital.toLocaleString("en-IN")} कैपिटल) का पूरा प्लान चेक कर लिया है। मुझसे तुरंत पूछो — "GST लिमिट क्या है?", "₹10,000 प्रॉफिट के लिए रोज़ कितने ऑर्डर?", या "पेबैक कितने दिन में?"`,
    chatPlaceholder: "अपना सवाल पूछें या बोलें (भाषा ऑटो-डिटेक्ट)…",
    sendLabel: "भेजें",
    listenLabel: "बोलें",
    listeningLabel: "सुन रहे हैं…",
    quickChips: [
      "GST threshold check करो",
      "₹10,000/mo profit daily target",
      "कितने units बना सकता हूँ?",
      "Payback period कितने दिन?",
      "पहले 10 paid orders कैसे लाऊं?",
    ],
    traceTitle: "लाइव पाइपलाइन ट्रेस",
    whatsappHeader: "कैंपस बीटा ऑफर",
    limitedSpots: "केवल 25 स्पॉट्स",
    onboarding: {
      step1Title: "आप क्या बेचना चाहते हैं?",
      step1Sub: "अपना आइडिया हिन्दी, अंग्रेज़ी, तमिल या बंगाली में लिखें या बोलकर बताएं।",
      step1Placeholder: "उदा. हॉस्टल के छात्रों के लिए घर का बना प्रोटीन टिफिन",
      step2Title: "आपका शुरुआती बजट और समय",
      step2Sub: "हम आपके असली बजट के हिसाब से सबसे किफायती जुगाड़ और CapEx स्वैप बनाएंगे।",
      step3Title: "आपका लीन लॉन्च ब्लूप्रिंट",
      step3Sub: "शुरू करने से पहले मार्जिन, स्वैप्स और व्हाट्सएप मैसेज चेक करें।",
      next: "आगे बढ़ें",
      back: "पीछे",
      launch: "को-फाउंडर शुरू करें",
      generate: "ब्लूप्रिंट बनाएं",
    },
  },
  ta: {
    code: "ta",
    nativeName: "தமிழ்",
    speechLocale: "ta-IN",
    brandTag: "AI இணை-நிறுவனர்",
    nav: {
      cofounder: "இணை-நிறுவனர்",
      oracle: "x402 தரவு",
      beta: "பீட்டா & PMF",
      grants: "மானியங்கள்",
      sprint: "இன்றைய திட்டம்",
    },
    newIdeaBtn: "புதிய யோசனை",
    welcomeMessage: (idea, city, capital) =>
      `வணக்கம் நிறுவனர்! ${city}-ல் **${idea}** (₹${capital.toLocaleString("en-IN")} முதலீடு) திட்டத்தை ஆய்வு செய்தேன். "GST வரம்பு", "₹10,000 லாபம் தினசரி இலக்கு", அல்லது "முதலீடு திரும்பப் பெறும் நாட்கள்" என உடனே கேளுங்கள்!`,
    chatPlaceholder: "உங்கள் கேள்வியை எழுதுங்கள் அல்லது பேசுங்கள்…",
    sendLabel: "அனுப்பு",
    listenLabel: "பேசு",
    listeningLabel: "கேட்கிறேன்…",
    quickChips: [
      "GST threshold check",
      "₹10,000/mo லாபம் தினசரி இலக்கு",
      "எத்தனை units செய்ய முடியும்?",
      "Payback period எத்தனை நாட்கள்?",
      "முதல் 10 paid orders பெறுவது எப்படி?",
    ],
    traceTitle: "நேரடி பைப்லைன் டிரேஸ்",
    whatsappHeader: "வளாக பீட்டா சலுகை",
    limitedSpots: "25 இடங்கள் மட்டும்",
    onboarding: {
      step1Title: "எதை விற்க விரும்புகிறீர்கள்?",
      step1Sub: "உங்கள் வணிக யோசனையை தமிழ், ஆங்கிலம், இந்தி அல்லது வங்காளத்தில் எழுதலாம்/பேசலாம்.",
      step1Placeholder: "எ.கா. கல்லூரி மாணவர்களுக்கான வீட்டு முறை ஆரோக்கிய டிபன்",
      step2Title: "உங்கள் தொடக்க மூலதனம் & நேரம்",
      step2Sub: "உங்கள் பட்ஜெட்டிற்குள் பொருந்தும் குறைந்த செலவு மாற்றுகளை உருவாக்குவோம்.",
      step3Title: "உங்கள் தொடக்கத் திட்டம்",
      step3Sub: "தொடங்கும் முன் லாபம் மற்றும் வாட்ஸ்அப் செய்தியை சரிபார்க்கவும்.",
      next: "தொடரவும்",
      back: "பின்",
      launch: "தொடங்கு",
      generate: "திட்டம் உருவாக்கு",
    },
  },
  bn: {
    code: "bn",
    nativeName: "বাংলা",
    speechLocale: "bn-IN",
    brandTag: "AI কো-ফাউন্ডার",
    nav: {
      cofounder: "কো-ফাউন্ডার",
      oracle: "x402 ওরাকেল",
      beta: "বিটা ও PMF",
      grants: "অনুদান",
      sprint: "আজকের স্প্রিন্ট",
    },
    newIdeaBtn: "নতুন আইডিয়া",
    welcomeMessage: (idea, city, capital) =>
      `নমস্কার ফাউন্ডার! ${city}-এ **${idea}** (₹${capital.toLocaleString("en-IN")} পুঁজি) এর প্ল্যান দেখেছি। সরাসরি জিজ্ঞাসা করুন — "GST সীমা কত?", "₹10,000 লাভের জন্য দৈনিক টার্গেট", বা "পে-ব্যাক পিরিয়ড কত দিন?"`,
    chatPlaceholder: "যেকোনো প্রশ্ন লিখুন বা বলুন…",
    sendLabel: "পাঠান",
    listenLabel: "বলুন",
    listeningLabel: "শুনছি…",
    quickChips: [
      "GST threshold check",
      "₹10,000/mo লাভ দৈনিক টার্গেট",
      "কতগুলো units বানাতে পারব?",
      "Payback period কত দিন?",
      "প্রথম 10 paid orders কীভাবে পাব?",
    ],
    traceTitle: "লাইভ পাইপলাইন ট্রেস",
    whatsappHeader: "ক্যাম্পাস বিটা অফার",
    limitedSpots: "মাত্র ২৫টি স্পট",
    onboarding: {
      step1Title: "আপনি কী বিক্রি করতে চান?",
      step1Sub: "আপনার আইডিয়া বাংলা, ইংরেজি, হিন্দি বা তামিলে লিখুন অথবা বলুন।",
      step1Placeholder: "যেমন: হোস্টেল ছাত্রদের জন্য বাড়ির তৈরি প্রোটিন টিফিন",
      step2Title: "আপনার পুঁজি ও দৈনিক সময়",
      step2Sub: "আপনার বাজেটের মধ্যে সাশ্রয়ী CapEx বিকল্প আমরা তৈরি করব।",
      step3Title: "আপনার লিন লঞ্চ ব্লুপ্রিন্ট",
      step3Sub: "শুরুর আগে মার্জিন এবং হোয়াটসঅ্যাপ মেসেজ দেখে নিন।",
      next: "পরবর্তী",
      back: "পিছনে",
      launch: "শুরু করুন",
      generate: "ব্লুপ্রিন্ট তৈরি করুন",
    },
  },
};

export function detectLanguage(text: string, fallback: LangCode = "en"): LangCode {
  if (!text || !text.trim()) return fallback;
  // Unicode script detection
  if (/[\u0900-\u097F]/.test(text)) return "hi"; // Devanagari
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta"; // Tamil
  if (/[\u0980-\u09FF]/.test(text)) return "bn"; // Bengali

  // Hinglish keyword detection (Latin script Hindi words)
  const lower = text.toLowerCase();
  const hinglishHits = [
    "kya",
    "kaise",
    "kitne",
    "kitna",
    "mera",
    "meri",
    "hai",
    "karo",
    "batao",
    "rupaye",
    "munafa",
    "paisa",
    "dost",
    "banao",
    "chalega",
    "din",
    "sakta",
  ].filter((w) => new RegExp(`\\b${w}\\b`).test(lower)).length;

  if (hinglishHits >= 1) return "hi";
  return fallback;
}
