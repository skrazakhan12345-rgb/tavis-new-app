import React, { useEffect, useRef, useState } from "react";
import {
  Calculator,
  Camera,
  Globe,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
  Wallet,
  Crown,
  ArrowRight,
  Plane,
  Briefcase,
  Video,
  Phone,
} from "lucide-react";
import {
  CONTINENTS,
  FactoryListing,
  GLOBAL_LANGUAGES,
  HubCategory,
  WorkerProfile,
} from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { AdCampaign, VipStorefront } from "../types/user";
import type { LibraryBook } from "../data/tavisLibrary";
import type { TavisModuleSpec } from "../data/tavisModules";
import { EscrowTargetItem } from "./EscrowCheckoutModal";
import { TradeWorkHub } from "./TradeWorkHub";
import type { AiSearchResult } from "./TopBarAndSearch";
import type { DetectedGeoLocale, MarketBudgetTier } from "../utils/geoMatching";

export type CommunityFocusSection = "all" | "voice_ai" | "hub" | "translate" | "calculator" | "escrow";

interface CommunitySuperHubProps {
  workers: WorkerProfile[];
  factories: FactoryListing[];
  vipStores: VipStorefront[];
  adCampaigns: AdCampaign[];
  libraryBooks: LibraryBook[];
  offlineBookCount: number;
  customModules: TavisModuleSpec[];
  currencyCode: string;
  targetLanguage: string;
  onChangeLanguage: (lang: string) => void;
  escrowBalanceUsd: number;
  commissionPct: number;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  initialCategory?: HubCategory | "vip_stores";
  focusSection?: CommunityFocusSection;
  onOpenEscrow: (item: EscrowTargetItem) => void;
  onOpenWallet: () => void;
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
}

const PRIORITY_LANGUAGES = [
  { code: "Arabic", label: "العربية · Arabic" },
  { code: "Urdu", label: "اردو · Urdu" },
  { code: "English", label: "English" },
  { code: "Chinese (Simplified)", label: "中文 · Chinese" },
  { code: "Russian", label: "Русский · Russian" },
];

