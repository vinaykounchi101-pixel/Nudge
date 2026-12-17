import {
  recognizeMultilingualInput,
  type DetectedLanguage,
} from "./recognition";

const EN_ONES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];

const EN_TENS = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
];

const HI_DEVANAGARI_NUMS: Record<number, string> = {
  0: "शून्य",
  1: "एक",
  2: "दो",
  3: "तीन",
  4: "चार",
  5: "पाँच",
  6: "छह",
  7: "सात",
  8: "आठ",
  9: "नौ",
  10: "दस",
  11: "ग्यारह",
  12: "बारह",
  13: "तेरह",
  14: "चौदह",
  15: "पंद्रह",
  20: "बीस",
  25: "पच्चीस",
  30: "तीस",
  45: "पैंतालीस",
  50: "पचास",
  100: "सौ",
  1500: "पंद्रह सौ",
};

const HI_ROMAN_NUMS: Record<number, string> = {
  0: "shunya",
  1: "ek",
  2: "do",
  3: "teen",
  4: "char",
  5: "paanch",
  6: "chhah",
  7: "saat",
  8: "aath",
  9: "nau",
  10: "das",
  11: "gyarah",
  12: "barah",
  13: "terah",
  14: "chaudah",
  15: "pandrah",
  20: "bees",
  25: "pachchees",
  30: "tees",
  45: "paintalis",
  50: "pachaas",
  100: "sau",
  1500: "pandrah sau",
};

const MR_DEVANAGARI_NUMS: Record<number, string> = {
  0: "शून्य",
  1: "एक",
  2: "दोन",
  3: "तीन",
  4: "चार",
  5: "पाच",
  6: "सहा",
  7: "सात",
  8: "आठ",
  9: "नऊ",
  10: "दहा",
  11: "अकरा",
  12: "बारा",
  13: "तेरा",
  14: "चौदा",
  15: "पंधरा",
  20: "वीस",
  25: "पंचवीस",
  30: "तीस",
  45: "पंचेचाळीस",
  50: "पन्नास",
  100: "शंभर",
  1500: "पंधराशे",
};

const MR_ROMAN_NUMS: Record<number, string> = {
  0: "shunya",
  1: "ek",
  2: "don",
  3: "teen",
  4: "char",
  5: "paach",
  6: "saha",
  7: "saat",
  8: "aath",
  9: "nau",
  10: "daha",
  11: "akara",
  12: "bara",
  13: "tera",
  14: "chauda",
  15: "pandhara",
  20: "vees",
  25: "panchvees",
  30: "tees",
  45: "panchechalis",
  50: "pannas",
  100: "shambhar",
  1500: "pandharashe",
};

export function numberToEnglishWords(n: number): string {
  if (!Number.isFinite(n) || n < 0) return String(n);
  const int = Math.floor(n);
  if (int < 20) return EN_ONES[int] ?? String(int);
  if (int < 100) {
    const tens = Math.floor(int / 10);
    const rem = int % 10;
    return rem === 0
      ? (EN_TENS[tens] ?? String(int))
      : `${EN_TENS[tens]}-${EN_ONES[rem]}`;
  }
  if (int < 1000) {
    const hundreds = Math.floor(int / 100);
    const rem = int % 100;
    return rem === 0
      ? `${EN_ONES[hundreds]} hundred`
      : `${EN_ONES[hundreds]} hundred ${numberToEnglishWords(rem)}`;
  }
  if (int < 100000) {
    const thousands = Math.floor(int / 1000);
    const rem = int % 1000;
    return rem === 0
      ? `${numberToEnglishWords(thousands)} thousand`
      : `${numberToEnglishWords(thousands)} thousand ${numberToEnglishWords(rem)}`;
  }
  return String(int);
}

export function localizeNumber(n: number, lang: DetectedLanguage): string {
  if (lang === "en-IN") return numberToEnglishWords(n);
  if (lang === "hi-IN") return HI_DEVANAGARI_NUMS[n] ?? String(n);
  if (lang === "hinglish") return HI_ROMAN_NUMS[n] ?? String(n);
  if (lang === "mr-IN") return MR_DEVANAGARI_NUMS[n] ?? String(n);
  if (lang === "minglish") return MR_ROMAN_NUMS[n] ?? String(n);
  return String(n);
}

export function localizeClockTime(
  hourRaw: number,
  minuteRaw: number,
  meridiem: "am" | "pm" | undefined,
  lang: DetectedLanguage,
): string {
  const hour12 = hourRaw === 0 ? 12 : hourRaw > 12 ? hourRaw - 12 : hourRaw;

  if (lang === "en-IN") {
    const hourWord = numberToEnglishWords(hour12);
    const minWord =
      minuteRaw === 0
        ? ""
        : minuteRaw < 10
          ? ` oh ${numberToEnglishWords(minuteRaw)}`
          : ` ${numberToEnglishWords(minuteRaw)}`;
    const mer = meridiem ? ` ${meridiem.toUpperCase()}` : "";
    return `${hourWord}${minWord}${mer}`.trim();
  }

  if (lang === "mr-IN") {
    const h = localizeNumber(hour12, "mr-IN");
    if (minuteRaw === 30) return `साडे ${h} वाजता`;
    if (minuteRaw === 0) return `${h} वाजता`;
    return `${h} वाजून ${localizeNumber(minuteRaw, "mr-IN")} मिनिटांनी`;
  }

  if (lang === "minglish") {
    const h = localizeNumber(hour12, "minglish");
    if (minuteRaw === 30) return `sade ${h} vajta`;
    if (minuteRaw === 0) return `${h} vajta`;
    return `${h} vajun ${localizeNumber(minuteRaw, "minglish")} minute`;
  }

  if (lang === "hi-IN") {
    const h = localizeNumber(hour12, "hi-IN");
    if (minuteRaw === 30) return `साढ़े ${h} बजे`;
    if (minuteRaw === 0) return `${h} बजे`;
    return `${h} बजकर ${localizeNumber(minuteRaw, "hi-IN")} मिनट`;
  }

  // hinglish
  const h = localizeNumber(hour12, "hinglish");
  if (minuteRaw === 30) return `sadhe ${h} baje`;
  if (minuteRaw === 0) return `${h} baje`;
  return `${h} bajkar ${localizeNumber(minuteRaw, "hinglish")} minute`;
}

