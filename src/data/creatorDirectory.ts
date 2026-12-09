import type { VideoPost } from "./tavisData";

export interface CreatorPublicProfile {
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl?: string;
  verifiedVip: boolean;
  roleLabel: string;
  city: string;
  continent: string;
  baseFollowers: number;
  baseFollowing: number;
  baseLikes: number;
  isFollowerOfMe?: boolean;
}

export interface WalletEarningsBreakdown {
  videoViewsUsd: number;
  videoViewsCount: number;
  liveGiftsUsd: number;
  tradeCommissionsUsd: number;
  referralsUsd: number;
  referralsCount: number;
}

export interface WalletHistoryEntry {
  id: string;
  type: "earning" | "withdrawal" | "coin_pack";
  title: string;
  method: string;
  accountMasked?: string;
  amountUsd: number;
  status:
    | "Completed"
    | "Processing (Instant)"
    | "Credited"
    | "Pending Review"
    | "Approved & Paid"
    | "Rejected (Refunded)";
  createdAtLabel: string;
}

export const INITIAL_CREATOR_PROFILES: CreatorPublicProfile[] = [
  {
    handle: "@alnoortex_pk",
    displayName: "Al-Noor Loom Mills",
    bio: "ISO-certified organic cotton & hospitality textile mill shipping direct to 7 continents via 1% Safe Escrow.",
    verifiedVip: true,
    roleLabel: "Verified Factory · Wholesale Direct",
    city: "Faisalabad, Pakistan",
    continent: "Asia",
    baseFollowers: 148200,
    baseFollowing: 42,
    baseLikes: 892400,
    isFollowerOfMe: true,
  },
  {
    handle: "@akira_futuretech",
    displayName: "Akira Robotics Lab",
    bio: "Next-gen 180-language AR glasses, pocket AI translators & smart warehouse hardware built in Tokyo.",
    verifiedVip: true,
    roleLabel: "Next-Gen Hardware & AI Lab",
    city: "Tokyo, Japan",
    continent: "Asia",
    baseFollowers: 312500,
    baseFollowing: 68,
    baseLikes: 1940000,
    isFollowerOfMe: true,
  },
  {
    handle: "@alpine_nomad",
    displayName: "Lukas Alpine Nomad",
    bio: "4K panoramic world travel creator & certified alpine expedition guide across Switzerland & Europe.",
    verifiedVip: true,
    roleLabel: "4K World Travel Creator",
    city: "Zermatt, Switzerland",
    continent: "Europe",
    baseFollowers: 425900,
    baseFollowing: 115,
    baseLikes: 3180000,
    isFollowerOfMe: true,
  },
  {
    handle: "@milano_runway",
    displayName: "Atelier Milano Couture",
    bio: "Hand-tailored Italian silk, cashmere & autumn runway capsules shipped worldwide with authenticity seals.",
    verifiedVip: true,
    roleLabel: "Luxury Fashion Studio",
    city: "Milan, Italy",
    continent: "Europe",
    baseFollowers: 219400,
    baseFollowing: 54,
    baseLikes: 1120000,
    isFollowerOfMe: false,
  },
  {
    handle: "@bangkok_wokfire",
    displayName: "Chef Somchai Night Market",
    bio: "Midnight street food master & gourmet Thai chili paste exporter from Bangkok.",
    verifiedVip: true,
    roleLabel: "Street Food Culinary Master",
    city: "Bangkok, Thailand",
    continent: "Asia",
    baseFollowers: 289000,
    baseFollowing: 91,
    baseLikes: 1650000,
    isFollowerOfMe: true,
  },
  {
    handle: "@dubai_skyline_vip",
    displayName: "Zayd Marina Living",
    bio: "Dubai Marina luxury real estate, bespoke fragrances & executive VIP concierge services.",
    verifiedVip: true,
    roleLabel: "Luxury Lifestyle & Real Estate",
    city: "Dubai, UAE",
    continent: "Asia",
    baseFollowers: 356000,
    baseFollowing: 37,
    baseLikes: 2140000,
    isFollowerOfMe: false,
  },
  {
    handle: "@baghdad_vip_hub",
    displayName: "Al-Rafidain Craft & Solar Hub",
    bio: "Verified Baghdad wholesale supplies, HVAC & solar engineering crews across Iraq via ZainCash & QiCard.",
    verifiedVip: true,
    roleLabel: "Verified Iraqi Wholesale & Skilled Crew",
    city: "Baghdad, Iraq",
    continent: "Asia",
    baseFollowers: 174800,
    baseFollowing: 84,
    baseLikes: 980500,
    isFollowerOfMe: true,
  },
  {
    handle: "@sunvolt_sz",
    displayName: "SunVolt Hub Direct",
    bio: "20,000mAh solar power banks & smart security kits with zero-capital reseller drops worldwide.",
    verifiedVip: true,
    roleLabel: "Global Electronics Warehouse",
    city: "Shenzhen, China",
    continent: "Asia",
    baseFollowers: 198400,
    baseFollowing: 29,
    baseLikes: 1054000,
    isFollowerOfMe: false,
  },
  {
    handle: "@nyc_commerce_vip",
    displayName: "Manhattan Studio Direct",
    bio: "4K creator lighting rigs, wireless mics & same-day US reseller fulfillment from New York.",
    verifiedVip: true,
    roleLabel: "North America Creator & Tech Hub",
    city: "New York, USA",
    continent: "North America",
    baseFollowers: 267300,
    baseFollowing: 102,
    baseLikes: 1490000,
    isFollowerOfMe: false,
  },
  {
    handle: "@kemilagos_style",
    displayName: "Kemi Lagos Threads",
    bio: "Contemporary African Ankara fashion & hand-dyed indigo streetwear for global boutiques.",
    verifiedVip: true,
    roleLabel: "Contemporary African Fashion",
    city: "Lagos, Nigeria",
    continent: "Africa",
    baseFollowers: 164200,
    baseFollowing: 76,
    baseLikes: 842000,
    isFollowerOfMe: true,
  },
  {
    handle: "@omar_baghdad",
    displayName: "Omar Al-Mansoor",
    bio: "TAVIS VIP Trade Partner & electronics reseller in Baghdad · ZainCash & Safe Escrow verified.",
    verifiedVip: true,
    roleLabel: "VIP Reseller · Baghdad",
    city: "Baghdad, Iraq",
    continent: "Asia",
    baseFollowers: 18400,
    baseFollowing: 142,
    baseLikes: 94200,
    isFollowerOfMe: true,
  },
  {
    handle: "@fatima_karachi",
    displayName: "Fatima Noor",
    bio: "Boutique fashion & textile curator in Karachi · EasyPaisa & Safe Escrow instant shipper.",
    verifiedVip: true,
    roleLabel: "Local Shopkeeper · Karachi",
    city: "Karachi, Pakistan",
    continent: "Asia",
    baseFollowers: 24900,
    baseFollowing: 198,
    baseLikes: 132600,
    isFollowerOfMe: true,
  },
  {
    handle: "@kenji_tokyo",
    displayName: "Kenji Takahashi",
    bio: "Hardware sourcing engineer & AI creator showcasing Japanese robotics & audio craft.",
    verifiedVip: true,
    roleLabel: "Tech Buyer & Reviewer",
    city: "Tokyo, Japan",
    continent: "Asia",
    baseFollowers: 31200,
    baseFollowing: 89,
    baseLikes: 184500,
    isFollowerOfMe: true,
  },
];

