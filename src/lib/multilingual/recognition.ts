export type DetectedLanguage =
  "en-IN" | "hi-IN" | "mr-IN" | "hinglish" | "minglish";

export type ScriptType = "latin" | "devanagari" | "mixed";

export type RecognitionIntent =
  | "query_schedule"
  | "create_task"
  | "update_task"
  | "complete_task"
  | "delete_task"
  | "general";

export interface ExtractedNumber {
  raw: string;
  value: number;
  kind: "cardinal" | "ordinal" | "time" | "currency" | "quantity" | "range";
}

export interface ExtractedTime {
  raw: string;
  hour24: number;
  minute: number;
  meridiem?: "am" | "pm";
}

export interface ExtractedEntity {
  raw: string;
  canonical: string;
  type: "proper_noun" | "time" | "date" | "number" | "currency";
}

export interface RecognitionResult {
  originalInput: string;
  primaryLanguage: DetectedLanguage;
  secondaryLanguages: DetectedLanguage[];
  script: ScriptType;
  confidence: "high" | "medium" | "low";
  properNouns: string[];
  numbers: ExtractedNumber[];
  dates: string[];
  times: ExtractedTime[];
  intent: RecognitionIntent;
  entities: ExtractedEntity[];
}

const KNOWN_PROPER_NOUN_ALIASES: Record<string, string> = {
  valo: "Valorant",
  valorant: "Valorant",
  youtube: "YouTube",
  google: "Google",
  iphone: "iPhone",
  nudge: "Nudge",
  whatsapp: "WhatsApp",
  gmail: "Gmail",
  github: "GitHub",
  spotify: "Spotify",
  netflix: "Netflix",
  zoom: "Zoom",
  teams: "Teams",
  slack: "Slack",
  notion: "Notion",
  figma: "Figma",
};

const MARATHI_DEVANAGARI_MARKERS = [
  "माझं",
  "माझी",
  "माझा",
  "माझे",
  "तुमचं",
  "तुमची",
  "आहे",
  "आहेत",
  "नाही",
  "खेळायची",
  "खेळायचा",
  "खेळायचे",
  "खेळायचं",
  "करायची",
  "करायचा",
  "करायचे",
  "करायचं",
  "आणायची",
  "आणायचा",
  "आणायचे",
  "आणायचं",
  "जायची",
  "जायचा",
  "जायचे",
  "जायचं",
  "वाजता",
  "वेळापत्रक",
  "कामं",
  "सुरुवात",
  "करूया",
  "काय",
  "कसं",
  "उद्या",
  "आजचं",
  "रात्री",
  "सकाळी",
  "संध्याकाळी",
  "नजमध्ये",
  "पाहिजे",
  "नको",
];

const HINDI_DEVANAGARI_MARKERS = [
  "मेरा",
  "मेरी",
  "मेरे",
  "आपका",
  "आपकी",
  "है",
  "हैं",
  "नहीं",
  "करना",
  "लाना",
  "क्या",
  "कब",
  "कहाँ",
  "कैसे",
  "सुबह",
  "शाम",
  "बजे",
  "सभी",
  "चलिए",
  "पूरा",
  "करते",
  "हूँ",
  "चाहिए",
  "स्वागत",
  "व्यवस्थित",
];

const MARATHI_ROMAN_STRONG = new Set([
  "aahe",
  "ahe",
  "aahet",
  "ahet",
  "majha",
  "majhi",
  "majhe",
  "maza",
  "mazi",
  "maze",
  "tumcha",
  "tumchi",
  "vajta",
  "vajata",
  "khelaychi",
  "khelaycha",
  "khelayche",
  "karaycha",
  "karaychi",
  "karayche",
  "jaycha",
  "jaychi",
  "ghyaycha",
  "ghyaychi",
  "aanayche",
  "aanaycha",
  "aanaychi",
  "daha",
  "akra",
  "udya",
  "ratri",
  "sakali",
  "sandhyakali",
  "velapatrak",
  "aajcha",
  "aajchi",
  "aajche",
  "nako",
  "pahije",
  "mala",
  "tula",
  "kuthay",
  "kadhi",
  "kay",
  "kasa",
  "kashi",
  "kaam",
]);