export function stripUnnecessaryMetadataForSpeech(text: string): string {
  return (
    text
      // Remove markdown code blocks / raw JSON blocks
      .replace(/```[\s\S]*?```/g, "")
      // Remove UUIDs and explicit ID tags like (ID: 1234...) or [id: ...]
      .replace(/\(?\b(?:task\s*)?id\s*:\s*[a-z0-9-]+\)?/gi, "")
      .replace(
        /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
        "",
      )
      // Remove technical status/priority labels in brackets or pipes
      .replace(/\[(pending|completed|low|medium|high)\]/gi, "")
      .replace(/\b(?:status|priority)\s*:\s*(?:pending|completed|low|medium|high)\b/gi, "")
      // Remove markdown formatting
      .replace(/[*_`#>]/g, "")
      .replace(/^\s*[-•]\s+/gm, "")
      // Collapse duplicate whitespace & newlines into natural sentence flow
      .replace(/\n{2,}/g, ". ")
      .replace(/\n/g, ". ")
      .replace(/\s{2,}/g, " ")
      .replace(/\.{2,}/g, ".")
      .trim()
  );
}

function preserveProperNounsForSpeech(text: string): string {
  // Expand common shorthand proper nouns cleanly for speech without translating
  return text.replace(/\bvalo\b/gi, "Valorant");
}

export function formatTextForSpeech(
  writtenText: string,
  targetLanguage?: DetectedLanguage | "auto",
): {
  spokenText: string;
  resolvedLanguage: DetectedLanguage;
} {
  const cleaned = preserveProperNounsForSpeech(
    stripUnnecessaryMetadataForSpeech(writtenText),
  );

  const detected = recognizeMultilingualInput(cleaned).primaryLanguage;
  const resolvedLanguage: DetectedLanguage =
    targetLanguage && targetLanguage !== "auto" ? targetLanguage : detected;

  let spoken = cleaned;

  // Localize currency: ₹1,500 or 1,500 rupees
  spoken = spoken.replace(
    /(?:₹|rs\.?\s*)(\d[\d,]*)|\b(\d[\d,]*)\s*(?:rupees|rs|inr)\b/gi,
    (_m, g1, g2) => {
      const val = Number.parseInt((g1 ?? g2 ?? "0").replace(/,/g, ""), 10);
      const numWord = localizeNumber(val, resolvedLanguage);
      if (resolvedLanguage === "hi-IN") return `${numWord} रुपये`;
      if (resolvedLanguage === "mr-IN") return `${numWord} रुपये`;
      if (resolvedLanguage === "hinglish" || resolvedLanguage === "minglish") {
        return `${numWord} rupaye`;
      }
      return `${numWord} rupees`;
    },
  );

  // Localize clock times: 10pm, 11:30 AM, 10 vajta, 11 baje
  spoken = spoken.replace(
    /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|vajta|vajata|baje)\b/gi,
    (_m, hStr, mStr, suffix) => {
      const h = Number.parseInt(hStr, 10);
      const min = mStr ? Number.parseInt(mStr, 10) : 0;
      const suf = String(suffix).toLowerCase();
      const mer = suf === "am" || suf === "pm" ? suf : undefined;
      return localizeClockTime(h, min, mer, resolvedLanguage);
    },
  );

  // Protect ISO dates (YYYY-MM-DD) from standalone number replacement
  const isoDates: string[] = [];
  spoken = spoken.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (m) => {
    const token = `__ISODATE_${isoDates.length}__`;
    isoDates.push(m);
    return token;
  });

  // Localize standalone numbers (e.g., "25 tasks")
  spoken = spoken.replace(/\b(\d{1,4})\b/g, (_m, numStr) => {
    const val = Number.parseInt(numStr, 10);
    return localizeNumber(val, resolvedLanguage);
  });

  // Restore ISO dates
  isoDates.forEach((dateStr, idx) => {
    spoken = spoken.replace(`__ISODATE_${idx}__`, dateStr);
  });

  // Deduplicate repeated adjacent phrases like "Tonight at 10 PM: Tonight at 10 PM"
  spoken = spoken.replace(/\b(\d{1,2}:\d{2}|\w+ vajta)\s*[:-]\s*\1\b/gi, "$1");

  return {
    spokenText: spoken.replace(/\s{2,}/g, " ").trim(),
    resolvedLanguage,
  };
}
