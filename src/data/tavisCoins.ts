import type { AdPlacementType } from "../types/user";

export interface CoinEconomyConfig {
  coinPriceUsd: number;
  extraBonusBoostPct: number;
  creatorSplitPct: number;
  founderSplitPct: number;
  escrowCommissionPct?: number;
}

export const DEFAULT_COIN_ECONOMY: CoinEconomyConfig = {
  coinPriceUsd: 0.01,
  extraBonusBoostPct: 0,
  creatorSplitPct: 60,
  founderSplitPct: 40,
  escrowCommissionPct: 5,
};

export interface CoinPack {
  id: string;
  name: string;
  baseCoins: number;
  bonusPct: number;
  totalCoins: number;
  priceUsd: number;
  badge?: string;
}

const BASE_PACK_DEFINITIONS = [
  { id: "pack_starter", name: "Starter Spark", baseCoins: 100, baseBonusPct: 5 },
  { id: "pack_popular", name: "Creator Choice", baseCoins: 500, baseBonusPct: 6, badge: "Popular" },
  { id: "pack_vip", name: "VIP Royal Vault", baseCoins: 1500, baseBonusPct: 7 },
  { id: "pack_tycoon", name: "Trade Tycoon", baseCoins: 5000, baseBonusPct: 8, badge: "Best Value" },
  { id: "pack_sovereign", name: "7-Continent Sovereign", baseCoins: 15000, baseBonusPct: 8 },
];

export function getCoinPacks(config: CoinEconomyConfig): CoinPack[] {
  const unitPrice = Math.max(0.005, config.coinPriceUsd || 0.01);
  const boost = Math.max(0, config.extraBonusBoostPct || 0);
  return BASE_PACK_DEFINITIONS.map((def) => {
    const bonusPct = def.baseBonusPct + boost;
    const totalCoins = Math.round(def.baseCoins * (1 + bonusPct / 100));
    const priceUsd = Number((def.baseCoins * unitPrice).toFixed(2));
    return {
      id: def.id,
      name: def.name,
      baseCoins: def.baseCoins,
      bonusPct,
      totalCoins,
      priceUsd,
      badge: def.badge,
    };
  });
}

export function computeGiftSplit(
  coins: number,
  config: CoinEconomyConfig
): { totalUsd: number; creatorUsd: number; founderUsd: number } {
  const unitPrice = Math.max(0.005, config.coinPriceUsd || 0.01);
  const totalUsd = Number((coins * unitPrice).toFixed(2));
  const creatorPct = Math.min(95, Math.max(50, config.creatorSplitPct || 60));
  const creatorUsd = Number(((totalUsd * creatorPct) / 100).toFixed(2));
  const founderUsd = Number((totalUsd - creatorUsd).toFixed(2));
  return { totalUsd, creatorUsd, founderUsd };
}

export interface LuxuryGift {
  id: string;
  name: string;
  coins: number;
  emoji: string;
  animationType: "rose" | "car" | "rocket" | "crown" | "lion";
  description: string;
}

export const LUXURY_GIFTS: LuxuryGift[] = [
  {
    id: "gift_vip_rose",
    name: "VIP Rose",
    coins: 25,
    emoji: "🌹",
    animationType: "rose",
    description: "Warm appreciation burst across global streams",
  },
  {
    id: "gift_rocket",
    name: "Rocket Launch",
    coins: 199,
    emoji: "🚀",
    animationType: "rocket",
    description: "Boosts creator stream onto regional trending radar",
  },
  {
    id: "gift_diamond_car",
    name: "Diamond Car",
    coins: 699,
    emoji: "🏎️",
    animationType: "car",
    description: "Full-screen crystal hypercar showcase",
  },
  {
    id: "gift_golden_crown",
    name: "Golden Crown",
    coins: 1499,
    emoji: "👑",
    animationType: "crown",
    description: "Royal VIP crest crowning the host live",
  },
  {
    id: "gift_golden_lion",
    name: "Golden Lion",
    coins: 3999,
    emoji: "🦁",
    animationType: "lion",
    description: "Supreme 2050 3D Golden Lion salute across 7 continents",
  },
];

export interface BoostTierOption {
  id: string;
  name: string;
  coinsCost: number;
  estimatedReach: string;
  scope: string;
  reachMultiplier: number;
}

export const BOOST_TIERS: BoostTierOption[] = [
  {
    id: "boost_local",
    name: "Local City Surge",
    coinsCost: 300,
    estimatedReach: "12K – 28K Buyers",
    scope: "Targets buyers & shopkeepers within your regional trade corridor for 48 hours.",
    reachMultiplier: 3,
  },
  {
    id: "boost_continental",
    name: "Continental VIP Push",
    coinsCost: 1000,
    estimatedReach: "65K – 140K Buyers",
    scope: "Pins your video or VIP Store near the top of For You · AI across your continent.",
    reachMultiplier: 8,
  },
  {
    id: "boost_global",
    name: "7-Continent Sovereign Viral",
    coinsCost: 2500,
    estimatedReach: "320K+ Global Buyers",
    scope: "Auto-dubbed distribution across all 7 continents with priority AI search weighting.",
    reachMultiplier: 18,
  },
];

export interface AdCampaignPackage {
  id: string;
  title: string;
  placement: AdPlacementType;
  priceUsd: number;
  durationLabel: string;
  description: string;
}

export const AD_CAMPAIGN_PACKAGES: AdCampaignPackage[] = [
  {
    id: "pkg_sponsored_video",
    title: "Sponsored Video Ad",
    placement: "sponsored_video",
    priceUsd: 19,
    durationLabel: "7 Days · Watch & Explore Feed",
    description: "Full-screen vertical spotlight with 1-tap Buy Now / Hire Safe Escrow button.",
  },
  {
    id: "pkg_top_search",
    title: "Top Search Placement",
    placement: "top_search",
    priceUsd: 29,
    durationLabel: "10 Days · Snap Photo & Voice AI",
    description: "First result when buyers snap photos or speak product requests in 100+ languages.",
  },
  {
    id: "pkg_golden_banner",
    title: "Golden VIP Storefront Banner",
    placement: "golden_banner",
    priceUsd: 49,
    durationLabel: "14 Days · Trade Hub Top Showcase",
    description: "Exclusive golden crown showcase banner across Shopkeepers, Factories & Resellers.",
  },
];