export function normalizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/^@+/, "")
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  return `@${cleaned || "tavis_member"}`;
}

export function formatCompactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.max(0, Math.round(n)));
}

export function resolveCreatorProfile(
  handleOrName: string,
  allPosts: VideoPost[],
  extraProfiles: CreatorPublicProfile[] = []
): CreatorPublicProfile {
  const q = handleOrName.trim();
  const qLower = q.toLowerCase();
  const qNormalized = normalizeHandle(q);

  const combined = [...extraProfiles, ...INITIAL_CREATOR_PROFILES];
  const directMatch = combined.find(
    (c) =>
      c.handle.toLowerCase() === qLower ||
      c.handle.toLowerCase() === qNormalized ||
      c.displayName.toLowerCase() === qLower ||
      qLower.includes(c.displayName.split(" ")[0].toLowerCase()) && c.handle.includes(qNormalized.slice(1, 5))
  );

  const matchingPosts = allPosts.filter(
    (p) =>
      p.creatorHandle.toLowerCase() === (directMatch?.handle.toLowerCase() || qNormalized) ||
      p.creatorHandle.toLowerCase() === qLower ||
      p.creatorName.toLowerCase() === qLower
  );

  if (directMatch) {
    const postLikes = matchingPosts.reduce((acc, p) => acc + p.likes, 0);
    return {
      ...directMatch,
      baseLikes: Math.max(directMatch.baseLikes, postLikes),
    };
  }

  // Try matching by partial commenter label like "Omar (Baghdad)"
  if (qLower.startsWith("omar")) return INITIAL_CREATOR_PROFILES.find((c) => c.handle === "@omar_baghdad")!;
  if (qLower.startsWith("fatima")) return INITIAL_CREATOR_PROFILES.find((c) => c.handle === "@fatima_karachi")!;
  if (qLower.startsWith("kenji")) return INITIAL_CREATOR_PROFILES.find((c) => c.handle === "@kenji_tokyo")!;

  const postMatch = matchingPosts[0];
  if (postMatch) {
    const sumLikes = matchingPosts.reduce((acc, p) => acc + p.likes, 0);
    const seed = postMatch.creatorHandle.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
    return {
      handle: postMatch.creatorHandle.startsWith("@")
        ? postMatch.creatorHandle
        : normalizeHandle(postMatch.creatorHandle),
      displayName: postMatch.creatorName,
      bio: `${postMatch.roleLabel} based in ${postMatch.city} (${postMatch.continent}). Verified on TAVIS Global Video & Safe Escrow Network.`,
      verifiedVip: true,
      roleLabel: postMatch.roleLabel,
      city: postMatch.city,
      continent: postMatch.continent,
      baseFollowers: 12400 + (seed % 85) * 1100,
      baseFollowing: 34 + (seed % 90),
      baseLikes: Math.max(sumLikes, 48000 + (seed % 50) * 2300),
      isFollowerOfMe: seed % 2 === 0,
    };
  }

  // Fallback synthesized profile for any username/commenter
  const cleanName = q.replace(/^@/, "") || "TAVIS VIP Creator";
  const handle = q.startsWith("@") ? q.toLowerCase() : normalizeHandle(q);
  const seed = handle.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return {
    handle,
    displayName: cleanName,
    bio: "Global VIP Creator & Verified TAVIS Community Member trading across 7 continents with Safe Escrow.",
    verifiedVip: true,
    roleLabel: "Verified TAVIS Creator",
    city: "Global Hub",
    continent: "All 7 Continents",
    baseFollowers: 8200 + (seed % 40) * 650,
    baseFollowing: 48 + (seed % 70),
    baseLikes: 32500 + (seed % 60) * 1400,
    isFollowerOfMe: true,
  };
}