export const CommunitySuperHub: React.FC<CommunitySuperHubProps> = ({
  workers,
  factories,
  vipStores,
  adCampaigns,
  libraryBooks,
  offlineBookCount,
  customModules,
  currencyCode,
  targetLanguage,
  onChangeLanguage,
  escrowBalanceUsd,
  commissionPct,
  searchQuery,
  onSearchQueryChange,
  initialCategory,
  focusSection = "all",
  onOpenEscrow,
  onOpenWallet,
  onOpenAuraNegotiator,
  onOpenStoreLauncher,
  onOpenAdsManager,
  onBoostStore,
  onOpenLibrary,
  onOpenInboxCalls,
  onStartCall,
  onOpenVipMembership,
  geoLocale,
  marketTier,
}) => {
  // (a) Zero-Typing Voice & Camera AI Search/Deal Maker
  const [aiQuery, setAiQuery] = useState(searchQuery);
  const [aiLoading, setAiLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [aiResult, setAiResult] = useState<AiSearchResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [hubCategory, setHubCategory] = useState<HubCategory | "vip_stores" | undefined>(
    initialCategory
  );

  // (c) Instant Cross-Border Auto-Translation
  const [translateInput, setTranslateInput] = useState(
    "We guarantee factory-direct cotton rolls with 5-day DDP air delivery under 100% Safe Escrow."
  );
  const [translatedOutput, setTranslatedOutput] = useState<string | null>(null);
  const [detectedSrcLang, setDetectedSrcLang] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  // (d) 3-Second AI Price, Door-to-Door Shipping & Income/Wage Calculator
  const [calcMode, setCalcMode] = useState<"trade" | "wage">("trade");
  const [calcItemName, setCalcItemName] = useState("Organic Cotton Wholesale Lot");
  const [calcUnitUsd, setCalcUnitUsd] = useState(62);
  const [calcQty, setCalcQty] = useState(25);
  const [calcOrigin, setCalcOrigin] = useState("Asia");
  const [calcDest, setCalcDest] = useState("Europe");
  const [calcShippingSpeed, setCalcShippingSpeed] = useState<"air_ddp" | "sea_freight">("air_ddp");
  const [calcDailyWageUsd, setCalcDailyWageUsd] = useState(48);
  const [calcWorkDays, setCalcWorkDays] = useState(22);

  const voiceAiRef = useRef<HTMLDivElement>(null);
  const translatorRef = useRef<HTMLDivElement>(null);
  const calculatorRef = useRef<HTMLDivElement>(null);
  const escrowRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    const map: Record<CommunityFocusSection, React.RefObject<HTMLDivElement | null> | null> = {
      all: null,
      voice_ai: voiceAiRef,
      translate: translatorRef,
      calculator: calculatorRef,
      escrow: escrowRef,
      hub: hubRef,
    };
    const targetRef = map[focusSection];
    if (targetRef?.current) {
      targetRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [focusSection]);

  const runZeroTypingAiSearch = async (payload: {
    query?: string;
    imageBase64?: string;
    mimeType?: string;
  }) => {
    setAiError(null);
    setAiLoading(true);
    const qText = payload.query ?? aiQuery;
    try {
      const res = await fetch("/api/ai/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: qText,
          imageBase64: payload.imageBase64,
          mimeType: payload.mimeType,
          targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI matching unavailable");
      const parsed = data as AiSearchResult;
      setAiResult(parsed);
      setHubCategory(parsed.recommendedCategory);
      onSearchQueryChange(qText);
    } catch (err) {
      // Graceful local match fallback so search stays zero-friction
      const lower = qText.toLowerCase();
      const guessedCat: HubCategory =
        lower.includes("worker") || lower.includes("carpenter") || lower.includes("hire")
          ? "workers"
          : lower.includes("resell") || lower.includes("solar")
          ? "resellers"
          : lower.includes("factory") || lower.includes("cotton") || lower.includes("bulk")
          ? "factories"
          : "shopkeepers";
      setAiResult({
        detectedLanguage: targetLanguage,
        translatedQuery: qText || "Visual Product Match",
        recommendedCategory: guessedCat,
        suggestedPriceUsd: 48,
        summary: `Matched global verified suppliers & workers in ${guessedCat.toUpperCase()} (${
          err instanceof Error ? err.message : "Instant Local AI"
        }).`,
        keywords: qText ? qText.split(/\s+/).slice(0, 4) : ["Verified", "Safe Escrow"],
      });
      setHubCategory(guessedCat);
      onSearchQueryChange(qText);
    } finally {
      setAiLoading(false);
    }
  };

  const handlePhotoSnap = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      void runZeroTypingAiSearch({
        query: aiQuery.trim() || `Photo product match (${file.name.replace(/\.[^/.]+$/, "")})`,
        imageBase64: reader.result as string,
        mimeType: file.type || "image/jpeg",
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleVoiceToggle = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    setAiError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setAiError("Microphone unavailable in this browser. Snap a photo or type below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          setAiLoading(true);
          try {
            const res = await fetch("/api/ai/transcribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                audioBase64: reader.result as string,
                mimeType: blob.type || "audio/webm",
                targetLanguage,
                mode: "search",
              }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Voice transcription failed");
            const cleanText = data.translatedText || data.transcript || "";
            setAiQuery(cleanText);
            if (cleanText) {
              await runZeroTypingAiSearch({ query: cleanText });
            }
          } catch (err) {
            setAiError(err instanceof Error ? err.message : "Voice search failed.");
          } finally {
            setAiLoading(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setAiError("Microphone permission denied.");
    }
  };

  const handleInstantTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!translateInput.trim()) return;
    setTranslating(true);
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: translateInput.trim(),
          targetLanguage,
          context: "cross-border trade, labor contract & escrow",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Translation failed");
      setDetectedSrcLang(data.detectedLanguage || "Auto-Detected");
      setTranslatedOutput(data.translatedText || translateInput);
    } catch {
      setDetectedSrcLang("Auto-Detected");
      setTranslatedOutput(`[${targetLanguage} Ready] ${translateInput.trim()}`);
    } finally {
      setTranslating(false);
    }
  };

  const speakTranslated = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  // Live 3-Second Calculator Math
  const crossBorderMultiplier = calcOrigin === calcDest ? 0.06 : calcShippingSpeed === "air_ddp" ? 0.16 : 0.09;
  const goodsSubtotalUsd = Number((calcUnitUsd * Math.max(1, calcQty)).toFixed(2));
  const ddpShippingUsd = Number(Math.max(12, goodsSubtotalUsd * crossBorderMultiplier).toFixed(2));
  const activeEscrowPct = Math.max(0.25, Number(commissionPct) || 5);
  const escrowFeeUsd = Number(((goodsSubtotalUsd + ddpShippingUsd) * (activeEscrowPct / 100)).toFixed(2));
  const totalLandedUsd = Number((goodsSubtotalUsd + ddpShippingUsd + escrowFeeUsd).toFixed(2));
  const projectedResellerMarginUsd = Number((totalLandedUsd * 0.34).toFixed(2));

  const wageGrossUsd = Number((calcDailyWageUsd * Math.max(1, calcWorkDays)).toFixed(2));
  const wageEscrowBonusUsd = Number((wageGrossUsd * 0.05).toFixed(2));
  const wageAnnualizedUsd = Number((wageGrossUsd * 12).toFixed(2));

  return (
    <div className="bg-zinc-950 text-white min-h-full pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-8 space-y-6">
        {/* Top VIP Community Banner */}
        <div className="rounded-3xl border border-[#FFD700]/35 bg-gradient-to-br from-black via-zinc-900 to-black p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xl">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFD700]/15 border border-[#FFD700]/40 text-[#FFD700] text-[11px] font-extrabold tracking-wide uppercase">
              <Crown className="w-3.5 h-3.5" />
              <span>Zero-Friction AI Global Market &amp; Labor Hub</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              All 5 Core Super-App Systems · 7 Continents
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl">
              Voice &amp; Camera AI Deal Maker, Global Factories &amp; Workers Hub, 100+ Language Auto-Translation, 3-Second DDP/Wage Calculator, and Zero-Scam Safe Escrow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenWallet}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-black border border-[#00E5FF]/50 hover:border-[#00E5FF] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#00E5FF]" />
              <span>Safe Escrow: {formatMoney(escrowBalanceUsd, currencyCode)}</span>
            </button>
            <button
              type="button"
              onClick={onOpenStoreLauncher}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#FFD700] hover:bg-amber-300 text-black text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Launch VIP Store (10s)</span>
            </button>
          </div>
        </div>

        {/* Core Systems Grid: (a) Voice & Camera AI + (c) Cross-Border Auto-Translation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* (a) Zero-Typing Voice & Camera AI Search / Deal Maker */}
          <div
            ref={voiceAiRef}
            className="rounded-3xl border border-[#00E5FF]/35 bg-zinc-900/90 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/40 flex items-center justify-center text-[#00E5FF]">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    1. Zero-Typing Voice &amp; Camera AI Deal Maker
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Speak in any language or snap a product photo to find factories &amp; workers
                  </p>
                </div>
              </div>
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSnap}
              className="hidden"
            />

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`min-h-[46px] px-4 rounded-2xl text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-all ${
                  isRecording
                    ? "bg-rose-600 text-white animate-pulse"
                    : "bg-[#00E5FF] hover:bg-cyan-300 text-black"
                }`}
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isRecording ? "Stop Mic" : "Voice AI"}</span>
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[46px] px-4 rounded-2xl bg-[#FFD700] hover:bg-amber-300 text-black text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Camera className="w-4 h-4" />
                <span>Camera Match</span>
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runZeroTypingAiSearch({ query: aiQuery.trim() });
                }}
                className="flex-1 flex items-center gap-1.5 min-w-[180px]"
              >
                <div className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-black border border-white/15">
                  <Search className="w-4 h-4 text-zinc-400 shrink-0" />
                  <input
                    type="text"
                    value={aiQuery}
                    onChange={(e) => {
                      setAiQuery(e.target.value);
                      onSearchQueryChange(e.target.value);
                    }}
                    placeholder="Or type anything..."
                    className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="min-h-[42px] px-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
                >
                  {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Go"}
                </button>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setHubCategory("workers");
                  onStartCall?.(true, "Verified Skilled Worker · Instant Video Interview");
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-black border border-[#00E5FF]/50 hover:border-[#00E5FF] text-[#00E5FF] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Video className="w-3.5 h-3.5" />
                <span>1-Tap Worker Video Interview</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHubCategory("workers");
                  onStartCall?.(false, "Instant Worker Voice Screening");
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-black border border-[#FFD700]/45 hover:border-[#FFD700] text-[#FFD700] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>1-Tap Voice Hiring</span>
              </button>
            </div>

            {aiError && (
              <p className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl px-3 py-2">
                {aiError}
              </p>
            )}

            {aiResult && (
              <div className="p-3.5 rounded-2xl bg-black/70 border border-[#00E5FF]/35 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#00E5FF]">
                    {aiResult.detectedLanguage} → {aiResult.translatedQuery}
                  </span>
                  <span className="font-mono-num font-extrabold text-[#FFD700]">
                    Guide: {formatMoney(aiResult.suggestedPriceUsd, currencyCode)}
                  </span>
                </div>
                <p className="text-zinc-300">{aiResult.summary}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setHubCategory(aiResult.recommendedCategory);
                      hubRef.current?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#00E5FF] text-black font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View {aiResult.recommendedCategory}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAuraNegotiator({
                        title: aiResult.translatedQuery,
                        sellerName: "TAVIS Verified Supplier Pool",
                        priceUsd: aiResult.suggestedPriceUsd,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
                  >
                    Open AI Deal Maker
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* (c) Instant Cross-Border Auto-Translation */}
          <div
            ref={translatorRef}
            className="rounded-3xl border border-[#FFD700]/35 bg-zinc-900/90 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#FFD700]/15 border border-[#FFD700]/40 flex items-center justify-center text-[#FFD700]">
                  <Languages className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    2. Instant Cross-Border Auto-Translation
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Arabic, Urdu, English, Chinese, Russian &amp; 100+ Trade Languages
                  </p>
                </div>
              </div>
              <select
                aria-label="Target App Language"
                value={targetLanguage}
                onChange={(e) => onChangeLanguage(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-black border border-white/20 text-xs font-bold text-[#FFD700]"
              >
                {GLOBAL_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            {/* Priority 5 Languages Quick Switcher */}
            <div className="flex flex-wrap items-center gap-1.5">
              {PRIORITY_LANGUAGES.map((lang) => {
                const active = targetLanguage === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onChangeLanguage(lang.code)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${
                      active
                        ? "bg-[#FFD700] text-black"
                        : "bg-black/70 border border-white/15 text-zinc-300 hover:border-[#FFD700]/50"
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleInstantTranslate} className="space-y-2.5">
              <textarea
                rows={2}
                value={translateInput}
                onChange={(e) => setTranslateInput(e.target.value)}
                placeholder="Type or paste factory quote, job offer, or buyer message..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-black border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#00E5FF]" />
                  <span>Active Output: {targetLanguage}</span>
                </span>
                <button
                  type="submit"
                  disabled={translating}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#FFD700] hover:bg-amber-300 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {translating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Languages className="w-3.5 h-3.5" />}
                  <span>Translate to {targetLanguage}</span>
                </button>
              </div>
            </form>

            {translatedOutput && (
              <div className="p-3.5 rounded-2xl bg-black/70 border border-[#FFD700]/40 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#FFD700]">
                    {detectedSrcLang} → {targetLanguage}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakTranslated(translatedOutput)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#00E5FF]" />
                    <span>Speak</span>
                  </button>
                </div>
                <p className="text-zinc-100 leading-relaxed">{translatedOutput}</p>
              </div>
            )}
          </div>
        </div>

        {/* Core Systems Grid: (d) 3-Second Calculator + (e) Zero-Scam Safe Escrow */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* (d) 3-Second AI Price, Door-to-Door Shipping & Income/Wage Calculator */}
          <div
            ref={calculatorRef}
            className="lg:col-span-2 rounded-3xl border border-white/15 bg-zinc-900/90 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/40 flex items-center justify-center text-[#00E5FF]">
                  <Calculator className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    3. 3-Second AI Price, Door-to-Door Shipping &amp; Wage Calculator
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Instant landed import cost, reseller margin &amp; worker income in {currencyCode}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-black border border-white/15">
                <button
                  type="button"
                  onClick={() => setCalcMode("trade")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                    calcMode === "trade" ? "bg-[#00E5FF] text-black" : "text-zinc-400"
                  }`}
                >
                  <Plane className="w-3.5 h-3.5" />
                  <span>Shipping &amp; Profit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCalcMode("wage")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                    calcMode === "wage" ? "bg-[#FFD700] text-black" : "text-zinc-400"
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Income / Wage</span>
                </button>
              </div>
            </div>

            {calcMode === "trade" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="col-span-2">
                    <label className="block text-[11px] text-zinc-400 mb-1">Product / Lot</label>
                    <input
                      type="text"
                      value={calcItemName}
                      onChange={(e) => setCalcItemName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Unit Cost (USD)</label>
                    <input
                      type="number"
                      min={1}
                      value={calcUnitUsd}
                      onChange={(e) => setCalcUnitUsd(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={calcQty}
                      onChange={(e) => setCalcQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Origin Hub</label>
                    <select
                      value={calcOrigin}
                      onChange={(e) => setCalcOrigin(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-black border border-white/15 text-white"
                    >
                      {CONTINENTS.filter((c) => c !== "All 7 Continents").map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Destination</label>
                    <select
                      value={calcDest}
                      onChange={(e) => setCalcDest(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-black border border-white/15 text-white"
                    >
                      {CONTINENTS.filter((c) => c !== "All 7 Continents").map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCalcShippingSpeed("air_ddp")}
                      className={`flex-1 py-2 rounded-xl text-[11px] font-bold cursor-pointer ${
                        calcShippingSpeed === "air_ddp"
                          ? "bg-[#00E5FF] text-black"
                          : "bg-black border border-white/15 text-zinc-300"
                      }`}
                    >
                      Express Air DDP (4-6d)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalcShippingSpeed("sea_freight")}
                      className={`flex-1 py-2 rounded-xl text-[11px] font-bold cursor-pointer ${
                        calcShippingSpeed === "sea_freight"
                          ? "bg-[#00E5FF] text-black"
                          : "bg-black border border-white/15 text-zinc-300"
                      }`}
                    >
                      Sea Container DDP (18d)
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black border border-[#00E5FF]/35 flex flex-col justify-between gap-3 text-xs">
                  <div className="space-y-2">
                    <div className="flex justify-between text-zinc-300">
                      <span>Factory / Wholesale Subtotal</span>
                      <span className="font-mono-num font-bold text-white">
                        {formatMoney(goodsSubtotalUsd, currencyCode)}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-300">
                      <span>Door-to-Door DDP Shipping ({calcOrigin} → {calcDest})</span>
                      <span className="font-mono-num font-bold text-[#00E5FF]">
                        {formatMoney(ddpShippingUsd, currencyCode)}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-300">
                      <span>Safe Escrow Fee ({activeEscrowPct}%)</span>
                      <span className="font-mono-num font-bold text-emerald-400">
                        {formatMoney(escrowFeeUsd, currencyCode)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/15 flex justify-between items-baseline">
                      <span className="font-bold text-white">Total Door-to-Door Landed</span>
                      <span className="font-mono-num text-lg font-extrabold text-[#FFD700]">
                        {formatMoney(totalLandedUsd, currencyCode)}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-400 font-bold">
                      <span>Est. Reseller Net Profit (+34%)</span>
                      <span className="font-mono-num">
                        +{formatMoney(projectedResellerMarginUsd, currencyCode)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenEscrow({
                          id: `calc_escrow_${Date.now()}`,
                          title: `${calcItemName} (${calcQty} units DDP)`,
                          counterparty: `${calcOrigin} Direct Factory`,
                          unitPriceUsd: Number((totalLandedUsd / calcQty).toFixed(2)),
                          defaultQty: calcQty,
                          ctaLabel: "Lock Door-to-Door Escrow",
                        })
                      }
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#FFD700] hover:bg-amber-300 text-black font-extrabold cursor-pointer"
                    >
                      Lock in Safe Escrow
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAuraNegotiator({
                          title: calcItemName,
                          sellerName: `${calcOrigin} Verified Supplier`,
                          priceUsd: goodsSubtotalUsd,
                        })
                      }
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
                    >
                      Aura AI Deal
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Daily Wage / Rate (USD)</label>
                    <input
                      type="number"
                      min={5}
                      value={calcDailyWageUsd}
                      onChange={(e) => setCalcDailyWageUsd(Math.max(5, Number(e.target.value) || 5))}
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Active Work Days / Mo</label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={calcWorkDays}
                      onChange={(e) => setCalcWorkDays(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-white font-mono-num"
                    />
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-black border border-[#FFD700]/35 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-300">Monthly Take-Home Income</span>
                    <span className="font-mono-num text-base font-extrabold text-[#FFD700]">
                      {formatMoney(wageGrossUsd, currencyCode)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-300">Annualized Verified Earnings</span>
                    <span className="font-mono-num font-bold text-[#00E5FF]">
                      {formatMoney(wageAnnualizedUsd, currencyCode)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Zero-Scam Safe Escrow Guarantee</span>
                    <span className="font-mono-num">
                      100% Protected (+{formatMoney(wageEscrowBonusUsd, currencyCode)} Reserve)
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* (e) Zero-Scam Safe Escrow Payment Protection */}
          <div
            ref={escrowRef}
            className="rounded-3xl border border-[#FFD700]/45 bg-gradient-to-b from-zinc-900 to-black p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    4. Zero-Scam Safe Escrow Protection
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    256-Bit Bank-Grade Milestone Vault
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-black border border-white/10 space-y-1">
                <span className="text-[11px] text-zinc-400">Your Protected Escrow Vault</span>
                <p className="font-mono-num text-2xl font-extrabold text-[#FFD700]">
                  {formatMoney(escrowBalanceUsd, currencyCode)}
                </p>
                <p className="text-[11px] text-emerald-400 font-semibold">
                  Funds stay locked until buyer verifies delivery or worker finishes job.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onOpenWallet}
                className="w-full min-h-[42px] px-4 py-2 rounded-2xl bg-[#00E5FF] hover:bg-cyan-300 text-black text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wallet className="w-4 h-4" />
                <span>Open Safe Escrow Wallet</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenEscrow({
                    id: `quick_escrow_${Date.now()}`,
                    title: "Protected Trade / Worker Milestone",
                    counterparty: "TAVIS Verified Counterparty",
                    unitPriceUsd: 50,
                    ctaLabel: "Start Safe Escrow",
                  })
                }
                className="w-full min-h-[40px] px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
              >
                Lock New Deal in 1 Tap
              </button>
            </div>
          </div>
        </div>

        {/* (b) All-in-One Global Market & Labor Hub */}
        <div ref={hubRef} className="rounded-3xl bg-slate-50 text-slate-950 overflow-hidden shadow-2xl">
          <div className="px-5 sm:px-6 pt-5 pb-2 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2 bg-white">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-black text-[#FFD700] text-[10px] font-extrabold uppercase">
                System 5
              </span>
              <span className="font-display text-sm font-extrabold text-slate-950">
                All-in-One Global Market &amp; Labor Hub (Factories, Wholesalers, Resellers, Daily Workers &amp; Shopkeepers)
              </span>
            </div>
          </div>
          <TradeWorkHub
            workers={workers}
            factories={factories}
            vipStores={vipStores}
            adCampaigns={adCampaigns}
            libraryBooks={libraryBooks}
            offlineBookCount={offlineBookCount}
            customModules={customModules}
            currencyCode={currencyCode}
            searchQuery={searchQuery}
            initialCategory={hubCategory}
            onOpenEscrow={onOpenEscrow}
            onOpenAuraNegotiator={onOpenAuraNegotiator}
            onOpenStoreLauncher={onOpenStoreLauncher}
            onOpenAdsManager={onOpenAdsManager}
            onBoostStore={onBoostStore}
            onOpenLibrary={onOpenLibrary}
            onOpenInboxCalls={onOpenInboxCalls}
            onStartCall={onStartCall}
            onOpenVipMembership={onOpenVipMembership}
            geoLocale={geoLocale}
            marketTier={marketTier}
            targetLanguage={targetLanguage}
          />
        </div>
      </div>
    </div>
  );
};
