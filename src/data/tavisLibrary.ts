import { LOCAL_ASSETS } from "../assets/localAssets";

export type BookFormat = "PDF E-Book" | "Physical + E-Book" | "Course Pack";

export interface LibraryBook {
  id: string;
  ownerId: string;
  libraryName: string;
  authorName: string;
  title: string;
  subject: string;
  format: BookFormat;
  language: string;
  continent: string;
  priceUsd: number;
  isFreeOpenAccess?: boolean;
  pagesCount: number;
  verifiedByFounder?: boolean;
  coverImageUrl: string;
  summary: string;
  chapters: { title: string; content: string }[];
}

export const INITIAL_LIBRARY_BOOKS: LibraryBook[] = [
  {
    id: "book_global_trade_2050",
    ownerId: "curated_author_1",
    libraryName: "TAVIS Sovereign Academy",
    authorName: "Prof. Tariq Mahmood",
    title: "Cross-Border Digital Trade, Export Logistics & Safe Escrow Mastery",
    subject: "Business & Global Trade",
    format: "PDF E-Book",
    language: "English",
    continent: "Asia",
    priceUsd: 9,
    isFreeOpenAccess: false,
    pagesCount: 142,
    verifiedByFounder: true,
    coverImageUrl: LOCAL_ASSETS.vipSaffronLuxury,
    summary:
      "Practical manual for shopkeepers, resellers, and factory exporters on shipping across 7 continents with zero upfront reseller capital.",
    chapters: [
      {
        title: "Chapter 1: Direct Factory-to-Shopkeeper Supply Chains",
        content:
          "Modern cross-border commerce removes multi-layer brokers. By connecting verified factories directly with local shopkeepers and zero-investment resellers through 256-bit Safe Escrow, small merchants in Karachi, Baghdad, Lagos, and Istanbul gain wholesale pricing previously reserved for multinational importers.",
      },
      {
        title: "Chapter 2: Quality Verification & Safe Escrow Milestones",
        content:
          "Before releasing any bulk container payment, inspect batch photography, confirm shipping bill weights, and verify customs DDP timelines. Under TAVIS Safe Escrow, a prestigious 5% platform protection fee applies (positioned below Amazon and TikTok Shop), keeping 95% of value inside the real economy.",
      },
    ],
  },
  {
    id: "book_solar_field_guide",
    ownerId: "curated_author_2",
    libraryName: "Baghdad & Lahore Engineering Press",
    authorName: "Eng. Mustafa Al-Dulaimi",
    title: "Solar Microgrids & Hybrid Inverter Installation Field Handbook",
    subject: "Vocational & Renewable Engineering",
    format: "Physical + E-Book",
    language: "Arabic",
    continent: "Asia",
    priceUsd: 14,
    isFreeOpenAccess: false,
    pagesCount: 210,
    verifiedByFounder: true,
    coverImageUrl: LOCAL_ASSETS.videoCraftsmanSolarB,
    summary:
      "Step-by-step wiring diagrams, lithium battery sizing formulas, and safety checklists for daily technicians worldwide.",
    chapters: [
      {
        title: "Chapter 1: Calculating Daily Watt-Hour Loads",
        content:
          "Begin every installation by totaling peak inductive loads (refrigeration, water pumps, air conditioning) separately from continuous resistive lighting loads. Always leave a 25% inverter surge reserve for reliable 24-hour off-grid operation.",
      },
      {
        title: "Chapter 2: MPPT String Sizing & Earthing Safety",
        content:
          "Never exceed maximum open-circuit DC voltage under cold morning temperatures. Dedicated copper earthing rods and DC surge arrestors protect both household appliances and technician safety.",
      },
    ],
  },
  {
    id: "book_classical_ethics_heritage",
    ownerId: "curated_author_3",
    libraryName: "Al-Hikmah Open Heritage Library",
    authorName: "Dr. Amina Al-Qureshi",
    title: "Foundations of Honest Trade, Scholarship & Community Prosperity",
    subject: "Religious & Academic Heritage",
    format: "PDF E-Book",
    language: "Urdu",
    continent: "Asia",
    priceUsd: 0,
    isFreeOpenAccess: true,
    pagesCount: 96,
    verifiedByFounder: true,
    coverImageUrl: LOCAL_ASSETS.videoArtisanCeramicsB,
    summary:
      "Open-access reader exploring fair weights, transparent contracts, dignity of daily labor, and lifelong learning across civilizations.",
    chapters: [
      {
        title: "Chapter 1: Dignity of Honest Work & Fair Contracts",
        content:
          "Across every enduring civilization, prosperity begins with honoring the worker's wage promptly and stating exact product weights and quality openly. Transparent agreements build generational trust across borders.",
      },
      {
        title: "Chapter 2: Knowledge Accessible Offline & Everywhere",
        content:
          "Save this book once to your device and share its lessons with students in rural villages, mountain schools, and maritime vessels even without an active internet connection.",
      },
    ],
  },
];