const HINDI_ROMAN_STRONG = new Set([
  "hai",
  "hain",
  "hoon",
  "hu",
  "mera",
  "meri",
  "mere",
  "tumhara",
  "aapka",
  "kya",
  "kaise",
  "kaisa",
  "baje",
  "gyarah",
  "lana",
  "lena",
  "dena",
  "karna",
  "karni",
  "karne",
  "jana",
  "khelna",
  "subah",
  "shaam",
  "raat",
  "sabhi",
  "chaliye",
  "karo",
  "karunga",
  "karungi",
  "chahiye",
  "mujhe",
  "tujhe",
  "kahan",
  "kab",
]);

const SHARED_INDIC_ROMAN = new Set([
  "aaj",
  "kal",
  "nahi",
  "aur",
  "par",
  "se",
  "ko",
]);

const ENGLISH_MARKERS = new Set([
  "you",
  "have",
  "has",
  "had",
  "can",
  "will",
  "what",
  "is",
  "are",
  "my",
  "your",
  "today",
  "todays",
  "tomorrow",
  "tonight",
  "schedule",
  "task",
  "tasks",
  "pending",
  "create",
  "add",
  "delete",
  "remove",
  "complete",
  "mark",
  "done",
  "buy",
  "call",
  "meeting",
  "at",
  "for",
  "the",
  "with",
  "please",
  "show",
  "list",
  "update",
  "change",
  "milk",
  "groceries",
  "important",
  "waiting",
  "progress",
  "welcome",
  "good",
  "morning",
  "hello",
  "hey",
  "priority",
  "priorities",
]);

export function detectScript(text: string): ScriptType {
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasLatin = /[A-Za-z]/.test(text);
  if (hasDevanagari && hasLatin) return "mixed";
  if (hasDevanagari) return "devanagari";
  return "latin";
}

