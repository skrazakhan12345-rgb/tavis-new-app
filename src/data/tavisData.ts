import type { AdCampaign, VipStorefront } from "../types/user";
import { LOCAL_ASSETS } from "../assets/localAssets";

export type HubCategory = "factories" | "shopkeepers" | "resellers" | "workers";

export const CONTINENTS = [
  "All 7 Continents",
  "Asia",
  "Central Asia",
  "Europe",
  "Africa",
  "North America",
  "South America",
  "Oceania",
  "Antarctica Research & Maritime",
];

export const GLOBAL_LANGUAGES: string[] = [
  "English",
  "Urdu",
  "Hindi",
  "Arabic",
  "Chinese (Simplified)",
  "Chinese (Traditional)",
  "Spanish",
  "Russian",
  "Turkish",
  "French",
  "Portuguese",
  "Bengali",
  "Punjabi",
  "Persian (Farsi)",
  "Pashto",
  "Sindhi",
  "Kurdish",
  "Indonesian",
  "Malay",
  "Japanese",
  "Korean",
  "German",
  "Italian",
  "Dutch",
  "Polish",
  "Ukrainian",
  "Swahili",
  "Hausa",
  "Yoruba",
  "Igbo",
  "Amharic",
  "Somali",
  "Zulu",
  "Afrikaans",
  "Vietnamese",
  "Thai",
  "Tagalog (Filipino)",
  "Tamil",
  "Telugu",
  "Marathi",
  "Gujarati",
  "Kannada",
  "Malayalam",
  "Nepali",
  "Sinhala",
  "Burmese",
  "Khmer",
  "Lao",
  "Kazakh",
  "Uzbek",
  "Azerbaijani",
  "Georgian",
  "Armenian",
  "Greek",
  "Romanian",
  "Bulgarian",
  "Serbian",
  "Croatian",
  "Bosnian",
  "Albanian",
  "Czech",
  "Slovak",
  "Hungarian",
  "Swedish",
  "Norwegian",
  "Danish",
  "Finnish",
  "Icelandic",
  "Hebrew",
  "Malagasy",
  "Shona",
  "Kinyarwanda",
  "Oromo",
  "Tigrinya",
  "Wolof",
  "Fula",
  "Chichewa",
  "Kongo",
  "Lingala",
  "Mongolian",
  "Tibetan",
  "Uyghur",
  "Tajik",
  "Turkmen",
  "Kyrgyz",
  "Cebuano",
  "Javanese",
  "Sundanese",
  "Maori",
  "Samoan",
  "Tongan",
  "Fijian",
  "Haitian Creole",
  "Quechua",
  "Guarani",
  "Aymara",
  "Catalan",
  "Basque",
  "Galician",
  "Welsh",
  "Irish",
  "Scottish Gaelic",
  "Lithuanian",
  "Latvian",
  "Estonian",
  "Slovenian",
  "Maltese",
  "Luxembourgish",
];

export interface VideoPost {
  id: string;
  ownerId?: string;
  creatorName: string;
  creatorHandle: string;
  roleLabel: string;
  continent: string;
  city: string;
  originalLanguage: string;
  title: string;
  description: string;
  imageUrl: string;
  videoUrl?: string;
  youtubeId?: string;
  preferYoutube?: boolean;
  topicTag?: string;
  likes: number;
  bookmarks?: number;
  shares: number;
  globalViews: string;
  ctaType: "Buy Now" | "Hire Now" | "Resell Direct";
  priceUsd: number;
  wholesaleUsd?: number;
  category: HubCategory;
  pinnedByFounder?: boolean;
  boostTier?: string;
  boostReachMultiplier?: number;
  filterPreset?: string;
  templatePreset?: string;
  playbackSpeed?: number;
  musicTrack?: string;
  visibility?: "public" | "private";
  commentsDisabled?: boolean;
}

export const INITIAL_VIDEO_POSTS: VideoPost[] = [];

export interface LiveStreamItem {
  id: string;
  hostName: string;
  businessName: string;
  continent: string;
  city: string;
  originalLanguage: string;
  title: string;
  viewerCount: number;
  productTitle: string;
  priceUsd: number;
  imageUrl: string;
  pkOpponentName?: string;
  pkScoreLeft?: number;
  pkScoreRight?: number;
}

