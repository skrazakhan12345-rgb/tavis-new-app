export interface TavisModuleSpec {
  id: string;
  name: string;
  category: "commerce" | "ai" | "media" | "communication" | "education" | "security";
  aiEngine: string;
  endpoint: string;
  description: string;
  enabled: boolean;
  isCore?: boolean;
}

export const DEFAULT_TAVIS_MODULES: TavisModuleSpec[] = [
  {
    id: "mod_ai_search_translator",
    name: "Snap Photo & 100+ Language AI Search",
    category: "ai",
    aiEngine: "gemini-4-hydrogen + gemini-3.5-transcribe",
    endpoint: "/api/ai/search",
    description: "Photo recognition, voice search, and instant multi-language product matching.",
    enabled: true,
    isCore: true,
  },
  {
    id: "mod_ultra_hd_studio",
    name: "Ultra-HD AI Video/Photo Studio",
    category: "media",
    aiEngine: "gemini-4-hydrogen",
    endpoint: "/api/ai/studio-script",
    description: "1-tap viral templates, HD beauty glow, kinetic subtitles, and royal voice polish.",
    enabled: true,
    isCore: true,
  },
  {
    id: "mod_global_library",
    name: "Global Online & Offline Digital Library",
    category: "education",
    aiEngine: "IndexedDB + Safe Escrow 5%",
    endpoint: "/api/ai/translate",
    description: "Upload & sell PDF e-books, physical books & courses with 5% Safe Escrow & 1-tap offline reading.",
    enabled: true,
    isCore: true,
  },
  {
    id: "mod_direct_calls_inbox",
    name: "Two-Way AI Translated Inbox & HD Calls",
    category: "communication",
    aiEngine: "WebSocket + WebRTC + Gemini Live Translation",
    endpoint: "/ws",
    description: "Zero-language-barrier direct chat, HD audio & video calls with live subtitles.",
    enabled: true,
    isCore: true,
  },
  {
    id: "mod_auto_cash_stores",
    name: "2050 Auto-Cash VIP Storefronts",
    category: "commerce",
    aiEngine: "gemini-4-hydrogen",
    endpoint: "/api/ai/store-launch",
    description: "10-second AI store generation from a snapped photo or spoken pitch.",
    enabled: true,
    isCore: true,
  },
  {
    id: "mod_3in1_ads_engine",
    name: "3-in-1 VIP Promotion & Paid Ads",
    category: "commerce",
    aiEngine: "TAVIS Sovereign Boost",
    endpoint: "firestore://adCampaigns",
    description: "Free Viral Feed, TAVIS Coin Boosts, and Golden VIP Storefront Banners.",
    enabled: true,
    isCore: true,
  },
  {
    id: "mod_mfa_founder_shield",
    name: "MFA Master PIN & Anti-Fraud Shield",
    category: "security",
    aiEngine: "SHA-256 Vault + Owner Email Lock",
    endpoint: "/api/founder/check-env-pin",
    description: "Owner-only cryptographic protection for Shakeel Raza's Founder Command Center.",
    enabled: true,
    isCore: true,
  },
];
