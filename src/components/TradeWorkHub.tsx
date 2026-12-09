import React, { useMemo, useState } from "react";
import {
  Building2,
  Briefcase,
  Store,
  TrendingUp,
  BadgeCheck,
  ShieldCheck,
  Sparkles,
  Rocket,
  Crown,
  Megaphone,
  Plus,
  BookOpen,
  Phone,
  Layers,
  Video,
  Camera,
  Upload,
  MessageSquare,
  Banknote,
  CheckCircle2,
  X,
  Mic,
  MicOff,
  Calculator,
  FileSpreadsheet,
  Star,
  Bike,
  Compass,
} from "lucide-react";
import { SmartBusinessCalculator } from "./SmartBusinessCalculator";
import { SmartMiniExcelLedger } from "./SmartMiniExcelLedger";
import { auth } from "../firebase";
import {
  CONTINENTS,
  FactoryListing,
  HubCategory,
  WorkerProfile,
} from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { AdCampaign, VipStorefront } from "../types/user";
import type { LibraryBook } from "../data/tavisLibrary";
import type { TavisModuleSpec } from "../data/tavisModules";
import { EscrowTargetItem } from "./EscrowCheckoutModal";
import {
  DetectedGeoLocale,
  MarketBudgetTier,
  detectUserGeoLocale,
  rankFactoriesForUser,
  rankStoresForUser,
  rankWorkersForUser,
} from "../utils/geoMatching";

interface TradeWorkHubProps {
  workers: WorkerProfile[];
  factories: FactoryListing[];
  vipStores: VipStorefront[];
  adCampaigns: AdCampaign[];
  libraryBooks: LibraryBook[];
  offlineBookCount: number;
  customModules: TavisModuleSpec[];
  currencyCode: string;
  searchQuery: string;
  initialCategory?: HubCategory | "vip_stores";
  onOpenEscrow: (item: EscrowTargetItem) => void;
  onOpenAuraNegotiator: (opts: {
    title: string;
    sellerName: string;
    priceUsd: number;
  }) => void;
  onOpenStoreLauncher: () => void;
  onOpenAdsManager: (mode?: "organic" | "boost" | "paid_ad", targetTitle?: string) => void;
  onBoostStore: (store: VipStorefront) => void;
  onOpenLibrary: () => void;
  onOpenInboxCalls: () => void;
  onStartCall?: (isVideo: boolean, peerName: string) => void;
  onOpenVipMembership?: () => void;
  geoLocale?: DetectedGeoLocale;
  marketTier?: MarketBudgetTier;
  targetLanguage?: string;
  onSendLedgerInbox?: (summaryText: string, recipientName: string) => void;
  onOpenExpressRiders?: () => void;
  onOpenVipMap?: () => void;
}