export const LIVE_STREAMS: LiveStreamItem[] = [
  {
    id: "live_dubai_leather",
    hostName: "Zainab & Bilal",
    businessName: "Stitch & Hide Factory Showroom",
    continent: "Asia",
    city: "Dubai, UAE",
    originalLanguage: "Urdu",
    title: "LIVE Container Drop: Full-Grain Leather Jackets & Hand-Stitched Boots",
    viewerCount: 4820,
    productTitle: "Export Leather Jacket Lot (Sample / Retail Pack)",
    priceUsd: 68,
    imageUrl: LOCAL_ASSETS.liveFactoryShowcase,
    pkOpponentName: "Istanbul Atelier Live",
    pkScoreLeft: 5400,
    pkScoreRight: 4920,
  },
  {
    id: "live_shenzhen_gadgets",
    hostName: "Chen Wei",
    businessName: "Shenzhen SunVolt Direct",
    continent: "Asia",
    city: "Shenzhen, China",
    originalLanguage: "Chinese (Simplified)",
    title: "Wholesale Unboxing: Solar Inverters, 20000mAh Power Banks & Smart Cams",
    viewerCount: 3690,
    productTitle: "SunVolt 20000mAh Solar Kit (5-Unit Reseller Box)",
    priceUsd: 59,
    imageUrl: LOCAL_ASSETS.videoElectronicsWarehouseA,
    pkOpponentName: "Karachi Tech Bazaar",
    pkScoreLeft: 4120,
    pkScoreRight: 3890,
  },
  {
    id: "live_kashmir_saffron",
    hostName: "Amina Traders",
    businessName: "Aura Saffron & Luxury Pantry",
    continent: "Asia",
    city: "Lahore & Riyadh",
    originalLanguage: "Arabic",
    title: "LIVE Quality Test: Grade-A Saffron Brass Gift Tins · Zero-Investment Resellers Welcome",
    viewerCount: 2410,
    productTitle: "Aura Premium Saffron Brass Gift Box (3-Tin Set)",
    priceUsd: 34,
    imageUrl: LOCAL_ASSETS.vipSaffronLuxury,
  },
];

export interface WorkerProfile {
  id: string;
  name: string;
  skill: string;
  continent: string;
  city: string;
  hourlyUsd: number;
  dailyUsd: number;
  rating: number;
  jobsCompleted: number;
  verified: boolean;
  languages: string[];
}

export const INITIAL_WORKERS: WorkerProfile[] = [
  {
    id: "wrk_1",
    name: "Bilal Ahmed",
    skill: "Master Electrician & Solar Inverter Installer",
    continent: "Asia",
    city: "Karachi, Pakistan",
    hourlyUsd: 9,
    dailyUsd: 45,
    rating: 4.9,
    jobsCompleted: 312,
    verified: true,
    languages: ["Urdu", "English", "Arabic"],
  },
  {
    id: "wrk_2",
    name: "Mustafa Al-Dulaimi",
    skill: "HVAC Technician & Industrial Plumbing",
    continent: "Asia",
    city: "Baghdad, Iraq",
    hourlyUsd: 11,
    dailyUsd: 55,
    rating: 4.9,
    jobsCompleted: 248,
    verified: true,
    languages: ["Arabic", "Kurdish", "English"],
  },
  {
    id: "wrk_3",
    name: "Chidi Okafor",
    skill: "Heavy Logistics Driver & Container Loader",
    continent: "Africa",
    city: "Lagos, Nigeria",
    hourlyUsd: 8,
    dailyUsd: 42,
    rating: 4.8,
    jobsCompleted: 189,
    verified: true,
    languages: ["English", "Igbo", "Yoruba"],
  },
  {
    id: "wrk_4",
    name: "Mateusz Kowalski",
    skill: "Precision CNC & Factory Line Welder",
    continent: "Europe",
    city: "Gdansk, Poland",
    hourlyUsd: 22,
    dailyUsd: 140,
    rating: 5.0,
    jobsCompleted: 410,
    verified: true,
    languages: ["Polish", "English", "German"],
  },
  {
    id: "wrk_5",
    name: "Carlos Mendoza",
    skill: "Commercial Masonry & Tile Finishing",
    continent: "South America",
    city: "Bogota, Colombia",
    hourlyUsd: 12,
    dailyUsd: 68,
    rating: 4.8,
    jobsCompleted: 174,
    verified: true,
    languages: ["Spanish", "English"],
  },
];

