import type { FactoryListing, VideoPost, WorkerProfile } from "../data/tavisData";
import type { UserRole, VipStorefront } from "../types/user";

export type MarketBudgetTier =
  | "budget_worker"
  | "small_shopkeeper"
  | "large_enterprise";

export interface DetectedGeoLocale {
  country: string;
  continent: string;
  language: string;
  regionKeywords: string[];
}

const TIMEZONE_HINTS: Array<{
  match: string;
  country: string;
  continent: string;
  language: string;
  keywords: string[];
}> = [
  {
    match: "baghdad",
    country: "Iraq",
    continent: "Asia",
    language: "Arabic",
    keywords: ["iraq", "baghdad", "basra", "erbil", "arabic"],
  },
  {
    match: "karachi",
    country: "Pakistan",
    continent: "Asia",
    language: "Urdu",
    keywords: ["pakistan", "karachi", "lahore", "faisalabad", "sialkot", "urdu"],
  },
  {
    match: "dubai",
    country: "UAE",
    continent: "Asia",
    language: "Arabic",
    keywords: ["uae", "dubai", "abu dhabi", "arabic"],
  },
  {
    match: "riyadh",
    country: "Saudi Arabia",
    continent: "Asia",
    language: "Arabic",
    keywords: ["saudi", "riyadh", "jeddah", "arabic"],
  },
  {
    match: "cairo",
    country: "Egypt",
    continent: "Africa",
    language: "Arabic",
    keywords: ["egypt", "cairo", "arabic"],
  },
  {
    match: "istanbul",
    country: "Turkey",
    continent: "Europe",
    language: "Turkish",
    keywords: ["turkey", "istanbul", "turkish"],
  },
  {
    match: "tokyo",
    country: "Japan",
    continent: "Asia",
    language: "Japanese",
    keywords: ["japan", "tokyo", "shibuya", "japanese"],
  },
  {
    match: "shanghai",
    country: "China",
    continent: "Asia",
    language: "Chinese (Simplified)",
    keywords: ["china", "shenzhen", "shanghai", "chinese"],
  },
  {
    match: "bangkok",
    country: "Thailand",
    continent: "Asia",
    language: "Thai",
    keywords: ["thailand", "bangkok", "thai"],
  },
  {
    match: "lagos",
    country: "Nigeria",
    continent: "Africa",
    language: "English",
    keywords: ["nigeria", "lagos", "africa"],
  },
  {
    match: "casablanca",
    country: "Morocco",
    continent: "Africa",
    language: "Arabic",
    keywords: ["morocco", "marrakech", "casablanca", "arabic"],
  },
  {
    match: "zurich",
    country: "Switzerland",
    continent: "Europe",
    language: "German",
    keywords: ["switzerland", "zermatt", "zurich", "europe"],
  },
  {
    match: "rome",
    country: "Italy",
    continent: "Europe",
    language: "Italian",
    keywords: ["italy", "milan", "rome", "europe"],
  },
  {
    match: "moscow",
    country: "Russia",
    continent: "Europe",
    language: "Russian",
    keywords: ["russia", "moscow", "russian"],
  },
  {
    match: "america/",
    country: "United States",
    continent: "North America",
    language: "English",
    keywords: ["usa", "new york", "america", "us", "english"],
  },
  {
    match: "london",
    country: "United Kingdom",
    continent: "Europe",
    language: "English",
    keywords: ["uk", "london", "english"],
  },
];

const LANG_PREFIX_MAP: Record<string, string> = {
  ar: "Arabic",
  ur: "Urdu",
  en: "English",
  zh: "Chinese (Simplified)",
  ru: "Russian",
  tr: "Turkish",
  ja: "Japanese",
  th: "Thai",
  pt: "Portuguese",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  hi: "Hindi",
};