export const TradeWorkHub: React.FC<TradeWorkHubProps> = ({
  workers,
  factories,
  vipStores,
  adCampaigns,
  libraryBooks,
  offlineBookCount,
  customModules,
  currencyCode,
  searchQuery,
  initialCategory,
  onOpenEscrow,
  onOpenAuraNegotiator,
  onOpenStoreLauncher,
  onOpenAdsManager,
  onBoostStore,
  onOpenLibrary,
  onOpenInboxCalls,
  onStartCall,
  onOpenVipMembership,
  geoLocale,
  marketTier = "small_shopkeeper",
  targetLanguage = "English",
  onSendLedgerInbox,
  onOpenExpressRiders,
  onOpenVipMap,
}) => {
  const effectiveGeo = useMemo(() => geoLocale || detectUserGeoLocale(), [geoLocale]);
  const [selectedContinent, setSelectedContinent] = useState("All 7 Continents");
  const [activeSubTab, setActiveSubTab] = useState<
    "vip_stores" | "factories" | "resellers" | "shopkeepers" | "workers"
  >(initialCategory || "vip_stores");
  const [photoFinderOpen, setPhotoFinderOpen] = useState(false);
  const [businessToolOpen, setBusinessToolOpen] = useState<"none" | "calc" | "excel">("none");
  const [isVoiceSpeakingSearch, setIsVoiceSpeakingSearch] = useState(false);
  const [voiceRateHint, setVoiceRateHint] = useState<string | null>(null);
  const voiceRecorderRef = React.useRef<MediaRecorder | null>(null);
  const voiceChunksRef = React.useRef<Blob[]>([]);
  const [selectedPriceTier, setSelectedPriceTier] = useState<
    "all" | "budget" | "standard" | "premium"
  >("all");
  const [analyzedPhoto, setAnalyzedPhoto] = useState<string | null>(null);
  const [isAiScanning, setIsAiScanning] = useState(false);
  const [aiPriceResult, setAiPriceResult] = useState<{
    detectedItemName: string;
    recommendedCategory: "vip_stores" | "factories" | "shopkeepers" | "resellers";
    searchKeyword: string;
    summary: string;
    budgetMinUsd: number;
    budgetMaxUsd: number;
    budgetNote: string;
    standardMinUsd: number;
    standardMaxUsd: number;
    standardNote: string;
    premiumMinUsd: number;
    premiumNote: string;
  } | null>(null);

  const runAiPhotoPriceAnalysis = async (dataUrl: string, mimeType: string) => {
    setIsAiScanning(true);
    try {
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      const res = await fetch("/api/ai/photo-price-tiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          targetLanguage,
        }),
      });
      const data = await res.json();
      if (res.ok && data.detectedItemName) {
        setAiPriceResult(data);
      }
    } catch {
      // Keep clean default tiers if offline
    } finally {
      setIsAiScanning(false);
    }
  };

  const handleToggleSpeakWholesale = async () => {
    if (isVoiceSpeakingSearch) {
      voiceRecorderRef.current?.stop();
      setIsVoiceSpeakingSearch(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setSelectedPriceTier("budget");
      setActiveSubTab("factories");
      setVoiceRateHint("Switched to Lowest Factory Rates across 7 Continents.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      voiceChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(voiceChunksRef.current, { type: rec.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const res = await fetch("/api/ai/transcribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                audioBase64: reader.result as string,
                mimeType: blob.type || "audio/webm",
                mode: "search",
                targetLanguage,
              }),
            });
            const data = await res.json();
            if (res.ok && data.transcript) {
              setSelectedPriceTier("budget");
              setActiveSubTab("factories");
              setVoiceRateHint(`Voice matched lowest factory rates for: "${data.transcript}"`);
            }
          } catch {
            setSelectedPriceTier("budget");
          }
        };
        reader.readAsDataURL(blob);
      };
      voiceRecorderRef.current = rec;
      rec.start();
      setIsVoiceSpeakingSearch(true);
    } catch {
      setSelectedPriceTier("budget");
      setActiveSubTab("factories");
    }
  };

  React.useEffect(() => {
    if (initialCategory) setActiveSubTab(initialCategory);
  }, [initialCategory]);

  const getItemPriceTier = (priceUsd: number, override?: "budget" | "standard" | "premium") => {
    if (override) return override;
    if (priceUsd <= 35) return "budget";
    if (priceUsd <= 95) return "standard";
    return "premium";
  };

  const goldenBannerAds = useMemo(
    () =>
      adCampaigns.filter(
        (ad) =>
          ad.active &&
          ad.placement === "golden_banner" &&
          (selectedContinent === "All 7 Continents" ||
            ad.targetContinent === "All 7 Continents" ||
            ad.targetContinent === selectedContinent)
      ),
    [adCampaigns, selectedContinent]
  );

  const filteredStores = useMemo(() => {
    const matched = vipStores.filter((s) => {
      const contOk =
        selectedContinent === "All 7 Continents" || s.continent === selectedContinent;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        s.storeName.toLowerCase().includes(q) ||
        s.productTitle.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q);
      const tierOk =
        selectedPriceTier === "all" ||
        getItemPriceTier(s.priceUsd, s.priceTier) === selectedPriceTier;
      return contOk && searchOk && tierOk;
    });
    return rankStoresForUser(matched, {
      geo: effectiveGeo,
      preferredLanguage: targetLanguage,
      tier: marketTier,
    });
  }, [vipStores, selectedContinent, searchQuery, selectedPriceTier, effectiveGeo, targetLanguage, marketTier]);

  const filteredFactories = useMemo(() => {
    const matched = factories.filter((f) => {
      const contOk =
        selectedContinent === "All 7 Continents" || f.continent === selectedContinent;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        f.companyName.toLowerCase().includes(q) ||
        f.specialty.toLowerCase().includes(q) ||
        f.city.toLowerCase().includes(q);
      return contOk && searchOk;
    });
    return rankFactoriesForUser(matched, {
      geo: effectiveGeo,
      preferredLanguage: targetLanguage,
      tier: marketTier,
    });
  }, [factories, selectedContinent, searchQuery, effectiveGeo, targetLanguage, marketTier]);

  const filteredWorkers = useMemo(() => {
    const matched = workers.filter((w) => {
      const contOk =
        selectedContinent === "All 7 Continents" || w.continent === selectedContinent;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.skill.toLowerCase().includes(q) ||
        w.city.toLowerCase().includes(q);
      return contOk && searchOk;
    });
    return rankWorkersForUser(matched, {
      geo: effectiveGeo,
      preferredLanguage: targetLanguage,
      tier: marketTier,
    });
  }, [workers, selectedContinent, searchQuery, effectiveGeo, targetLanguage, marketTier]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Workspace Action Deck */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 tracking-tight">
            Global Trade, Auto-Cash VIP Stores &amp; Work Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Direct across 7 continents · Safe Escrow protected in {currencyCode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPhotoFinderOpen(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-800 hover:from-purple-800 hover:to-indigo-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Camera className="w-4 h-4 text-amber-300" />
            <span>3-Tier Visual AI Price Finder</span>
          </button>

          <button
            type="button"
            onClick={onOpenInboxCalls}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Phone className="w-4 h-4 text-blue-600" />
            <span>Direct Chat &amp; 180+ Languages Calls</span>
          </button>

          <button
            type="button"
            onClick={onOpenStoreLauncher}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Open Store / 1-Min Launch</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAdsManager("boost")}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Megaphone className="w-4 h-4 text-amber-400" />
            <span>3-in-1 VIP Ads Manager</span>
          </button>
        </div>
      </div>

      {/* 3-Tier Visual Price Filter Navigation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 shadow-md">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            3-Tier Price Explorer:
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          {[
            { id: "all", label: "All Tiers" },
            { id: "budget", label: "Lowest / Budget Price" },
            { id: "standard", label: "Mid-Range / Standard Quality" },
            { id: "premium", label: "Premium / Luxury Brand" },
          ].map((tier) => (
            <button
              key={tier.id}
              type="button"
              onClick={() => setSelectedPriceTier(tier.id as typeof selectedPriceTier)}
              className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                selectedPriceTier === tier.id
                  ? "bg-white text-slate-950 font-extrabold border-white shadow"
                  : "bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800"
              }`}
            >
              {tier.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPhotoFinderOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold border border-purple-400/30 inline-flex items-center gap-1 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Snap Photo</span>
          </button>
          <button
            type="button"
            onClick={() => void handleToggleSpeakWholesale()}
            className={`px-3 py-1.5 rounded-xl font-bold border inline-flex items-center gap-1 cursor-pointer ${
              isVoiceSpeakingSearch
                ? "bg-rose-600 text-white border-rose-400 animate-pulse"
                : "bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-500/40"
            }`}
          >
            {isVoiceSpeakingSearch ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{isVoiceSpeakingSearch ? "Listening..." : "Speak Rate"}</span>
          </button>
        </div>
      </div>

      {voiceRateHint && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-950 flex items-center justify-between gap-2">
          <span>{voiceRateHint}</span>
          <button
            type="button"
            onClick={() => setVoiceRateHint(null)}
            className="text-emerald-800 hover:underline font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Business Super-Tools: Voice Currency Calculator & Smart Mini-Excel Ledger */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="font-display text-sm font-extrabold text-slate-950 block">
              Merchant Business Suite · Multi-Currency Voice Calculator &amp; Mini-Excel Khata
            </strong>
            <span className="text-[11px] text-slate-500">
              Speak math in any language (IQD / PKR / USD) · Manage Udhaar Khata, 30-Day Billing &amp; Salaries with Voice Alerts
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBusinessToolOpen((v) => (v === "calc" ? "none" : "calc"))}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                businessToolOpen === "calc"
                  ? "bg-slate-950 text-[#FFD700]"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-900"
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Voice Currency Calculator</span>
            </button>
            <button
              type="button"
              onClick={() => setBusinessToolOpen((v) => (v === "excel" ? "none" : "excel"))}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                businessToolOpen === "excel"
                  ? "bg-emerald-700 text-white"
                  : "bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Smart Mini-Excel Ledger</span>
            </button>
          </div>
        </div>

        {businessToolOpen === "calc" && (
          <SmartBusinessCalculator currencyCode={currencyCode} targetLanguage={targetLanguage} />
        )}
        {businessToolOpen === "excel" && (
          <SmartMiniExcelLedger
            currencyCode={currencyCode}
            ownerUid={auth.currentUser?.uid}
            onSendToTavisInbox={onSendLedgerInbox}
          />
        )}
      </div>

      {/* Global Digital Library & Offline Education Strip */}
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-900">
            <BookOpen className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>TAVIS Global Library &amp; Book Store</span>
            <span aria-hidden="true">·</span>
            <span>{libraryBooks.length} Titles Online</span>
            <span aria-hidden="true">·</span>
            <span>{offlineBookCount} Saved Offline on Device</span>
          </div>
          <p className="text-xs text-slate-700">
            Scholars, teachers, authors &amp; students can publish books/courses globally and save any
            title with 1 tap for 100% offline reading.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLibrary}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold shrink-0 cursor-pointer"
        >
          Open Digital Library
        </button>
      </div>

      {/* Live Plugged-in Future Modules Deployed by Founder */}
      {customModules.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {customModules.map((mod) => (
            <div
              key={mod.id}
              className="p-4 rounded-2xl bg-white border border-blue-200 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                  <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">{mod.name}</span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 truncate">{mod.description}</p>
              </div>
              <span className="text-[11px] font-mono-num font-bold text-emerald-700 shrink-0">
                Active Module
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Golden VIP Storefront Banner Campaigns */}
      {goldenBannerAds.map((ad) => (
        <div
          key={ad.id}
          className="rounded-3xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-amber-50/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-900">
              <Crown className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Golden VIP Storefront Banner</span>
              <span aria-hidden="true">·</span>
              <span>{ad.businessName}</span>
              <span aria-hidden="true">·</span>
              <span>{ad.targetContinent}</span>
              {ad.liveCameraVerified && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                  <Camera className="w-3 h-3" />
                  <span>100% Live Camera Verified</span>
                </span>
              )}
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-950">
              {ad.headline}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!ad.liveCameraVerified}
              onClick={() => {
                if (!ad.liveCameraVerified) return;
                onOpenEscrow({
                  id: ad.id,
                  title: ad.headline,
                  counterparty: ad.businessName,
                  unitPriceUsd: ad.priceUsd,
                  ctaLabel: ad.ctaLabel,
                });
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>
                {ad.liveCameraVerified
                  ? `${ad.ctaLabel} · ${formatMoney(ad.priceUsd, currencyCode)}`
                  : "Live Camera Pending"}
              </span>
            </button>
          </div>
        </div>
      ))}

      {/* Segmented Hub Navigation + Continent Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-2xl">
          {[
            { id: "vip_stores" as const, label: "Auto-Cash VIP Stores", icon: Store },
            { id: "factories" as const, label: "Global Factories", icon: Building2 },
            { id: "resellers" as const, label: "Zero-Capital Resellers", icon: TrendingUp },
            { id: "shopkeepers" as const, label: "Shopkeepers", icon: Store },
            { id: "workers" as const, label: "Daily Workers", icon: Briefcase },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeSubTab === tab.id
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {onOpenVipMap && (
            <button
              type="button"
              onClick={onOpenVipMap}
              style={{ backgroundColor: "#5A0016", color: "#FFD700" }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>VIP Map</span>
            </button>
          )}
          {onOpenExpressRiders && (
            <button
              type="button"
              onClick={onOpenExpressRiders}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bike className="w-4 h-4" />
              <span>Express Riders</span>
            </button>
          )}
          <select
            aria-label="Filter by Continent"
            value={selectedContinent}
            onChange={(e) => setSelectedContinent(e.target.value)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900"
          >
            {CONTINENTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 1. Auto-Cash VIP Stores (2050) */}
      {(activeSubTab === "vip_stores" || activeSubTab === "shopkeepers") && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStores
            .filter((s) => activeSubTab === "vip_stores" || s.category === "shopkeepers")
            .map((store) => (
              <article
                key={store.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    <img
                      src={store.imageUrl}
                      alt={store.productTitle}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-blue-700 inline-flex items-center gap-1">
                        {store.verifiedByFounder && (
                          <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        <span>{store.storeName}</span>
                      </span>
                      <span>{store.continent}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {store.liveCameraVerified ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                          <Camera className="w-3 h-3" />
                          <span>100% Live Camera Verified</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                          Live Camera Check Pending
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-bold inline-flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        <span>
                          {store.trustScorePct ?? 99}% Trusted · ★ {(store.ratingStars ?? 4.9).toFixed(1)}
                        </span>
                      </span>
                      {getItemPriceTier(store.priceUsd, store.priceTier) === "budget" && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                          Lowest / Budget Price
                        </span>
                      )}
                      {getItemPriceTier(store.priceUsd, store.priceTier) === "standard" && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300 text-[10px] font-bold">
                          Mid-Range / Standard Quality
                        </span>
                      )}
                      {getItemPriceTier(store.priceUsd, store.priceTier) === "premium" && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                          Premium / Luxury Brand
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-base font-bold text-slate-950">
                      {store.productTitle}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{store.description}</p>

                    <div className="flex items-center gap-1 text-[11px] text-slate-600 font-medium">
                      <Banknote className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>COD · ZainCash · QiCard · JazzCash · EasyPaisa</span>
                    </div>

                    <div className="pt-2 flex items-baseline justify-between text-xs">
                      <div>
                        <span className="text-slate-500 block">1-Tap Price</span>
                        <span className="font-mono-num text-lg font-extrabold text-slate-950">
                          {formatMoney(store.priceUsd, currencyCode)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block">Wholesale Lot</span>
                        <span className="font-mono-num text-sm font-bold text-emerald-700">
                          {formatMoney(store.wholesalePriceUsd, currencyCode)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!store.liveCameraVerified}
                    onClick={() => {
                      if (!store.liveCameraVerified) return;
                      onOpenEscrow({
                        id: store.id,
                        title: store.productTitle,
                        counterparty: store.storeName,
                        unitPriceUsd: store.priceUsd,
                        ctaLabel: "Order Now · Safe Escrow",
                      });
                    }}
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
                  >
                    {store.liveCameraVerified ? "Order Now" : "Live Camera Locked"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartCall
                        ? onStartCall(false, `${store.storeName} (Direct Seller Call)`)
                        : onOpenInboxCalls()
                    }
                    className="min-h-[40px] px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    title="Direct Call Seller"
                    aria-label="Call Seller"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenInboxCalls}
                    className="min-h-[40px] px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    title="Instant Business Chat"
                    aria-label="Chat with Seller"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
                    <span>Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAuraNegotiator({
                        title: store.productTitle,
                        sellerName: store.storeName,
                        priceUsd: store.priceUsd,
                      })
                    }
                    className="min-h-[40px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>Aura</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBoostStore(store)}
                    className="min-h-[40px] px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5 text-amber-700" />
                    <span>Boost</span>
                  </button>
                </div>
              </article>
            ))}
        </div>
      )}

      {/* 2. Global Factories & Zero-Investment Resellers */}
      {(activeSubTab === "factories" || activeSubTab === "resellers") && (
        <div className="space-y-4">
          {onOpenVipMembership && (
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-white border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-950 uppercase tracking-wide">
                      Verified VIP Partner Membership
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                      {formatMoney(19.99, currencyCode)}/mo
                    </span>
                    <span className="text-[11px] text-emerald-700 font-bold">
                      100% Free Signup Available for Everyone
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    For global factories &amp; wholesalers: Get Golden Crown Badge, #1 priority in 100+ languages, &amp; wholesale buyer trust.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenVipMembership}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
              >
                <Crown className="w-4 h-4 text-slate-950" />
                <span>Join VIP Partner</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredFactories.map((factory) => (
              <article
                key={factory.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col sm:flex-row"
              >
                <img
                  src={factory.imageUrl}
                  alt={factory.companyName}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="sm:w-48 h-48 sm:h-auto object-cover bg-slate-100 shrink-0"
                />
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900 inline-flex items-center gap-1">
                        {factory.verifiedByFounder !== false && (
                          <BadgeCheck className="w-4 h-4 text-emerald-600" />
                        )}
                        <span>{factory.city}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {factory.isVipPartner && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
                            <Crown className="w-3 h-3 text-amber-600" />
                            <span>VIP Partner</span>
                          </span>
                        )}
                        <span>{factory.deliveryDays}d DDP</span>
                      </div>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-950">
                      {factory.companyName}
                    </h3>
                  <p className="text-xs text-slate-600">{factory.specialty}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono-num">
                    <span className="font-bold text-slate-950">
                      Factory: {formatMoney(factory.unitPriceUsd, currencyCode)}
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Resell at: {formatMoney(factory.retailPriceUsd, currencyCode)}
                    </span>
                    <span className="text-slate-500">MOQ {factory.minOrderQty}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEscrow({
                        id: factory.id,
                        title: `${factory.specialty} (${
                          activeSubTab === "resellers" ? "Zero-Capital Drop" : "Factory Lot"
                        })`,
                        counterparty: factory.companyName,
                        unitPriceUsd: factory.unitPriceUsd,
                        defaultQty: activeSubTab === "resellers" ? 1 : factory.minOrderQty,
                        ctaLabel:
                          activeSubTab === "resellers"
                            ? "Resell with $0 Upfront"
                            : "Order Factory Direct",
                      })
                    }
                    className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    {activeSubTab === "resellers" ? "Resell Direct" : "Order Direct"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAuraNegotiator({
                        title: factory.specialty,
                        sellerName: factory.companyName,
                        priceUsd: factory.unitPriceUsd * factory.minOrderQty,
                      })
                    }
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>Aura Deal</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
          </div>
        </div>
      )}

      {/* 3. Daily Skilled & Unskilled Workers */}
      {activeSubTab === "workers" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWorkers.map((worker) => (
            <article
              key={worker.id}
              className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{worker.continent} · {worker.city}</span>
                  <span className="font-mono-num font-bold text-amber-700">★ {worker.rating.toFixed(1)}</span>
                </div>
                <h3 className="font-display text-base font-bold text-slate-950 flex items-center gap-1.5">
                  <span>{worker.name}</span>
                  {worker.verified && <BadgeCheck className="w-4 h-4 text-emerald-600" />}
                </h3>
                <p className="text-xs font-semibold text-blue-700">{worker.skill}</p>
                <p className="text-xs text-slate-500">
                  Languages: {worker.languages.join(" · ")} · {worker.jobsCompleted} jobs completed
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-slate-500 block">Daily Rate</span>
                  <span className="font-mono-num text-base font-extrabold text-slate-950">
                    {formatMoney(worker.dailyUsd, currencyCode)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onStartCall
                        ? onStartCall(false, `${worker.name} · ${worker.skill}`)
                        : onOpenInboxCalls()
                    }
                    className="min-h-[40px] w-10 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center cursor-pointer"
                    aria-label={`Audio interview ${worker.name}`}
                    title="1-Tap Voice Call"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartCall
                        ? onStartCall(true, `${worker.name} · ${worker.skill}`)
                        : onOpenInboxCalls()
                    }
                    className="min-h-[40px] px-3 rounded-xl bg-cyan-50 hover:bg-cyan-100 border border-cyan-300 text-cyan-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                    aria-label={`180+ Languages Live Video Interview with ${worker.name}`}
                    title="1-Tap 180+ Languages AI Video Interview"
                  >
                    <Video className="w-4 h-4 text-cyan-700" />
                    <span>180+ Live AI Interview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEscrow({
                        id: worker.id,
                        title: `Hire ${worker.name} — ${worker.skill} (1 Day)`,
                        counterparty: worker.name,
                        unitPriceUsd: worker.dailyUsd,
                        ctaLabel: "Hire Safe Escrow",
                      })
                    }
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Hire 1-Tap
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* 3-Tier Visual AI Photo Price Finder Modal */}
      {photoFinderOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Camera className="w-5 h-5 text-amber-400" />
                <div>
                  <h2 className="font-display text-lg font-bold">
                    3-Tier Visual AI Photo Price Finder
                  </h2>
                  <p className="text-xs text-slate-300">
                    Snap or upload any product photo to instantly classify wholesale &amp; retail prices across 3 global tiers
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPhotoFinderOpen(false);
                  setAnalyzedPhoto(null);
                }}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                aria-label="Close Photo Price Finder"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">
              {/* Photo Input / Uploader */}
              <div className="border-2 border-dashed border-slate-300 rounded-3xl p-6 text-center bg-slate-50 hover:bg-slate-100 transition-colors">
                <input
                  type="file"
                  id="visual-photo-upload"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        const resultUrl = reader.result as string;
                        setAnalyzedPhoto(resultUrl);
                        void runAiPhotoPriceAnalysis(resultUrl, file.type || "image/jpeg");
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <label
                  htmlFor="visual-photo-upload"
                  className="cursor-pointer flex flex-col items-center gap-3"
                >
                  {analyzedPhoto ? (
                    <div className="relative w-32 h-32 rounded-2xl overflow-hidden border-2 border-indigo-600 shadow-md">
                      <img
                        src={analyzedPhoto}
                        alt="Scanned product"
                        className="w-full h-full object-cover"
                      />
                      {isAiScanning && (
                        <div className="absolute inset-0 bg-indigo-900/70 flex items-center justify-center text-white text-xs font-bold animate-pulse">
                          AI Scanning...
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
                      <Camera className="w-7 h-7" />
                    </div>
                  )}
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">
                      {analyzedPhoto ? "Tap to Scan Another Photo" : "Snap a Photo or Upload Product Image"}
                    </span>
                    <span className="text-xs text-slate-500">
                      Supports direct phone camera capture &amp; gallery uploads (.jpg, .png, .webp)
                    </span>
                  </div>
                </label>
              </div>

              {aiPriceResult && (
                <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 block">
                      AI Detected Item
                    </span>
                    <strong className="text-sm font-extrabold text-slate-950 block">
                      {aiPriceResult.detectedItemName}
                    </strong>
                    <p className="text-xs text-slate-700 mt-0.5">{aiPriceResult.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab(aiPriceResult.recommendedCategory);
                      setPhotoFinderOpen(false);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Open Matched Category
                  </button>
                </div>
              )}

              {/* 3-Tier Results Breakdown Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-slate-950 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Visual Match Results (Sorted into 3 Transparent Tiers)</span>
                  </h3>
                  <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Zero Middleman Markup</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Tier 1: Lowest / Budget Price */}
                  <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/50 p-4 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-black uppercase tracking-wider">
                          1. Lowest / Budget Price
                        </span>
                        <span className="text-xs font-bold text-emerald-800">Best Bargain</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">
                        {aiPriceResult?.budgetNote ||
                          "Factory direct wholesale & clearance lots. Highest savings with standard bulk volume."}
                      </p>
                      <div className="pt-2 border-t border-emerald-200">
                        <span className="text-[11px] text-slate-500 block">Price Range</span>
                        <span className="font-mono-num text-xl font-extrabold text-emerald-900">
                          {formatMoney(aiPriceResult?.budgetMinUsd ?? 8, currencyCode)} –{" "}
                          {formatMoney(aiPriceResult?.budgetMaxUsd ?? 25, currencyCode)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPriceTier("budget");
                        setPhotoFinderOpen(false);
                      }}
                      className="w-full min-h-[38px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                    >
                      View Budget Listings
                    </button>
                  </div>

                  {/* Tier 2: Mid-Range / Standard Quality */}
                  <div className="rounded-2xl border-2 border-blue-300 bg-blue-50/50 p-4 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full bg-blue-600 text-white text-[11px] font-black uppercase tracking-wider">
                          2. Mid-Range Quality
                        </span>
                        <span className="text-xs font-bold text-blue-800">Most Popular</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">
                        {aiPriceResult?.standardNote ||
                          "Verified local shopkeepers & ready stock. Fast 24h domestic courier delivery & COD."}
                      </p>
                      <div className="pt-2 border-t border-blue-200">
                        <span className="text-[11px] text-slate-500 block">Price Range</span>
                        <span className="font-mono-num text-xl font-extrabold text-blue-950">
                          {formatMoney(aiPriceResult?.standardMinUsd ?? 28, currencyCode)} –{" "}
                          {formatMoney(aiPriceResult?.standardMaxUsd ?? 85, currencyCode)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPriceTier("standard");
                        setPhotoFinderOpen(false);
                      }}
                      className="w-full min-h-[38px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
                    >
                      View Mid-Range Listings
                    </button>
                  </div>

                  {/* Tier 3: Premium / Luxury Brand */}
                  <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/50 p-4 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[11px] font-black uppercase tracking-wider">
                          3. Premium / Luxury Brand
                        </span>
                        <span className="text-xs font-bold text-amber-900">VIP Top-Tier</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-snug">
                        {aiPriceResult?.premiumNote ||
                          "Artisan craftsmanship, certified original metals, luxury packaging, and Golden VIP Guarantee."}
                      </p>
                      <div className="pt-2 border-t border-amber-200">
                        <span className="text-[11px] text-slate-500 block">Price Range</span>
                        <span className="font-mono-num text-xl font-extrabold text-amber-950">
                          {formatMoney(aiPriceResult?.premiumMinUsd ?? 95, currencyCode)}+
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPriceTier("premium");
                        setPhotoFinderOpen(false);
                      }}
                      className="w-full min-h-[38px] rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold cursor-pointer"
                    >
                      View Premium Listings
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