export interface FactoryListing {
  id: string;
  companyName: string;
  specialty: string;
  continent: string;
  city: string;
  minOrderQty: number;
  unitPriceUsd: number;
  retailPriceUsd: number;
  deliveryDays: number;
  verifiedByFounder?: boolean;
  isVipPartner?: boolean;
  imageUrl: string;
}

export const INITIAL_FACTORIES: FactoryListing[] = [
  {
    id: "fac_al_noor",
    companyName: "Al-Noor Loom & Textile Mills",
    specialty: "Organic Cotton Apparel & Hospitality Linens",
    continent: "Asia",
    city: "Faisalabad, Pakistan",
    minOrderQty: 25,
    unitPriceUsd: 14,
    retailPriceUsd: 32,
    deliveryDays: 7,
    verifiedByFounder: true,
    isVipPartner: true,
    imageUrl: LOCAL_ASSETS.videoFactoryTextilesA,
  },
  {
    id: "fac_sunvolt",
    companyName: "Shenzhen SunVolt Energy Factory",
    specialty: "Solar Power Banks, Lithium Packs & Smart Cams",
    continent: "Asia",
    city: "Shenzhen, China",
    minOrderQty: 10,
    unitPriceUsd: 14,
    retailPriceUsd: 29,
    deliveryDays: 6,
    verifiedByFounder: true,
    isVipPartner: true,
    imageUrl: LOCAL_ASSETS.videoElectronicsWarehouseA,
  },
  {
    id: "fac_stitch_hide",
    companyName: "Stitch & Hide Sialkot Tannery",
    specialty: "Full-Grain Leather Jackets & Safety Footwear",
    continent: "Asia",
    city: "Sialkot, Pakistan",
    minOrderQty: 10,
    unitPriceUsd: 42,
    retailPriceUsd: 95,
    deliveryDays: 8,
    verifiedByFounder: true,
    imageUrl: LOCAL_ASSETS.liveFactoryShowcase,
  },
  {
    id: "fac_bosphorus",
    companyName: "Bosphorus Ceramic & Brass Atelier",
    specialty: "Artisan Porcelain, Brassware & Hotel Tableware",
    continent: "Europe",
    city: "Istanbul, Turkey",
    minOrderQty: 15,
    unitPriceUsd: 19,
    retailPriceUsd: 44,
    deliveryDays: 5,
    verifiedByFounder: true,
    imageUrl: LOCAL_ASSETS.videoArtisanCeramicsA,
  },
];

export const INITIAL_VIP_STORES: VipStorefront[] = [
  {
    id: "vip_aura_saffron",
    ownerId: "curated_store_1",
    storeName: "Aura Saffron VIP Direct",
    tagline: "Grade-A Kashmiri & Iranian Saffron in Sealed Brass Luxury Tins",
    productTitle: "Aura Premium Saffron 3-Tin Gift Collection",
    description:
      "Auto-translated across 180+ languages with 1-tap Safe Escrow shipping to UAE, Iraq, Pakistan, UK & USA.",
    priceUsd: 34,
    wholesalePriceUsd: 21,
    continent: "Asia",
    city: "Lahore & Dubai Hub",
    category: "shopkeepers",
    imageUrl: LOCAL_ASSETS.vipSaffronLuxury,
    isGoldenBanner: true,
    verifiedByFounder: true,
    boostCoinsSpent: 1000,
    liveCameraVerified: true,
    liveCameraProofUrl: "live_cam://verified_aura_saffron",
    trustScorePct: 99,
    ratingStars: 4.9,
  },
  {
    id: "vip_stitch_hide",
    ownerId: "curated_store_2",
    storeName: "Stitch & Hide Export Flagship",
    tagline: "Direct Tannery Leather Jackets & Boots Without Middlemen",
    productTitle: "Hand-Finished Moto Leather Jacket (Export Spec)",
    description:
      "Wholesale lot & single-unit 1-tap checkout backed by TAVIS Safe Escrow quality inspection.",
    priceUsd: 68,
    wholesalePriceUsd: 42,
    continent: "Asia",
    city: "Sialkot, Pakistan",
    category: "factories",
    imageUrl: LOCAL_ASSETS.liveFactoryShowcase,
    isGoldenBanner: false,
    verifiedByFounder: true,
    boostCoinsSpent: 2500,
    liveCameraVerified: true,
    liveCameraProofUrl: "live_cam://verified_stitch_hide",
    trustScorePct: 99,
    ratingStars: 4.9,
  },
  {
    id: "vip_sunvolt_hub",
    ownerId: "curated_store_3",
    storeName: "SunVolt 2050 Energy Shop",
    tagline: "Zero-Investment Reseller Solar Kits & 20,000mAh Power Banks",
    productTitle: "SunVolt Solar Survival & Power Pack",
    description:
      "Ships directly from Shenzhen warehouse to your customer with instant reseller profit split.",
    priceUsd: 29,
    wholesalePriceUsd: 14,
    continent: "Asia",
    city: "Shenzhen, China",
    category: "resellers",
    imageUrl: LOCAL_ASSETS.videoCraftsmanSolarA,
    isGoldenBanner: false,
    verifiedByFounder: true,
    boostCoinsSpent: 300,
    liveCameraVerified: true,
    liveCameraProofUrl: "live_cam://verified_sunvolt_hub",
    trustScorePct: 98,
    ratingStars: 4.9,
  },
];