function tokenizeLatin(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function extractProperNouns(text: string): {
  properNouns: string[];
  entities: ExtractedEntity[];
} {
  const found = new Map<string, ExtractedEntity>();

  // 1. Known product / game / app aliases (case-insensitive)
  const rawTokens = text.split(/[\s,.;:!?()[\]{}"']+/).filter(Boolean);
  for (const raw of rawTokens) {
    const lower = raw.toLowerCase();
    const canonical = KNOWN_PROPER_NOUN_ALIASES[lower];
    if (canonical && !found.has(canonical)) {
      found.set(canonical, {
        raw,
        canonical,
        type: "proper_noun",
      });
    }
  }

  // 2. Mid-sentence capitalized words (Latin) that are not common English sentence starters
  const words = text.split(/\s+/).filter(Boolean);
  words.forEach((word, index) => {
    const cleaned = word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "");
    if (!cleaned || index === 0) return;
    if (/^[A-Z][a-zA-Z0-9]{1,}$/.test(cleaned)) {
      const lower = cleaned.toLowerCase();
      if (
        !ENGLISH_MARKERS.has(lower) &&
        lower !== "am" &&
        lower !== "pm" &&
        !found.has(cleaned)
      ) {
        found.set(cleaned, {
          raw: cleaned,
          canonical: cleaned,
          type: "proper_noun",
        });
      }
    }
  });

  const entities = Array.from(found.values());
  return {
    properNouns: entities.map((e) => e.canonical),
    entities,
  };
}

export function extractTimesAndNumbers(text: string): {
  times: ExtractedTime[];
  numbers: ExtractedNumber[];
  dates: string[];
} {
  const times: ExtractedTime[] = [];
  const numbers: ExtractedNumber[] = [];
  const dates: string[] = [];

  // Clock times: 10pm, 10 PM, 11:30 AM, 5 pm, 10 vajta, 11 baje
  const timeRegex = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|vajta|vajata|baje)\b/gi;
  const matchedTimeSpans: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = timeRegex.exec(text)) !== null) {
    const raw = match[0];
    const hourRaw = Number.parseInt(match[1] ?? "0", 10);
    const minuteRaw = Number.parseInt(match[2] ?? "0", 10);
    const suffix = (match[3] ?? "").toLowerCase();
    if (hourRaw < 0 || hourRaw > 23 || minuteRaw < 0 || minuteRaw > 59) {
      continue;
    }
    let hour24 = hourRaw;
    let meridiem: "am" | "pm" | undefined;
    if (suffix === "pm") {
      meridiem = "pm";
      if (hourRaw < 12) hour24 = hourRaw + 12;
    } else if (suffix === "am") {
      meridiem = "am";
      if (hourRaw === 12) hour24 = 0;
    }
    times.push({ raw, hour24, minute: minuteRaw, meridiem });
    matchedTimeSpans.push(match[1] ?? "");
  }

  // Currency: 1,500 rupees, ₹500, Rs. 500
  const currencyRegex =
    /(?:₹|rs\.?\s*)(\d[\d,]*)|\b(\d[\d,]*)\s*(?:rupees|rs|inr)\b/gi;
  while ((match = currencyRegex.exec(text)) !== null) {
    const numStr = (match[1] ?? match[2] ?? "").replace(/,/g, "");
    const value = Number.parseFloat(numStr);
    if (Number.isFinite(value)) {
      numbers.push({ raw: match[0], value, kind: "currency" });
    }
  }

  // Ordinals: 1st, 2nd, 3rd, 4th
  const ordinalRegex = /\b(\d+)(?:st|nd|rd|th)\b/gi;
  while ((match = ordinalRegex.exec(text)) !== null) {
    const value = Number.parseInt(match[1] ?? "0", 10);
    if (Number.isFinite(value)) {
      numbers.push({ raw: match[0], value, kind: "ordinal" });
    }
  }

  // Remaining standalone numbers
  const standaloneNumRegex = /\b\d[\d,]*(?:\.\d+)?\b/g;
  while ((match = standaloneNumRegex.exec(text)) !== null) {
    const raw = match[0];
    const alreadyTime = times.some((t) => t.raw.includes(raw));
    const alreadyOther = numbers.some((n) => n.raw.includes(raw));
    if (alreadyTime || alreadyOther) continue;
    const value = Number.parseFloat(raw.replace(/,/g, ""));
    if (Number.isFinite(value)) {
      numbers.push({ raw, value, kind: "cardinal" });
    }
  }

  // Relative & explicit dates
  const datePatterns = [
    /\b(today|tomorrow|tonight|yesterday|aaj|kal|udya|parwa)\b/gi,
    /(आज|उद्या|कल|रात्री|सकाळी|सुबह)/g,
    /\b\d{4}-\d{2}-\d{2}\b/g,
  ];
  for (const pattern of datePatterns) {
    while ((match = pattern.exec(text)) !== null) {
      if (!dates.includes(match[0])) {
        dates.push(match[0]);
      }
    }
  }

  return { times, numbers, dates };
}

function detectIntent(text: string): RecognitionIntent {
  const lower = text.toLowerCase();
  if (/\b(delete|remove|cancel|hatav|hatao|kadha)\b|हटा|डिलीट/.test(lower)) {
    return "delete_task";
  }
  if (
    /\b(complete|finish|done|mark|purn|pura|zala|zhala)\b|पूर्ण|झालं|झाला/.test(
      lower,
    )
  ) {
    return "complete_task";
  }
  if (/\b(update|edit|change|reschedule|badal|badlo)\b|बदल/.test(lower)) {
    return "update_task";
  }
  if (
    /\b(schedule|agenda|velapatrak|pending|what|kay|kya|list|show|tasks)\b|काय|क्या|वेळापत्रक|शेड्यूल|\?/.test(
      lower,
    )
  ) {
    return "query_schedule";
  }
  if (
    /\b(add|create|remind|buy|play|lana|khelaychi|khelaycha|karaycha|karaychi)\b|खेळायची|लाना|बनाओ/.test(
      lower,
    )
  ) {
    return "create_task";
  }
  return "general";
}

