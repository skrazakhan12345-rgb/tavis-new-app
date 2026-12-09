import React, { useState, useRef } from "react";
import {
  X,
  Mic,
  MicOff,
  Store,
  Sparkles,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Crown,
} from "lucide-react";
import { CONTINENTS, HubCategory } from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { VipStorefront } from "../types/user";
import { LOCAL_ASSETS } from "../assets/localAssets";
import { LiveCameraCaptureBox } from "./LiveCameraCaptureBox";

interface VipStoreLauncherModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetLanguage: string;
  currencyCode: string;
  commissionPct: number;
  ownerId: string;
  defaultContinent: string;
  onLaunchStore: (store: VipStorefront, addGoldenBanner: boolean) => Promise<void>;
}

const CATEGORY_ASSET_MAP: Record<HubCategory, string> = {
  factories: LOCAL_ASSETS.videoFactoryTextilesB,
  shopkeepers: LOCAL_ASSETS.videoElectronicsWarehouseB,
  resellers: LOCAL_ASSETS.videoArtisanCeramicsB,
  workers: LOCAL_ASSETS.videoCraftsmanSolarB,
};

export const VipStoreLauncherModal: React.FC<VipStoreLauncherModalProps> = ({
  isOpen,
  onClose,
  targetLanguage,
  currencyCode,
  commissionPct,
  ownerId,
  defaultContinent,
  onLaunchStore,
}) => {
  const [prompt, setPrompt] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState("image/jpeg");
  const [liveCameraVerified, setLiveCameraVerified] = useState(false);
  const [liveCameraProofUrl, setLiveCameraProofUrl] = useState<string>("");
  const [physicalStockVerifiedAt, setPhysicalStockVerifiedAt] = useState<string>("");
  const [isRecording, setIsRecording] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Generated Draft Fields
  const [storeName, setStoreName] = useState("");
  const [tagline, setTagline] = useState("");
  const [productTitle, setProductTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<HubCategory>("shopkeepers");
  const [priceUsd, setPriceUsd] = useState(49);
  const [wholesalePriceUsd, setWholesalePriceUsd] = useState(32);
  const [continent, setContinent] = useState(defaultContinent || "Asia");
  const [city, setCity] = useState("Karachi & Dubai Direct");
  const [stockQty, setStockQty] = useState(50);
  const [sevenLanguageSummary, setSevenLanguageSummary] = useState("");
  const [bilingualContract, setBilingualContract] = useState("");
  const [addGoldenBanner, setAddGoldenBanner] = useState(false);
  const [draftReady, setDraftReady] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  if (!isOpen) return null;

  const handleToggleVoice = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("Microphone unavailable in this browser. Type or snap a photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = async () => {
          setIsGenerating(true);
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
            if (!res.ok) throw new Error(data.error || "Voice transcription failed");
            setPrompt(data.transcript);
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Voice capture failed.");
          } finally {
            setIsGenerating(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMsg("Microphone permission declined. Describe your product or snap a photo.");
    }
  };

  const handleGenerateStore = async (overridePrompt?: string) => {
    const activePrompt = (overridePrompt ?? prompt).trim();
    if (!activePrompt && !photoPreview) {
      setErrorMsg("Snap a product photo or describe/speak what you want to sell.");
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/store-launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: activePrompt,
          imageBase64: photoPreview ?? undefined,
          mimeType: photoMime,
          targetLanguage,
          continent,
          city,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI Store Builder failed.");

      setStoreName(String(data.storeName || "2050 Direct Storefront").slice(0, 96));
      setTagline(String(data.tagline || "Direct Global Trade & Instant Safe Escrow").slice(0, 150));
      setProductTitle(String(data.productTitle || activePrompt).slice(0, 130));
      setDescription(
        String(data.localizedDescription || "Auto-localized across 180+ languages.").slice(0, 380)
      );
      const validCats: HubCategory[] = ["factories", "shopkeepers", "resellers", "workers"];
      setCategory(validCats.includes(data.category) ? data.category : "shopkeepers");
      setPriceUsd(Math.max(1, Number(data.suggestedPriceUsd) || 39));
      setWholesalePriceUsd(Math.max(1, Number(data.wholesalePriceUsd) || 26));
      setStockQty(Math.max(1, Number(data.suggestedStockQty) || 50));
      setSevenLanguageSummary(
        String(data.sevenLanguageSummary || "").slice(0, 600)
      );
      setBilingualContract(
        String(
          data.bilingualContract ||
            `TAVIS Safe Escrow Contract (5% Protection): Buyer & seller confirm authentic ${String(
              data.productTitle || activePrompt
            )} stock. Auto-release after 72h inspection.`
        ).slice(0, 800)
      );
      setDraftReady(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not generate VIP storefront.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublishStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !productTitle.trim()) return;
    if (!liveCameraVerified) {
      setErrorMsg(
        "Anti-Fake Reality Lock: Please capture unfiltered physical stock using the in-app Live Camera before launching."
      );
      return;
    }
    setIsPublishing(true);
    try {
      const safeImageUrl =
        liveCameraProofUrl.startsWith("http")
          ? liveCameraProofUrl.slice(0, 580)
          : CATEGORY_ASSET_MAP[category];
      const newStore: VipStorefront = {
        id: `vip_${Date.now()}`,
        ownerId,
        storeName: storeName.trim().slice(0, 100),
        tagline: tagline.trim().slice(0, 160),
        productTitle: productTitle.trim().slice(0, 140),
        description: description.trim().slice(0, 400),
        priceUsd: Math.max(1, Number(priceUsd) || 25),
        wholesalePriceUsd: Math.max(1, Number(wholesalePriceUsd) || 18),
        stockQty: Math.max(1, Number(stockQty) || 50),
        bilingualContract: bilingualContract.trim().slice(0, 800) || undefined,
        sevenLanguageSummary: sevenLanguageSummary.trim().slice(0, 600) || undefined,
        continent,
        city: city.trim().slice(0, 80) || "Global Hub",
        category,
        imageUrl: safeImageUrl,
        isGoldenBanner: addGoldenBanner,
        verifiedByFounder: false,
        boostCoinsSpent: 0,
        liveCameraVerified: true,
        liveCameraProofUrl: liveCameraProofUrl.slice(0, 580),
        physicalStockVerifiedAt,
        trustScorePct: 99,
        ratingStars: 4.9,
      };
      await onLaunchStore(newStore, addGoldenBanner);
      onClose();
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-gradient-to-r from-slate-950 via-blue-950 to-slate-950 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight">
                Auto-Cash VIP Storefront Builder
              </h2>
              <p className="text-xs text-sky-200">
                Snap a photo or speak — launch a 2050 global store in 10 seconds ({commissionPct}% Safe Escrow)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            aria-label="Close VIP Store Launcher"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Step 1: Anti-Fake Live Camera Stock Capture + Voice AI */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                1. Verify Physical Stock Live (No Gallery / AI Images) &amp; Speak Pitch
              </span>
              <span className="text-[11px] text-blue-700 font-semibold">
                AI localizes in {targetLanguage} &amp; 180+ languages
              </span>
            </div>

            <LiveCameraCaptureBox
              mode="photo_or_clip"
              storageFolder="store_stock_proofs"
              onVerified={(res) => {
                setLiveCameraVerified(true);
                setLiveCameraProofUrl(res.storageUrl);
                setPhysicalStockVerifiedAt(res.capturedAtIso);
                if (!res.isVideo) {
                  setPhotoPreview(res.previewUrl);
                  setPhotoMime(res.mimeType);
                }
                setErrorMsg(null);
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleVoice}
                className={`flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  isRecording
                    ? "bg-rose-600 text-white"
                    : "bg-white border border-slate-200 hover:bg-slate-100 text-slate-800"
                }`}
              >
                {isRecording ? (
                  <>
                    <MicOff className="w-4 h-4" />
                    <span>Stop Voice</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4 text-blue-600" />
                    <span>Speak Product Pitch</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Handmade Peshawari leather chappals $22 retail, or Shenzhen solar power bank 20000mAh..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {[
                  "Handmade Leather Jacket Factory $68",
                  "Pure Kashmiri Saffron Gift Box $28",
                  "Solar Home Inverter Kit Wholesale $145",
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setPrompt(sample);
                      void handleGenerateStore(sample);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void handleGenerateStore()}
                disabled={isGenerating}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {isGenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Generate VIP Store in 10s</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs">
              {errorMsg}
            </div>
          )}

          {/* Step 2: Review & Launch Auto-Cash VIP Storefront */}
          {draftReady && (
            <form onSubmit={handlePublishStore} className="space-y-4">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  2050 VIP Storefront ready — localized for {targetLanguage} buyers across 7 continents.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    VIP Storefront Name
                  </label>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Featured Product Title
                  </label>
                  <input
                    type="text"
                    required
                    value={productTitle}
                    onChange={(e) => setProductTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tagline
                  </label>
                  <input
                    type="text"
                    required
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    AI Viral Multilingual Description ({targetLanguage})
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    1-Tap Price (USD · Shown in {currencyCode})
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(Number(e.target.value) || 1)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Buyer pays {formatMoney(priceUsd, currencyCode)}
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Factory / Wholesale Rate (USD)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={wholesalePriceUsd}
                    onChange={(e) => setWholesalePriceUsd(Number(e.target.value) || 1)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Origin Continent &amp; Hub
                  </label>
                  <select
                    value={continent}
                    onChange={(e) => setContinent(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    {CONTINENTS.filter((c) => c !== "All 7 Continents").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City / Factory Hub
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Auto-Count Stock Quantity (Units)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={stockQty}
                    onChange={(e) => setStockQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    7-Language Listing Summary
                  </label>
                  <input
                    type="text"
                    value={sevenLanguageSummary}
                    onChange={(e) => setSevenLanguageSummary(e.target.value)}
                    placeholder="Auto-translated across AR · UR · FA · EN · ZH · TR · RU"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Digital Bilingual Trade &amp; Safe Escrow Contract
                  </label>
                  <textarea
                    rows={2}
                    value={bilingualContract}
                    onChange={(e) => setBilingualContract(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {/* Optional Golden VIP Banner Upgrade */}
              <label className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addGoldenBanner}
                  onChange={(e) => setAddGoldenBanner(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-amber-600"
                />
                <div className="text-xs">
                  <span className="font-bold text-amber-950 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-amber-600" />
                    <span>
                      Feature as Golden VIP Storefront Banner ({formatMoney(49, currencyCode)})
                    </span>
                  </span>
                  <span className="text-amber-900 block mt-0.5">
                    Pin your new store at the top of Trade Hub across all 7 continents for 14 days.
                  </span>
                </div>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-600 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{commissionPct}% Safe Escrow protection enabled automatically</span>
                </span>
                <button
                  type="submit"
                  disabled={isPublishing || !liveCameraVerified}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
                >
                  {isPublishing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Store className="w-4 h-4 text-sky-400" />
                  )}
                  <span>
                    {liveCameraVerified
                      ? "Launch Auto-Cash VIP Store"
                      : "Complete Live Camera Check Above"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