export const INITIAL_AD_CAMPAIGNS: AdCampaign[] = [
  {
    id: "ad_golden_stitch",
    ownerId: "curated_ad_1",
    businessName: "Al-Noor & Stitch Global Export",
    placement: "golden_banner",
    headline: "Factory-Direct Leather Jackets & Organic Cotton — 6-Day Air Express to 7 Continents",
    targetContinent: "All 7 Continents",
    targetHub: "factories",
    ctaLabel: "Order 1-Tap Escrow",
    priceUsd: 68,
    budgetUsd: 49,
    coinsSpent: 0,
    active: true,
    liveCameraVerified: true,
    liveCameraProofUrl: "live_cam://verified_ad_stitch",
  },
  {
    id: "ad_top_search_solar",
    ownerId: "curated_ad_2",
    businessName: "SunVolt Direct Wholesale",
    placement: "top_search",
    headline: "50% Below Retail: 20,000mAh Solar Power Banks & Home Inverters Ready for Resellers",
    targetContinent: "All 7 Continents",
    targetHub: "resellers",
    ctaLabel: "Start Reselling",
    priceUsd: 29,
    budgetUsd: 29,
    coinsSpent: 0,
    active: true,
    liveCameraVerified: true,
    liveCameraProofUrl: "live_cam://verified_ad_sunvolt",
  },
];

export interface EscrowTransaction {
  id: string;
  title: string;
  counterparty: string;
  amountUsd: number;
  platformFeeUsd: number;
  netAmountUsd: number;
  status: "Escrow Held (256-Bit)" | "Completed & Released" | "Dispute Guard" | "Cash on Delivery (Express)";
  txCategory?: "trade" | "coin_pack" | "live_gift" | "ad_boost" | "paid_ad" | "library_book" | "vip_membership";
  paymentMethod?: string;
  buyerPhone?: string;
  gpsPinLabel?: string;
  autoReleaseAtMs?: number;
  inspectionVideoUrl?: string;
  packingVideoUrl?: string;
  fraudFreezeTriggered?: boolean;
  riderId?: string;
  riderName?: string;
  deliveryFeeUsd?: number;
  deliveryStatus?: "pending_pickup" | "in_transit" | "delivered";
  createdAtLabel: string;
}

export const INITIAL_TRANSACTIONS: EscrowTransaction[] = [
  {
    id: "tx_init_1",
    title: "Organic Cotton Batch (25 Rolls)",
    counterparty: "Al-Noor Loom & Textile Mills",
    amountUsd: 350,
    platformFeeUsd: 3.5,
    netAmountUsd: 346.5,
    status: "Completed & Released",
    txCategory: "trade",
    paymentMethod: "Visa / Mastercard",
    createdAtLabel: "Today",
  },
  {
    id: "tx_init_2",
    title: "Solar Inverter Commissioning (1 Day)",
    counterparty: "Bilal Ahmed · Master Electrician",
    amountUsd: 45,
    platformFeeUsd: 0.45,
    netAmountUsd: 44.55,
    status: "Escrow Held (256-Bit)",
    txCategory: "trade",
    paymentMethod: "JazzCash / EasyPaisa",
    createdAtLabel: "Today",
  },
];