export function recognizeMultilingualInput(input: string): RecognitionResult {
  const trimmed = input.trim();
  const script = detectScript(trimmed);
  const { properNouns, entities: properNounEntities } =
    extractProperNouns(trimmed);
  const { times, numbers, dates } = extractTimesAndNumbers(trimmed);
  const intent = detectIntent(trimmed);

  let marathiScore = 0;
  let hindiScore = 0;
  let englishScore = 0;

  // Devanagari scoring
  if (script === "devanagari" || script === "mixed") {
    if (/[\u0933\u0972\u0911]/.test(trimmed)) {
      marathiScore += 4;
    }
    for (const marker of MARATHI_DEVANAGARI_MARKERS) {
      if (trimmed.includes(marker)) marathiScore += 3;
    }
    for (const marker of HINDI_DEVANAGARI_MARKERS) {
      if (trimmed.includes(marker)) hindiScore += 3;
    }
  }

  // Latin scoring
  const latinTokens = tokenizeLatin(trimmed);
  for (const token of latinTokens) {
    if (MARATHI_ROMAN_STRONG.has(token)) {
      marathiScore += 3;
    } else if (HINDI_ROMAN_STRONG.has(token)) {
      hindiScore += 3;
    } else if (ENGLISH_MARKERS.has(token)) {
      englishScore += 1.5;
    } else if (/^[a-z]{3,}(aych[aei]|ayla)$/.test(token)) {
      // Marathi verb inflections like khelaychi, karaycha, bolayla
      marathiScore += 3;
    } else if (SHARED_INDIC_ROMAN.has(token)) {
      marathiScore += 0.5;
      hindiScore += 0.5;
    } else if (KNOWN_PROPER_NOUN_ALIASES[token]) {
      englishScore += 0.5;
    }
  }

  let primaryLanguage: DetectedLanguage = "en-IN";
  const secondaryLanguages: DetectedLanguage[] = [];
  let confidence: "high" | "medium" | "low" = "medium";

  if (marathiScore > hindiScore && marathiScore >= 2) {
    const hasEnglishMix =
      englishScore >= 1 ||
      properNouns.length > 0 ||
      (script === "mixed" && /[A-Za-z]{2,}/.test(trimmed));
    if (hasEnglishMix && script !== "devanagari") {
      primaryLanguage = "minglish";
      secondaryLanguages.push("en-IN", "mr-IN");
    } else if (hasEnglishMix && script === "mixed") {
      primaryLanguage = "minglish";
      secondaryLanguages.push("en-IN", "mr-IN");
    } else {
      primaryLanguage = "mr-IN";
    }
    confidence = marathiScore >= 5 ? "high" : "medium";
  } else if (hindiScore > marathiScore && hindiScore >= 2) {
    const hasEnglishMix =
      englishScore >= 1 ||
      properNouns.length > 0 ||
      (script === "mixed" && /[A-Za-z]{2,}/.test(trimmed));
    if (hasEnglishMix) {
      primaryLanguage = "hinglish";
      secondaryLanguages.push("en-IN", "hi-IN");
    } else {
      primaryLanguage = "hi-IN";
    }
    confidence = hindiScore >= 5 ? "high" : "medium";
  } else if (script === "devanagari") {
    primaryLanguage =
      marathiScore >= hindiScore && marathiScore > 0 ? "mr-IN" : "hi-IN";
    confidence = "medium";
  } else {
    primaryLanguage = "en-IN";
    confidence = englishScore >= 2 ? "high" : "low";
  }

  const entities: ExtractedEntity[] = [
    ...properNounEntities,
    ...times.map((t) => ({
      raw: t.raw,
      canonical: `${String(t.hour24).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}`,
      type: "time" as const,
    })),
    ...dates.map((d) => ({
      raw: d,
      canonical: d,
      type: "date" as const,
    })),
  ];

  return {
    originalInput: trimmed,
    primaryLanguage,
    secondaryLanguages,
    script,
    confidence,
    properNouns,
    numbers,
    dates,
    times,
    intent,
    entities,
  };
}
