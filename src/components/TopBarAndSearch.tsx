import React, { useRef, useState } from "react";
import {
  Camera,
  Mic,
  MicOff,
  Search,
  Globe,
  Crown,
  Loader2,
  Coins,
  ShieldCheck,
  Wifi,
  UserCheck,
  ArrowRight,
} from "lucide-react";
import { GLOBAL_LANGUAGES, HubCategory } from "../data/tavisData";
import { WORLD_CURRENCIES, formatMoney } from "../data/currencies";
import { AdCampaign, UserProfile } from "../types/user";
import { PWAInstallBanner } from "./PWAInstallBanner";
import { getUiStrings } from "../data/i18n";

export type MainTab = "explore" | "live" | "trade";

export interface AiSearchResult {
  detectedLanguage: string;
  translatedQuery: string;
  recommendedCategory: HubCategory;
  suggestedPriceUsd: number;
  summary: string;
  keywords: string[];
}

interface TopBarAndSearchProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  targetLanguage: string;
  onChangeLanguage: (lang: string) => void;
  currencyCode: string;
  onChangeCurrency: (code: string) => void;
  lowDataMode: boolean;
  onToggleLowDataMode: () => void;
  coinBalance: number;
  escrowBalanceUsd: number;
  userProfile: UserProfile | null;
  topSearchAd: AdCampaign | null;
  onOpenCoinsVault: () => void;
  onOpenWallet: () => void;
  onOpenAuth: () => void;
  onOpenFounderPortal: () => void;
  onSearchApplied: (query: string, aiResult: AiSearchResult | null) => void;
  onSelectAdEscrow: (ad: AdCampaign) => void;
  onOpenVipMembership?: () => void;
  onOpenInbox: () => void;
}