export function detectUserGeoLocale(): DetectedGeoLocale {
  if (typeof window === "undefined") {
    return {
      country: "Global",
      continent: "Asia",
      language: "English",
      regionKeywords: ["english", "global"],
    };
  }

  let tz = "";
  try {
    tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "").toLowerCase();
  } catch {
    tz = "";
  }

  const navLang = (
    navigator.languages?.[0] ||
    navigator.language ||
    "en-US"
  ).toLowerCase();
  const langParts = navLang.split("-");
  const baseLang = langParts[0] || "en";
  const regionCode = (langParts[1] || "").toLowerCase();

  for (const hint of TIMEZONE_HINTS) {
    if (tz.includes(hint.match)) {
      return {
        country: hint.country,
        continent: hint.continent,
        language: LANG_PREFIX_MAP[baseLang] || hint.language,
        regionKeywords: hint.keywords,
      };
    }
  }

  if (regionCode === "iq") {
    return {
      country: "Iraq",
      continent: "Asia",
      language: "Arabic",
      regionKeywords: ["iraq", "baghdad", "arabic"],
    };
  }
  if (regionCode === "pk") {
    return {
      country: "Pakistan",
      continent: "Asia",
      language: "Urdu",
      regionKeywords: ["pakistan", "karachi", "faisalabad", "lahore", "sialkot", "urdu"],
    };
  }
  if (regionCode === "us") {
    return {
      country: "United States",
      continent: "North America",
      language: "English",
      regionKeywords: ["usa", "new york", "america", "english"],
    };
  }
  if (regionCode === "ae" || regionCode === "sa") {
    return {
      country: regionCode === "ae" ? "UAE" : "Saudi Arabia",
      continent: "Asia",
      language: "Arabic",
      regionKeywords: ["dubai", "uae", "saudi", "arabic"],
    };
  }
  if (regionCode === "cn") {
    return {
      country: "China",
      continent: "Asia",
      language: "Chinese (Simplified)",
      regionKeywords: ["china", "shenzhen", "chinese"],
    };
  }
  if (regionCode === "ru") {
    return {
      country: "Russia",
      continent: "Europe",
      language: "Russian",
      regionKeywords: ["russia", "russian"],
    };
  }

  const mappedLanguage = LANG_PREFIX_MAP[baseLang] || "English";
  return {
    country: "Global",
    continent: "All 7 Continents",
    language: mappedLanguage,
    regionKeywords: [mappedLanguage.toLowerCase()],
  };
}

export function inferBudgetTier(role?: UserRole, isVipPartner?: boolean): MarketBudgetTier {
  if (role === "factory" || isVipPartner) {
    return "large_enterprise";
  }
  if (role === "daily_worker" || role === "reseller") {
    return "budget_worker";
  }
  return "small_shopkeeper";
}

function scoreGeoAndLang(
  textBlob: string,
  itemContinent: string,
  itemLanguage: string | undefined,
  geo: DetectedGeoLocale,
  preferredLanguage: string
): number {
  const lower = textBlob.toLowerCase();
  let score = 0;

  // 1. Direct language match (active language or detected local language)
  if (itemLanguage) {
    const langLower = itemLanguage.toLowerCase();
    if (langLower === preferredLanguage.toLowerCase()) score += 40;
    else if (langLower === geo.language.toLowerCase()) score += 30;
  }

  // 2. Country / City keyword match (e.g. Iraq/Baghdad, Pakistan/Karachi/Faisalabad, USA/New York)
  for (const kw of geo.regionKeywords) {
    if (lower.includes(kw)) {
      score += 45;
      break;
    }
  }

  // 3. Continent match
  if (
    geo.continent !== "All 7 Continents" &&
    itemContinent.toLowerCase() === geo.continent.toLowerCase()
  ) {
    score += 12;
  }

  return score;
}

