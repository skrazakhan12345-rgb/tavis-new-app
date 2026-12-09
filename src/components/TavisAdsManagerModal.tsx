import React, { useState } from "react";
import {
  X,
  Megaphone,
  Coins,
  Crown,
  Sparkles,
  CheckCircle2,
  Rocket,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import {
  AD_CAMPAIGN_PACKAGES,
  BOOST_TIERS,
  BoostTierOption,
  CoinEconomyConfig,
} from "../data/tavisCoins";
import { CONTINENTS, HubCategory, VideoPost } from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { AdCampaign, PAYMENT_PROVIDERS, VipStorefront } from "../types/user";
import { LiveCameraCaptureBox } from "./LiveCameraCaptureBox";

interface TavisAdsManagerModalProps {
  isOpen: boolean;
  initialMode?: "organic" | "boost" | "paid_ad";
  initialTargetTitle?: string;
  onClose: () => void;
  coinBalance: number;
  escrowBalanceUsd: number;
  currencyCode: string;
  coinEconomy: CoinEconomyConfig;
  videoPosts: VideoPost[];
  vipStores: VipStorefront[];
  ownerId: string;
  onBoostWithCoins: (opts: {
    targetTitle: string;
    tier: BoostTierOption;
    payWith: "coins" | "gateway";
    gatewayLabel?: string;
  }) => Promise<boolean>;
  onLaunchPaidAd: (campaign: AdCampaign, gatewayLabel: string) => Promise<boolean>;
  onOpenCoinsVault: () => void;
  onJumpToFeed: () => void;
}

export const TavisAdsManagerModal: React.FC<TavisAdsManagerModalProps> = ({
  isOpen,
  initialMode = "boost",
  initialTargetTitle,
  onClose,
  coinBalance,
  escrowBalanceUsd,
  currencyCode,
  coinEconomy,
  videoPosts,
  vipStores,
  ownerId,
  onBoostWithCoins,
  onLaunchPaidAd,
  onOpenCoinsVault,
  onJumpToFeed,
}) => {
  const [tab, setTab] = useState<"organic" | "boost" | "paid_ad">(initialMode);

  // Boost state
  const boostTargets = [
    ...vipStores.map((s) => `${s.storeName} · ${s.productTitle}`),
    ...videoPosts.map((v) => v.title),
  ];
  const [selectedTarget, setSelectedTarget] = useState(
    initialTargetTitle || boostTargets[0] || "My TAVIS Storefront"
  );
  const [boostPayWith, setBoostPayWith] = useState<"coins" | "gateway">("coins");
  const [boostGateway, setBoostGateway] = useState("Apple Pay / Google Pay");
  const [boostingId, setBoostingId] = useState<string | null>(null);

  // Paid Ads Manager state
  const [selectedPkgId, setSelectedPkgId] = useState(AD_CAMPAIGN_PACKAGES[2].id);
  const [businessName, setBusinessName] = useState("");
  const [headline, setHeadline] = useState("");
  const [targetContinent, setTargetContinent] = useState<string>("All 7 Continents");
  const [targetHub, setTargetHub] = useState<HubCategory>("shopkeepers");
  const [ctaLabel, setCtaLabel] = useState("Buy 1-Tap Escrow");
  const [offerPriceUsd, setOfferPriceUsd] = useState(49);
  const [adGateway, setAdGateway] = useState("Visa / Mastercard");
  const [launchingAd, setLaunchingAd] = useState(false);
  const [adLiveVerified, setAdLiveVerified] = useState(false);
  const [adLiveProofUrl, setAdLiveProofUrl] = useState("");

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  React.useEffect(() => {
    setTab(initialMode);
    if (initialTargetTitle) setSelectedTarget(initialTargetTitle);
    setStatusMessage(null);
  }, [initialMode, initialTargetTitle, isOpen]);

  if (!isOpen) return null;

  const activePackage =
    AD_CAMPAIGN_PACKAGES.find((p) => p.id === selectedPkgId) ?? AD_CAMPAIGN_PACKAGES[0];

  const handleRunBoost = async (tier: BoostTierOption) => {
    setStatusMessage(null);
    setBoostingId(tier.id);
    try {
      const ok = await onBoostWithCoins({
        targetTitle: selectedTarget,
        tier,
        payWith: boostPayWith,
        gatewayLabel: boostPayWith === "gateway" ? boostGateway : "TAVIS Coins",
      });
      if (ok) {
        setStatusMessage(
          `${tier.name} active for "${selectedTarget}" — reaching ${tier.estimatedReach}!`
        );
      }
    } finally {
      setBoostingId(null);
    }
  };

  const handleSubmitPaidAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !headline.trim()) return;
    if (!adLiveVerified) {
      setStatusMessage("Anti-Fake Reality Lock: Please snap or record live physical stock before launching this ad.");
      return;
    }
    setStatusMessage(null);
    setLaunchingAd(true);
    try {
      const campaign: AdCampaign = {
        id: `ad_${Date.now()}`,
        ownerId,
        businessName: businessName.trim().slice(0, 120),
        placement: activePackage.placement,
        headline: headline.trim().slice(0, 160),
        targetContinent,
        targetHub,
        ctaLabel: ctaLabel.trim().slice(0, 40) || "Order Now",
        priceUsd: Math.max(1, Number(offerPriceUsd) || 25),
        budgetUsd: activePackage.priceUsd,
        coinsSpent: 0,
        active: true,
        liveCameraVerified: true,
        liveCameraProofUrl: adLiveProofUrl.slice(0, 580),
      };
      const ok = await onLaunchPaidAd(campaign, adGateway);
      if (ok) {
        setStatusMessage(
          `${activePackage.title} launched globally across ${targetContinent} with 100% Live Camera Verified badge!`
        );
        setBusinessName("");
        setHeadline("");
        setAdLiveVerified(false);
        setAdLiveProofUrl("");
      }
    } finally {
      setLaunchingAd(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-gradient-to-r from-slate-950 via-blue-950 to-slate-950 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight">
                3-in-1 VIP Promotion &amp; Ads Manager
              </h2>
              <p className="text-xs text-slate-300">
                Free Viral Feed · 1-Tap Coin Boost · Pro Sponsored Banners across 7 Continents
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            aria-label="Close TAVIS Ads Manager"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* 3-in-1 Segmented Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => setTab("organic")}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === "organic"
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              1. Free Viral Feed
            </button>
            <button
              type="button"
              onClick={() => setTab("boost")}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === "boost"
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              2. Boost with Coins
            </button>
            <button
              type="button"
              onClick={() => setTab("paid_ad")}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === "paid_ad"
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              3. Pro Paid Ads
            </button>
          </div>

          {statusMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Mode 1: Free Organic Viral Feed */}
          {tab === "organic" && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-950">
                    Free Organic Global Viral Distribution
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Every video recorded in Creator Studio and every Auto-Cash VIP Storefront is automatically indexed by TAVIS AI, auto-dubbed into 100+ languages, and distributed into the main &ldquo;For You · AI&rdquo; vertical swipe feed at zero cost.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <strong className="text-slate-950 block">AI Auto-Dubbing</strong>
                  <span className="text-slate-600 mt-1 block">
                    Speak once in Urdu, Arabic, Chinese, or English and reach buyers across 7 continents.
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <strong className="text-slate-950 block">1-Tap Buy / Hire CTA</strong>
                  <span className="text-slate-600 mt-1 block">
                    Shoppers convert straight from your video via 256-bit Safe Escrow.
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <strong className="text-slate-950 block">Zero Ad Spend Needed</strong>
                  <span className="text-slate-600 mt-1 block">
                    Upgrade anytime to Coin Boost or Golden VIP Banner when scaling bulk orders.
                  </span>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToFeed();
                  }}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Open Watch &amp; Explore Feed
                </button>
              </div>
            </div>
          )}

          {/* Mode 2: 1-Tap Boost with TAVIS Coins */}
          {tab === "boost" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-slate-300 block">Your TAVIS Coins Balance</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Coins className="w-5 h-5 text-amber-400" />
                    <span className="font-mono-num text-2xl font-extrabold">
                      {coinBalance.toLocaleString()} Coins
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCoinsVault();
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  + Top Up Coins
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Video, Store, or Stream to Boost
                  </label>
                  <select
                    value={selectedTarget}
                    onChange={(e) => setSelectedTarget(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium"
                  >
                    {boostTargets.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Boost Payment Source
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBoostPayWith("coins")}
                      className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        boostPayWith === "coins"
                          ? "bg-amber-50 border-amber-400 text-amber-950"
                          : "bg-white border-slate-200 text-slate-700"
                      }`}
                    >
                      TAVIS Coins
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoostPayWith("gateway")}
                      className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        boostPayWith === "gateway"
                          ? "bg-blue-50 border-blue-400 text-blue-950"
                          : "bg-white border-slate-200 text-slate-700"
                      }`}
                    >
                      {currencyCode} Gateway
                    </button>
                  </div>
                </div>
              </div>

              {boostPayWith === "gateway" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Local / Global Gateway
                  </label>
                  <select
                    value={boostGateway}
                    onChange={(e) => setBoostGateway(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                  >
                    <option value="Safe Escrow Wallet">
                      Safe Escrow Wallet ({formatMoney(escrowBalanceUsd, currencyCode)})
                    </option>
                    {PAYMENT_PROVIDERS.map((p) => (
                      <option key={p.provider} value={p.provider}>
                        {p.provider} · {p.regionHint}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {BOOST_TIERS.map((tier) => {
                  const usdCost = Number((tier.coinsCost * coinEconomy.coinPriceUsd).toFixed(2));
                  return (
                    <div
                      key={tier.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <span className="font-display text-sm font-bold text-slate-950 block">
                          {tier.name}
                        </span>
                        <span className="text-xs font-bold text-blue-700 mt-0.5 block">
                          {tier.estimatedReach}
                        </span>
                        <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                          {tier.scope}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={boostingId === tier.id}
                        onClick={() => void handleRunBoost(tier)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {boostingId === tier.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Rocket className="w-3.5 h-3.5 text-amber-400" />
                        )}
                        <span>
                          {boostPayWith === "coins"
                            ? `Boost · ${tier.coinsCost.toLocaleString()} Coins`
                            : `Boost · ${formatMoney(usdCost, currencyCode)}`}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mode 3: Pro Paid Ads & Golden VIP Banners */}
          {tab === "paid_ad" && (
            <form onSubmit={handleSubmitPaidAd} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {AD_CAMPAIGN_PACKAGES.map((pkg) => {
                  const selected = pkg.id === selectedPkgId;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPkgId(pkg.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        selected
                          ? "bg-amber-50 border-amber-400 ring-2 ring-amber-300/60"
                          : "bg-white border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-slate-950">
                          {pkg.title}
                        </span>
                        {pkg.placement === "golden_banner" && (
                          <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                      </div>
                      <span className="font-mono-num text-lg font-extrabold text-slate-950 mt-1 block">
                        {formatMoney(pkg.priceUsd, currencyCode)}
                      </span>
                      <span className="text-[11px] font-semibold text-blue-700 block">
                        {pkg.durationLabel}
                      </span>
                      <p className="text-[11px] text-slate-600 mt-1.5">{pkg.description}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Business / Factory / Store Name
                  </label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Lahore Solar Direct Co."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Continent
                  </label>
                  <select
                    value={targetContinent}
                    onChange={(e) => setTargetContinent(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    {CONTINENTS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sponsored Ad Headline
                  </label>
                  <input
                    type="text"
                    required
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. 50% Below Wholesale: Hybrid Inverters & Lithium Packs with 6-Day Air DDP"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Promoted Product / Service Price (USD)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={offerPriceUsd}
                    onChange={(e) => setOfferPriceUsd(Number(e.target.value) || 1)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Marketplace Hub
                  </label>
                  <select
                    value={targetHub}
                    onChange={(e) => setTargetHub(e.target.value as HubCategory)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="shopkeepers">Shopkeepers</option>
                    <option value="factories">Global Factories</option>
                    <option value="resellers">Zero-Investment Resellers</option>
                    <option value="workers">Workers &amp; Daily Labor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    1-Tap CTA Button Label
                  </label>
                  <input
                    type="text"
                    required
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ad Payment Gateway
                  </label>
                  <select
                    value={adGateway}
                    onChange={(e) => setAdGateway(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="Safe Escrow Wallet">
                      Safe Escrow Wallet ({formatMoney(escrowBalanceUsd, currencyCode)})
                    </option>
                    {PAYMENT_PROVIDERS.map((p) => (
                      <option key={p.provider} value={p.provider}>
                        {p.provider} ({p.regionHint})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <LiveCameraCaptureBox
                mode="photo_or_clip"
                storageFolder="ad_stock_proofs"
                onVerified={(res) => {
                  setAdLiveVerified(true);
                  setAdLiveProofUrl(res.storageUrl);
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-600 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Instant global activation · Verified Safe Escrow CTA included</span>
                </span>
                <button
                  type="submit"
                  disabled={launchingAd || !adLiveVerified}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-amber-300 text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
                >
                  {launchingAd ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Megaphone className="w-4 h-4 text-amber-400" />
                  )}
                  <span>
                    {adLiveVerified
                      ? `Launch Ad · ${formatMoney(activePackage.priceUsd, currencyCode)}`
                      : "Capture Live Stock First"}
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