export const TopBarAndSearch: React.FC<TopBarAndSearchProps> = ({
  activeTab,
  onChangeTab,
  targetLanguage,
  onChangeLanguage,
  currencyCode,
  onChangeCurrency,
  lowDataMode,
  onToggleLowDataMode,
  coinBalance,
  escrowBalanceUsd,
  userProfile,
  topSearchAd,
  onOpenCoinsVault,
  onOpenWallet,
  onOpenAuth,
  onOpenFounderPortal,
  onSearchApplied,
  onSelectAdEscrow,
  onOpenVipMembership,
  onOpenInbox,
}) => {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [aiResult, setAiResult] = useState<AiSearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const runAiSearch = async (payload: { query?: string; imageBase64?: string; mimeType?: string }) => {
    setSearchError(null);
    setIsSearching(true);
    try {
      const res = await fetch("/api/ai/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: payload.query ?? query,
          imageBase64: payload.imageBase64,
          mimeType: payload.mimeType,
          targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setAiResult(data as AiSearchResult);
      onSearchApplied(payload.query ?? query, data as AiSearchResult);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Could not complete AI search.");
      onSearchApplied(payload.query ?? query, null);
    } finally {
      setIsSearching(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setAiResult(null);
      onSearchApplied("", null);
      return;
    }
    void runAiSearch({ query: query.trim() });
  };

  const handlePhotoSnap = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      void runAiSearch({
        query: query.trim() || "Match this product photo globally",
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
    setSearchError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setSearchError("Microphone unavailable in this browser. Type or snap a photo.");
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
          setIsSearching(true);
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
            setQuery(cleanText);
            if (cleanText) {
              await runAiSearch({ query: cleanText });
            }
          } catch (err) {
            setSearchError(err instanceof Error ? err.message : "Voice search failed.");
          } finally {
            setIsSearching(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setSearchError("Microphone permission denied.");
    }
  };

  return (
    <div className="bg-white border-b border-slate-200">
      {/* Strict 3-Zone Top Header Bar */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Official TAVIS Logo & Wordmark */}
        <button
          type="button"
          onClick={() => onChangeTab("explore")}
          className="font-display text-xl font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2.5"
        >
          <img
            src="/tavis-logo.png"
            alt="TAVIS Official Logo"
            style={{ backgroundColor: "#5A0016" }}
            className="w-9 h-9 rounded-xl shadow-[0_2px_10px_rgba(90,0,22,0.45)] object-cover"
          />
          <span>TAVIS</span>
        </button>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onChangeTab("explore")}
            className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "explore" ? "text-slate-950 underline underline-offset-8 decoration-2" : ""
            }`}
          >
            Watch &amp; Explore
          </button>
          <button
            type="button"
            onClick={() => onChangeTab("live")}
            className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "live" ? "text-slate-950 underline underline-offset-8 decoration-2" : ""
            }`}
          >
            TAVIS Live
          </button>
          <button
            type="button"
            onClick={() => onChangeTab("trade")}
            className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "trade" ? "text-slate-950 underline underline-offset-8 decoration-2" : ""
            }`}
          >
            Trade Hub
          </button>
          <button
            type="button"
            onClick={onOpenCoinsVault}
            className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            TAVIS Coins
          </button>
          <button
            type="button"
            onClick={onOpenWallet}
            className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Safe Escrow
          </button>
          <button
            type="button"
            onClick={onOpenInbox}
            className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-bold inline-flex items-center gap-1 text-blue-700"
          >
            <span>Inbox</span>
            <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px]">New</span>
          </button>
        </nav>

        {/* Zone 3: Install App & Primary Executive Action (Founder Portal) */}
        <div className="shrink-0 flex items-center gap-2">
          <PWAInstallBanner variant="compact" label={getUiStrings(targetLanguage).installApp} />
          <button
            type="button"
            onClick={onOpenFounderPortal}
            style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
            className="min-h-[40px] px-4 py-2 rounded-xl hover:opacity-90 text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Crown className="w-4 h-4 text-white" />
            <span>Founder Portal</span>
          </button>
        </div>
      </header>

      {/* Workspace Control Deck & Prominent Snap Photo or Speak AI Search Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-4 pt-2 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 border border-slate-200 rounded-xl px-2.5 py-1.5 bg-slate-50">
              <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <select
                aria-label="Auto-Translate Language"
                value={targetLanguage}
                onChange={(e) => onChangeLanguage(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none max-w-[140px]"
              >
                {GLOBAL_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Global Currency"
              value={currencyCode}
              onChange={(e) => onChangeCurrency(e.target.value)}
              className="border border-slate-200 rounded-xl px-2.5 py-1.5 bg-slate-50 text-xs font-mono-num font-semibold text-slate-900 focus:outline-none max-w-[160px]"
            >
              {WORLD_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.countryHint}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onToggleLowDataMode}
              className={`min-h-[34px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                lowDataMode
                  ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>{lowDataMode ? "Lite 2G/3G On" : "Lite Mode"}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenCoinsVault}
              className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[#5A0016]/8 border border-[#5A0016]/25 text-[#5A0016] text-xs font-mono-num font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5 text-[#5A0016]" />
              <span>{coinBalance.toLocaleString()} Coins</span>
            </button>

            <button
              type="button"
              onClick={onOpenWallet}
              className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-mono-num font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{formatMoney(escrowBalanceUsd, currencyCode)}</span>
            </button>

            {userProfile?.isVipPartner ? (
              <span
                style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
                className="min-h-[34px] px-2.5 py-1.5 rounded-xl border border-[#5A0016] text-xs font-extrabold inline-flex items-center gap-1"
              >
                <Crown className="w-3.5 h-3.5 text-white" />
                <span className="hidden sm:inline">VIP Partner</span>
              </span>
            ) : onOpenVipMembership && (
              <button
                type="button"
                onClick={onOpenVipMembership}
                style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
                className="min-h-[34px] px-2.5 py-1.5 rounded-xl hover:opacity-90 border border-[#5A0016] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                title="Optional $19.99/mo Verified VIP Partner Membership for Factories & Brands"
              >
                <Crown className="w-3.5 h-3.5 text-white" />
                <span className="hidden sm:inline">VIP Partner</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[34px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span className="truncate max-w-[130px]">
                {userProfile ? userProfile.displayName : "Join / Sign In"}
              </span>
            </button>
          </div>
        </div>

        {/* Snap Photo or Speak AI Search Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-slate-50 border border-slate-200"
        >
          <div className="flex-1 flex items-center gap-2 px-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Snap photo or speak/type in Urdu, Arabic, Chinese, English... (AI auto-translates to ${targetLanguage})`}
              className="w-full bg-transparent text-sm text-slate-950 placeholder:text-slate-500 py-1.5 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 justify-end">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSnap}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-4 h-4 text-blue-600" />
              <span>Snap Photo</span>
            </button>

            <button
              type="button"
              onClick={handleVoiceToggle}
              className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isRecording
                  ? "bg-rose-600 text-white"
                  : "bg-white hover:bg-slate-100 border border-slate-200 text-slate-800"
              }`}
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-blue-600" />}
              <span>{isRecording ? "Stop" : "Speak"}</span>
            </button>

            <button
              type="submit"
              disabled={isSearching}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>AI Match</span>}
            </button>
          </div>
        </form>

        {searchError && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {searchError}
          </p>
        )}

        {aiResult && (
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-blue-950">
                <span>Detected: {aiResult.detectedLanguage}</span>
                <span aria-hidden="true">·</span>
                <span>Target: {aiResult.translatedQuery}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  Est. {formatMoney(aiResult.suggestedPriceUsd, currencyCode)}
                </span>
              </div>
              <p className="text-slate-700">{aiResult.summary}</p>
            </div>
            <button
              type="button"
              onClick={() => onChangeTab("trade")}
              className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span>Open {aiResult.recommendedCategory}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Top Search Placement Sponsored Strip */}
        {topSearchAd && (
          <div className="p-3 rounded-2xl bg-[#5A0016]/5 border border-[#5A0016]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <span className="font-semibold text-[#5A0016]">
                Sponsored Search · {topSearchAd.businessName} · {topSearchAd.targetContinent}
              </span>
              <p className="text-slate-900 font-medium mt-0.5 truncate">{topSearchAd.headline}</p>
            </div>
            <button
              type="button"
              onClick={() => onSelectAdEscrow(topSearchAd)}
              style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl hover:opacity-90 font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {topSearchAd.ctaLabel} · {formatMoney(topSearchAd.priceUsd, currencyCode)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