export function getUserCategoryWeights(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem("tavis_user_category_weights_v1");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function recordUserCategoryInteraction(category: string, weight = 1) {
  if (typeof window === "undefined" || !category) return;
  try {
    const weights = getUserCategoryWeights();
    weights[category] = (weights[category] || 0) + weight;
    window.localStorage.setItem("tavis_user_category_weights_v1", JSON.stringify(weights));
  } catch {}
}

export function rankVideoPostsForUser(
  posts: VideoPost[],
  opts: {
    geo: DetectedGeoLocale;
    preferredLanguage: string;
    tier: MarketBudgetTier;
  }
): VideoPost[] {
  const categoryWeights = getUserCategoryWeights();
  return [...posts].sort((a, b) => {
    // Keep newly user-uploaded/created posts strictly at the very top
    const aUser = a.id.startsWith("vid_upload_") || a.id.startsWith("user_vid_") ? 1 : 0;
    const bUser = b.id.startsWith("vid_upload_") || b.id.startsWith("user_vid_") ? 1 : 0;
    if (aUser !== bUser) return bUser - aUser;

    const aScoreBase = scoreGeoAndLang(
      `${a.city} ${a.title} ${a.description} ${a.creatorName} ${a.topicTag || ""}`,
      a.continent,
      a.originalLanguage,
      opts.geo,
      opts.preferredLanguage
    );
    const bScoreBase = scoreGeoAndLang(
      `${b.city} ${b.title} ${b.description} ${b.creatorName} ${b.topicTag || ""}`,
      b.continent,
      b.originalLanguage,
      opts.geo,
      opts.preferredLanguage
    );

    const aInterest = (categoryWeights[a.category] || 0) * 6 + (categoryWeights[a.topicTag || ""] || 0) * 4;
    const bInterest = (categoryWeights[b.category] || 0) * 6 + (categoryWeights[b.topicTag || ""] || 0) * 4;

    const aTierBoost =
      opts.tier === "large_enterprise"
        ? (a.category === "factories" ? 18 : 0) + (a.pinnedByFounder ? 10 : 0)
        : opts.tier === "budget_worker"
        ? (a.category === "workers" || a.category === "resellers" ? 16 : 0) +
          (a.priceUsd <= 65 ? 10 : 0)
        : (a.priceUsd <= 88 ? 10 : 0) +
          (a.category === "shopkeepers" || a.category === "factories" ? 8 : 0);

    const bTierBoost =
      opts.tier === "large_enterprise"
        ? (b.category === "factories" ? 18 : 0) + (b.pinnedByFounder ? 10 : 0)
        : opts.tier === "budget_worker"
        ? (b.category === "workers" || b.category === "resellers" ? 16 : 0) +
          (b.priceUsd <= 65 ? 10 : 0)
        : (b.priceUsd <= 88 ? 10 : 0) +
          (b.category === "shopkeepers" || b.category === "factories" ? 8 : 0);

    return (bScoreBase + bInterest + bTierBoost) - (aScoreBase + aInterest + aTierBoost);
  });
}

export function rankWorkersForUser(
  workers: WorkerProfile[],
  opts: {
    geo: DetectedGeoLocale;
    preferredLanguage: string;
    tier: MarketBudgetTier;
  }
): WorkerProfile[] {
  return [...workers].sort((a, b) => {
    const aLangMatch = a.languages.some(
      (l) =>
        l.toLowerCase() === opts.preferredLanguage.toLowerCase() ||
        l.toLowerCase() === opts.geo.language.toLowerCase()
    )
      ? 35
      : 0;
    const bLangMatch = b.languages.some(
      (l) =>
        l.toLowerCase() === opts.preferredLanguage.toLowerCase() ||
        l.toLowerCase() === opts.geo.language.toLowerCase()
    )
      ? 35
      : 0;

    const aGeo = scoreGeoAndLang(
      `${a.city} ${a.skill}`,
      a.continent,
      a.languages[0],
      opts.geo,
      opts.preferredLanguage
    );
    const bGeo = scoreGeoAndLang(
      `${b.city} ${b.skill}`,
      b.continent,
      b.languages[0],
      opts.geo,
      opts.preferredLanguage
    );

    const aCostBoost = opts.tier === "large_enterprise" ? a.jobsCompleted * 0.05 : Math.max(0, 80 - a.dailyUsd) * 0.25;
    const bCostBoost = opts.tier === "large_enterprise" ? b.jobsCompleted * 0.05 : Math.max(0, 80 - b.dailyUsd) * 0.25;

    return bGeo + bLangMatch + bCostBoost - (aGeo + aLangMatch + aCostBoost);
  });
}

export function rankFactoriesForUser(
  factories: FactoryListing[],
  opts: {
    geo: DetectedGeoLocale;
    preferredLanguage: string;
    tier: MarketBudgetTier;
  }
): FactoryListing[] {
  return [...factories].sort((a, b) => {
    const aGeo = scoreGeoAndLang(
      `${a.city} ${a.companyName} ${a.specialty}`,
      a.continent,
      undefined,
      opts.geo,
      opts.preferredLanguage
    );
    const bGeo = scoreGeoAndLang(
      `${b.city} ${b.companyName} ${b.specialty}`,
      b.continent,
      undefined,
      opts.geo,
      opts.preferredLanguage
    );

    const aTierScore =
      opts.tier === "large_enterprise"
        ? (a.isVipPartner ? 30 : 0) + a.minOrderQty * 0.5
        : Math.max(0, 50 - a.unitPriceUsd) + Math.max(0, 30 - a.minOrderQty);
    const bTierScore =
      opts.tier === "large_enterprise"
        ? (b.isVipPartner ? 30 : 0) + b.minOrderQty * 0.5
        : Math.max(0, 50 - b.unitPriceUsd) + Math.max(0, 30 - b.minOrderQty);

    return bGeo + bTierScore - (aGeo + aTierScore);
  });
}

export function rankStoresForUser(
  stores: VipStorefront[],
  opts: {
    geo: DetectedGeoLocale;
    preferredLanguage: string;
    tier: MarketBudgetTier;
  }
): VipStorefront[] {
  return [...stores].sort((a, b) => {
    const aGeo = scoreGeoAndLang(
      `${a.city} ${a.storeName} ${a.productTitle} ${a.description}`,
      a.continent,
      undefined,
      opts.geo,
      opts.preferredLanguage
    );
    const bGeo = scoreGeoAndLang(
      `${b.city} ${b.storeName} ${b.productTitle} ${b.description}`,
      b.continent,
      undefined,
      opts.geo,
      opts.preferredLanguage
    );

    const aTier =
      opts.tier === "large_enterprise"
        ? (b.boostCoinsSpent || 0) * 0.01 + (a.isGoldenBanner ? 20 : 0)
        : Math.max(0, 80 - a.wholesalePriceUsd);
    const bTier =
      opts.tier === "large_enterprise"
        ? (a.boostCoinsSpent || 0) * 0.01 + (b.isGoldenBanner ? 20 : 0)
        : Math.max(0, 80 - b.wholesalePriceUsd);

    return bGeo + bTier - (aGeo + aTier);
  });
}