export function buildAllKnownCreators(allPosts: VideoPost[]): CreatorPublicProfile[] {
  const map = new Map<string, CreatorPublicProfile>();
  for (const c of INITIAL_CREATOR_PROFILES) {
    map.set(c.handle.toLowerCase(), c);
  }
  for (const p of allPosts) {
    const key = p.creatorHandle.toLowerCase();
    if (!map.has(key)) {
      map.set(key, resolveCreatorProfile(p.creatorHandle, allPosts));
    }
  }
  return Array.from(map.values());
}

export async function copyTextMobileSafe(text: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand textarea fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const INITIAL_WALLET_HISTORY: WalletHistoryEntry[] = [
  {
    id: "wh_1",
    type: "earning",
    title: "Video Views Creator Payout (1.4M Global Views)",
    method: "TAVIS Creator Pool",
    amountUsd: 185.4,
    status: "Credited",
    createdAtLabel: "Today",
  },
  {
    id: "wh_2",
    type: "earning",
    title: "Live Gifts Revenue Share (60% Creator Split)",
    method: "TAVIS Live Vault",
    amountUsd: 142.6,
    status: "Credited",
    createdAtLabel: "Yesterday",
  },
  {
    id: "wh_3",
    type: "earning",
    title: "Global Trade Safe Escrow Commission",
    method: "VIP Store & Reseller Split",
    amountUsd: 218.0,
    status: "Credited",
    createdAtLabel: "2 days ago",
  },
  {
    id: "wh_4",
    type: "earning",
    title: "VIP Referral Bonus (12 Active Friends Joined)",
    method: "Invite Link Reward",
    amountUsd: 74.0,
    status: "Credited",
    createdAtLabel: "3 days ago",
  },
];
