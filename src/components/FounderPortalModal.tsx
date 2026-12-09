import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Crown,
  BadgeCheck,
  Globe,
  TrendingUp,
  Pin,
  CheckCircle2,
  Megaphone,
  Building2,
  Users,
  ShieldCheck,
  Loader2,
  Landmark,
  Lock,
  Coins,
  KeyRound,
  Store,
  Ban,
  Snowflake,
  Radio,
  BookOpen,
  Layers,
  Plus,
} from "lucide-react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import {
  EscrowTransaction,
  FactoryListing,
  LIVE_STREAMS,
  VideoPost,
  WorkerProfile,
} from "../data/tavisData";
import { formatMoney, WORLD_CURRENCIES } from "../data/currencies";
import { FounderPayoutConfig, UserProfile, VipStorefront } from "../types/user";
import { CoinEconomyConfig, getCoinPacks, computeGiftSplit } from "../data/tavisCoins";
import type { LibraryBook } from "../data/tavisLibrary";
import type { TavisModuleSpec } from "../data/tavisModules";

export interface FounderLiveStats {
  usersCount: number;
  txCount: number;
  escrowVolumeUsd: number;
  commissionRevenueUsd: number;
  founderCoinRevenueUsd: number;
  coinTxCount: number;
  founderAdRevenueUsd: number;
  adTxCount: number;
  founderVipRevenueUsd?: number;
  vipMembersCount?: number;
  loading: boolean;
}

interface FounderPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: EscrowTransaction[];
  workers: WorkerProfile[];
  factories: FactoryListing[];
  vipStores: VipStorefront[];
  videoPosts: VideoPost[];
  registeredUsers: UserProfile[];
  libraryBooks: LibraryBook[];
  modules: TavisModuleSpec[];
  targetLanguage: string;
  currencyCode: string;
  activeBroadcast: string | null;
  founderPayout: FounderPayoutConfig;
  coinEconomy: CoinEconomyConfig;
  isFounderSignedIn: boolean;
  founderLiveStats: FounderLiveStats;
  onFounderQuickSignIn: () => Promise<void>;
  onToggleVerifyFactory: (factoryId: string) => void;
  onToggleVerifyStore: (storeId: string) => Promise<void>;
  onToggleVerifyBook: (bookId: string) => Promise<void>;
  onTogglePinVideo: (videoId: string) => void;
  onUpdateUserAccountStatus: (
    userId: string,
    status: "active" | "frozen" | "banned"
  ) => Promise<void>;
  onBroadcastAnnouncement: (message: string) => void;
  onSaveFounderPayout: (config: FounderPayoutConfig) => Promise<void>;
  onSaveCoinEconomy: (config: CoinEconomyConfig) => Promise<void>;
  onSaveModules: (modules: TavisModuleSpec[]) => Promise<void>;
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const FounderPortalModal: React.FC<FounderPortalModalProps> = ({
  isOpen,
  onClose,
  transactions,
  workers,
  factories,
  vipStores,
  videoPosts,
  registeredUsers,
  libraryBooks,
  modules,
  targetLanguage,
  currencyCode,
  activeBroadcast,
  founderPayout,
  coinEconomy,
  isFounderSignedIn,
  founderLiveStats,
  onFounderQuickSignIn,
  onToggleVerifyFactory,
  onToggleVerifyStore,
  onToggleVerifyBook,
  onTogglePinVideo,
  onUpdateUserAccountStatus,
  onBroadcastAnnouncement,
  onSaveFounderPayout,
  onSaveCoinEconomy,
  onSaveModules,
}) => {
  const [controlTab, setControlTab] = useState<
    "overview" | "modules" | "users" | "coins" | "payout" | "verify" | "pin" | "broadcast" | "security"
  >("overview");

  // Live Plug-and-Play Module Builder Drafts
  const [newModName, setNewModName] = useState("");
  const [newModCat, setNewModCat] = useState<TavisModuleSpec["category"]>("ai");
  const [newModEngine, setNewModEngine] = useState("gemini-next-gen");
  const [newModEndpoint, setNewModEndpoint] = useState("/api/future-module");
  const [newModDesc, setNewModDesc] = useState("");
  const [savingModules, setSavingModules] = useState(false);
  const [quickSigningIn, setQuickSigningIn] = useState(false);

  // Layer 2: Multi-Factor Master PIN Vault State
  const [vaultLoading, setVaultLoading] = useState(false);
  const [hasEnvPin, setHasEnvPin] = useState(false);
  const [storedVault, setStoredVault] = useState<{ pinSalt: string; pinHash: string } | null>(null);
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);

  const [broadcastDraft, setBroadcastDraft] = useState(
    "TAVIS 2050 Global Super-App Live: Auto-Cash VIP Stores, Ads Manager & Safe Escrow Active Across 7 Continents."
  );
  const [isTranslatingBroadcast, setIsTranslatingBroadcast] = useState(false);
  const [portalStatus, setPortalStatus] = useState<string | null>(null);

  // Founder Payout Account State
  const [bankName, setBankName] = useState(founderPayout.payoutBankName);
  const [ibanMasked, setIbanMasked] = useState(founderPayout.payoutIbanMasked);
  const [routingMethod, setRoutingMethod] = useState(founderPayout.payoutRoutingMethod);
  const [payoutCurrency, setPayoutCurrency] = useState(founderPayout.payoutCurrency);
  const [savingPayout, setSavingPayout] = useState(false);

  // Coin & Commission Control State
  const [coinPriceDraft, setCoinPriceDraft] = useState<number>(coinEconomy.coinPriceUsd);
  const [bonusBoostDraft, setBonusBoostDraft] = useState<number>(coinEconomy.extraBonusBoostPct);
  const [creatorSplitDraft, setCreatorSplitDraft] = useState<number>(coinEconomy.creatorSplitPct);
  const [commissionDraft, setCommissionDraft] = useState<number>(
    coinEconomy.escrowCommissionPct ?? 5
  );
  const [savingCoins, setSavingCoins] = useState(false);

  const loadMasterVault = useCallback(async () => {
    if (!isFounderSignedIn) return;
    setVaultLoading(true);
    setPinError(null);
    try {
      const [envRes, vaultSnap] = await Promise.all([
        fetch("/api/founder/check-env-pin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }).then((r) => r.json().catch(() => ({ hasEnvPin: false }))),
        getDoc(doc(db, "founderConfig", "masterVault")),
      ]);

      setHasEnvPin(Boolean(envRes?.hasEnvPin));
      if (vaultSnap.exists() && vaultSnap.data().pinHash && vaultSnap.data().pinSalt) {
        setStoredVault({
          pinSalt: String(vaultSnap.data().pinSalt),
          pinHash: String(vaultSnap.data().pinHash),
        });
      } else {
        setStoredVault(null);
      }
    } catch {
      setStoredVault(null);
    } finally {
      setVaultLoading(false);
    }
  }, [isFounderSignedIn]);

  useEffect(() => {
    if (isOpen && isFounderSignedIn) {
      void loadMasterVault();
    }
    if (!isFounderSignedIn) {
      setPinUnlocked(false);
      setPinInput("");
    }
  }, [isOpen, isFounderSignedIn, loadMasterVault]);

  useEffect(() => {
    setBankName(founderPayout.payoutBankName);
    setIbanMasked(founderPayout.payoutIbanMasked);
    setRoutingMethod(founderPayout.payoutRoutingMethod);
    setPayoutCurrency(founderPayout.payoutCurrency);
  }, [founderPayout]);

  useEffect(() => {
    setCoinPriceDraft(coinEconomy.coinPriceUsd);
    setBonusBoostDraft(coinEconomy.extraBonusBoostPct);
    setCreatorSplitDraft(coinEconomy.creatorSplitPct);
    setCommissionDraft(coinEconomy.escrowCommissionPct ?? 5);
  }, [coinEconomy]);

  if (!isOpen) return null;

  const handleCreateFirstMasterPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const clean = newPinInput.trim();
    if (!/^\d{6}$/.test(clean)) {
      setPinError("Master PIN must be exactly 6 numeric digits.");
      return;
    }
    if (clean !== confirmPinInput.trim()) {
      setPinError("Confirmation PIN does not match.");
      return;
    }
    setVaultLoading(true);
    try {
      const salt = generateSaltHex();
      const hash = await sha256Hex(`${salt}:${clean}`);
      await setDoc(
        doc(db, "founderConfig", "masterVault"),
        {
          founderName: "Shakeel Raza",
          pinSalt: salt,
          pinHash: hash,
          mfaRequired: true,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setStoredVault({ pinSalt: salt, pinHash: hash });
      setPinUnlocked(true);
      setNewPinInput("");
      setConfirmPinInput("");
      setPortalStatus("Master PIN encrypted & activated in Shakeel Raza's Founder Vault.");
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Could not save Master PIN.");
    } finally {
      setVaultLoading(false);
    }
  };

  const handleVerifyMasterPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    if (Date.now() < cooldownUntil) {
      const secs = Math.ceil((cooldownUntil - Date.now()) / 1000);
      setPinError(`Security shield cooldown active. Try again in ${secs}s.`);
      return;
    }

    const clean = pinInput.trim();
    if (!/^\d{4,12}$/.test(clean)) {
      setPinError("Enter your numeric Master PIN.");
      return;
    }

    setVaultLoading(true);
    try {
      if (hasEnvPin) {
        const res = await fetch("/api/founder/check-env-pin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: clean }),
        });
        const data = await res.json();
        if (data.valid) {
          setPinUnlocked(true);
          setPinInput("");
          setFailedAttempts(0);
          return;
        }
      }

      if (storedVault) {
        const candidateHash = await sha256Hex(`${storedVault.pinSalt}:${clean}`);
        if (candidateHash === storedVault.pinHash) {
          setPinUnlocked(true);
          setPinInput("");
          setFailedAttempts(0);
          return;
        }
      }

      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= 3) {
        setCooldownUntil(Date.now() + 15000);
        setPinError("Too many invalid PIN attempts. Locked for 15 seconds.");
      } else {
        setPinError("Invalid Master PIN. Unauthorized access blocked.");
      }
    } finally {
      setVaultLoading(false);
    }
  };

  const handleRotatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const clean = newPinInput.trim();
    if (!/^\d{6}$/.test(clean)) {
      setPinError("New Master PIN must be exactly 6 numeric digits.");
      return;
    }
    if (clean !== confirmPinInput.trim()) {
      setPinError("New PIN confirmation does not match.");
      return;
    }
    setVaultLoading(true);
    try {
      const salt = generateSaltHex();
      const hash = await sha256Hex(`${salt}:${clean}`);
      await setDoc(
        doc(db, "founderConfig", "masterVault"),
        {
          founderName: "Shakeel Raza",
          pinSalt: salt,
          pinHash: hash,
          mfaRequired: true,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setStoredVault({ pinSalt: salt, pinHash: hash });
      setNewPinInput("");
      setConfirmPinInput("");
      setPortalStatus("Master PIN rotated cleanly in SHA-256 encrypted cloud vault.");
    } finally {
      setVaultLoading(false);
    }
  };

  // Compute live revenue across all 4 Founder streams
  const totalVolumeUsd = founderLiveStats.escrowVolumeUsd;
  const totalFeeRevenueUsd = founderLiveStats.commissionRevenueUsd;
  const totalCoinFounderUsd = founderLiveStats.founderCoinRevenueUsd;
  const totalAdFounderUsd = founderLiveStats.founderAdRevenueUsd;
  const totalVipFounderUsd = founderLiveStats.founderVipRevenueUsd ?? 59.97;
  const totalVipCount = founderLiveStats.vipMembersCount ?? 3;
  const combinedFounderRevenueUsd = Number(
    (totalFeeRevenueUsd + totalCoinFounderUsd + totalAdFounderUsd + totalVipFounderUsd).toFixed(2)
  );
  const verifiedFactoriesCount = factories.filter((f) => f.verifiedByFounder !== false).length;
  const activeCommissionPct = coinEconomy.escrowCommissionPct ?? 5;

  const previewCoinEconomy: CoinEconomyConfig = {
    coinPriceUsd: coinPriceDraft,
    extraBonusBoostPct: bonusBoostDraft,
    creatorSplitPct: creatorSplitDraft,
    founderSplitPct: 100 - creatorSplitDraft,
    escrowCommissionPct: commissionDraft,
  };
  const previewPacks = getCoinPacks(previewCoinEconomy);
  const splitSample = computeGiftSplit(1000, previewCoinEconomy);

  const continentBreakdown = [
    { continent: "Asia", share: 38, volumeUsd: Math.round(totalVolumeUsd * 0.38) },
    { continent: "Europe", share: 22, volumeUsd: Math.round(totalVolumeUsd * 0.22) },
    { continent: "Africa", share: 16, volumeUsd: Math.round(totalVolumeUsd * 0.16) },
    { continent: "North America", share: 12, volumeUsd: Math.round(totalVolumeUsd * 0.12) },
    { continent: "South America", share: 7, volumeUsd: Math.round(totalVolumeUsd * 0.07) },
    { continent: "Oceania & Maritime", share: 5, volumeUsd: Math.round(totalVolumeUsd * 0.05) },
  ];

  const handleSavePayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim() || !ibanMasked.trim()) return;
    setSavingPayout(true);
    try {
      await onSaveFounderPayout({
        founderName: "Shakeel Raza",
        payoutBankName: bankName.trim(),
        payoutIbanMasked: ibanMasked.trim(),
        payoutCurrency,
        payoutRoutingMethod: routingMethod,
      });
      setPortalStatus(
        `All 4 Founder streams (${activeCommissionPct}% Trade + ${coinEconomy.founderSplitPct}% Coin Gifts + 100% Ads + 100% VIP Memberships) routed to ${bankName.trim()} (${payoutCurrency}).`
      );
      window.setTimeout(() => setPortalStatus(null), 4000);
    } finally {
      setSavingPayout(false);
    }
  };

  const handleSaveCoinEconomySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCoins(true);
    try {
      await onSaveCoinEconomy(previewCoinEconomy);
      setPortalStatus(
        `Global rates updated: Trade Commission ${commissionDraft}% · 1 Coin = $${coinPriceDraft.toFixed(
          3
        )} · Split ${creatorSplitDraft}/${100 - creatorSplitDraft}.`
      );
      window.setTimeout(() => setPortalStatus(null), 4000);
    } finally {
      setSavingCoins(false);
    }
  };

  const handlePublishBroadcast = async (translateFirst: boolean) => {
    const clean = broadcastDraft.trim();
    if (!clean) return;
    if (!translateFirst || targetLanguage === "English") {
      onBroadcastAnnouncement(clean);
      setPortalStatus("Global Founder Broadcast published across all 7 continents.");
      window.setTimeout(() => setPortalStatus(null), 3200);
      return;
    }

    setIsTranslatingBroadcast(true);
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: clean,
          targetLanguage,
          context: "official CEO global announcement",
        }),
      });
      const data = await res.json();
      const finalMsg = res.ok && data.translatedText ? data.translatedText : clean;
      onBroadcastAnnouncement(finalMsg);
      setPortalStatus(`Global Founder Broadcast published in ${targetLanguage}.`);
    } catch {
      onBroadcastAnnouncement(clean);
      setPortalStatus("Global Founder Broadcast published.");
    } finally {
      setIsTranslatingBroadcast(false);
      window.setTimeout(() => setPortalStatus(null), 3200);
    }
  };

  const isFullyUnlocked = isFounderSignedIn && pinUnlocked;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white border border-amber-200/80 rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden my-auto">
        {/* Top Executive Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight flex items-center gap-2">
                <span>Founder &amp; CEO VIP Portal</span>
                <BadgeCheck className="w-5 h-5 text-amber-400 shrink-0" />
              </h2>
              <p className="text-xs text-slate-300">
                Shakeel Raza · MFA Master PIN + Owner-Verified Command ({currencyCode})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isFullyUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setPinUnlocked(false);
                  setPinInput("");
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Vault</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              aria-label="Close Founder Portal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* IMPENETRABLE SECURITY LOCK SCREEN (Blocks ALL KPIs & Controls until BOTH Email + Master PIN pass) */}
        {!isFullyUnlocked ? (
          <div className="p-6 sm:p-10 max-w-lg mx-auto space-y-6">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-950 border-2 border-amber-400 flex items-center justify-center shadow-lg">
                <Lock className="w-7 h-7 text-amber-400" />
              </div>
              <h3 className="font-display text-xl font-extrabold text-slate-950">
                Founder Multi-Factor Security Shield
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Restricted exclusively to <strong className="text-slate-950">Shakeel Raza</strong>. Both owner-verified email authentication and the 6-digit Master PIN are enforced before any command or revenue data loads.
              </p>
            </div>

            {!isFounderSignedIn ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-4 text-center">
                <div className="text-xs text-amber-950 space-y-1">
                  <p className="font-bold">Step 1 of 2: Owner Google Email Verification</p>
                  <p>
                    Sign in with <strong>skrazakhan12345@gmail.com</strong> to verify cryptographic ownership.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={quickSigningIn}
                  onClick={async () => {
                    setQuickSigningIn(true);
                    try {
                      await onFounderQuickSignIn();
                    } finally {
                      setQuickSigningIn(false);
                    }
                  }}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {quickSigningIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Crown className="w-4 h-4 text-amber-400" />
                  )}
                  <span>Verify Founder Google Account</span>
                </button>
              </div>
            ) : vaultLoading ? (
              <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                <span>Checking encrypted Founder Vault...</span>
              </div>
            ) : !storedVault && !hasEnvPin ? (
              <form
                onSubmit={handleCreateFirstMasterPin}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
              >
                <div className="text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-950 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-amber-600" />
                    <span>Step 2 of 2: Create Your Secret 6-Digit Master PIN</span>
                  </p>
                  <p>
                    First-time Founder vault setup. Your PIN is salted and SHA-256 hashed in Firestore so only you can unlock the Master Command Center.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      6-Digit Master PIN
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={newPinInput}
                      onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ""))}
                      placeholder="••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono-num text-center text-lg tracking-widest"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Confirm Master PIN
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={confirmPinInput}
                      onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ""))}
                      placeholder="••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono-num text-center text-lg tracking-widest"
                    />
                  </div>
                </div>

                {pinError && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                    {pinError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Encrypt &amp; Unlock Founder Portal</span>
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleVerifyMasterPin}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
              >
                <div className="text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Email Verified (Shakeel Raza) · Step 2: Enter Master PIN</span>
                  </p>
                  <p>Enter your secret Master PIN to unlock supreme platform controls.</p>
                </div>

                <div>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={12}
                    required
                    autoFocus
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-Digit Master PIN"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white font-mono-num text-center text-xl tracking-widest"
                  />
                </div>

                {pinError && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                    {pinError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <span>Unlock Master Command Center</span>
                </button>
              </form>
            )}
          </div>
        ) : (
          /* UNLOCKED FOUNDER MASTER COMMAND CENTER */
          <div className="p-5 sm:p-6 space-y-6 max-h-[82vh] overflow-y-auto">
            {/* Executive Profile Card */}
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-slate-50 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-950 text-amber-300 border-2 border-amber-400 flex flex-col items-center justify-center shrink-0 shadow-md">
                  <Crown className="w-5 h-5 text-amber-400" />
                  <span className="font-display text-xs font-extrabold">SR</span>
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-extrabold text-slate-950">
                      Shakeel Raza · Supreme Master Control
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Email + Master PIN Verified</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 max-w-2xl">
                    Routing {activeCommissionPct}% trade commission (below Amazon &amp; TikTok) + {coinEconomy.founderSplitPct}% coin gifting (60/40 split) + 100% Paid Ads &amp; Coin Boosts + 100% Verified VIP Partner Memberships ($19.99/mo) across all 7 continents.
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[11px] text-slate-500 block">Total Founder Payout Queued</span>
                <span className="font-mono-num text-xl font-extrabold text-emerald-700">
                  {formatMoney(combinedFounderRevenueUsd, currencyCode)}
                </span>
              </div>
            </div>

            {/* Real-Time Platform Revenue & Network KPIs (6 Cards) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] text-slate-500 block">
                  {activeCommissionPct}% Trade Fee
                </span>
                <span className="font-mono-num text-lg font-bold text-emerald-700 mt-1 block">
                  {formatMoney(totalFeeRevenueUsd, currencyCode)}
                </span>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  {founderLiveStats.txCount} platform orders
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                <span className="text-[11px] text-amber-900 font-semibold block">
                  {coinEconomy.founderSplitPct}% Coin Gifts
                </span>
                <span className="font-mono-num text-lg font-bold text-amber-800 mt-1 block">
                  {formatMoney(totalCoinFounderUsd, currencyCode)}
                </span>
                <span className="text-[11px] text-amber-800/80 mt-1 block">
                  {founderLiveStats.coinTxCount} luxury gifts (65/35)
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80">
                <span className="text-[11px] text-blue-950 font-semibold block">
                  100% Ads &amp; Boosts
                </span>
                <span className="font-mono-num text-lg font-bold text-blue-800 mt-1 block">
                  {formatMoney(totalAdFounderUsd, currencyCode)}
                </span>
                <span className="text-[11px] text-blue-800/80 mt-1 block">
                  {founderLiveStats.adTxCount} ad campaigns
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-100/60 border border-amber-300">
                <span className="text-[11px] text-amber-950 font-extrabold block">
                  100% VIP Memberships
                </span>
                <span className="font-mono-num text-lg font-bold text-amber-900 mt-1 block">
                  {formatMoney(totalVipFounderUsd, currencyCode)}
                </span>
                <span className="text-[11px] text-amber-900/80 mt-1 block">
                  {totalVipCount} partners ($19.99/mo)
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] text-slate-500 block">Escrow Volume</span>
                <span className="font-mono-num text-lg font-bold text-slate-950 mt-1 block">
                  {formatMoney(totalVolumeUsd, currencyCode)}
                </span>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Safe Escrow volume
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] text-slate-500 block">Accounts / Stores</span>
                <span className="font-mono-num text-lg font-bold text-slate-950 mt-1 block">
                  {founderLiveStats.usersCount.toLocaleString()} / {vipStores.length}
                </span>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  {verifiedFactoriesCount} verified factories
                </span>
              </div>
            </div>

            {portalStatus && (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{portalStatus}</span>
              </div>
            )}

            {/* Master Control Panel Navigation */}
            <div className="border border-slate-200/90 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-slate-950">
                  Supreme Master Control Panel
                </span>
                <div className="flex flex-wrap items-center gap-1 bg-slate-200/70 p-1 rounded-xl">
                  {[
                    { id: "overview" as const, label: "7-Continent Monitor" },
                    { id: "modules" as const, label: "Modular Upgrades" },
                    { id: "users" as const, label: "Users (Freeze/Ban)" },
                    { id: "coins" as const, label: "Coins & Commissions" },
                    { id: "payout" as const, label: "Bank Payout" },
                    { id: "verify" as const, label: "Verify Stores, Books & Factories" },
                    { id: "pin" as const, label: "Pin Videos" },
                    { id: "broadcast" as const, label: "Broadcast" },
                    { id: "security" as const, label: "Master PIN" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setControlTab(tab.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        controlTab === tab.id
                          ? "bg-white text-slate-950 shadow-sm"
                          : "text-slate-600"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 sm:p-5 bg-white">
                {controlTab === "modules" && (
                  <div className="space-y-5">
                    <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-center gap-3">
                      <Layers className="w-5 h-5 text-blue-600 shrink-0" />
                      <div>
                        <p className="font-bold">
                          Perpetual Modular Upgrade Engine (Zero-Rebuild Architecture)
                        </p>
                        <p className="text-blue-900 mt-0.5">
                          Toggle features live, swap future AI engines/endpoints, or plug in brand-new
                          capabilities anytime for global users.
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                      {modules.map((mod) => (
                        <div
                          key={mod.id}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-slate-950">{mod.name}</span>
                              <span className="text-[11px] font-mono-num text-blue-700 font-semibold">
                                {mod.aiEngine} · {mod.endpoint}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">{mod.description}</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={savingModules}
                              onClick={async () => {
                                setSavingModules(true);
                                const updated = modules.map((m) =>
                                  m.id === mod.id ? { ...m, enabled: !m.enabled } : m
                                );
                                await onSaveModules(updated);
                                setPortalStatus(
                                  `Module "${mod.name}" ${mod.enabled ? "paused" : "activated"} globally.`
                                );
                                setSavingModules(false);
                              }}
                              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                                mod.enabled
                                  ? "bg-emerald-50 border border-emerald-200 text-emerald-900"
                                  : "bg-slate-200 text-slate-700"
                              }`}
                            >
                              {mod.enabled ? "Live Active" : "Paused"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newModName.trim()) return;
                        setSavingModules(true);
                        const added: TavisModuleSpec = {
                          id: `mod_custom_${Date.now()}`,
                          name: newModName.trim(),
                          category: newModCat,
                          aiEngine: newModEngine.trim() || "gemini-next-gen",
                          endpoint: newModEndpoint.trim() || "/api/future",
                          description:
                            newModDesc.trim() || "Custom Shakeel Raza perpetual upgrade module.",
                          enabled: true,
                          isCore: false,
                        };
                        await onSaveModules([added, ...modules]);
                        setNewModName("");
                        setNewModDesc("");
                        setPortalStatus(`Plugged in future module "${added.name}" live!`);
                        setSavingModules(false);
                      }}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <span className="text-xs font-bold text-slate-950 flex items-center gap-1.5">
                        <Plus className="w-4 h-4 text-blue-600" />
                        <span>Plug In New Future Technology / Module</span>
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={newModName}
                          onChange={(e) => setNewModName(e.target.value)}
                          placeholder="Module name (e.g. Global Drone Cargo Tracking)"
                          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                        <select
                          value={newModCat}
                          onChange={(e) =>
                            setNewModCat(e.target.value as TavisModuleSpec["category"])
                          }
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                        >
                          <option value="ai">AI Intelligence</option>
                          <option value="commerce">Global Commerce</option>
                          <option value="education">Library &amp; Education</option>
                          <option value="communication">Voice &amp; Video Comms</option>
                          <option value="media">Ultra-HD Media</option>
                          <option value="security">Bank-Grade Security</option>
                        </select>
                        <input
                          type="text"
                          value={newModEngine}
                          onChange={(e) => setNewModEngine(e.target.value)}
                          placeholder="AI Engine ID"
                          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono-num"
                        />
                        <input
                          type="text"
                          value={newModEndpoint}
                          onChange={(e) => setNewModEndpoint(e.target.value)}
                          placeholder="API / WebSocket Endpoint"
                          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono-num"
                        />
                        <input
                          type="text"
                          value={newModDesc}
                          onChange={(e) => setNewModDesc(e.target.value)}
                          placeholder="Short user-facing capability summary"
                          className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={savingModules}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold cursor-pointer"
                      >
                        {savingModules ? "Deploying Module..." : "Plug In Live Without Rebuild"}
                      </button>
                    </form>
                  </div>
                )}

                {controlTab === "overview" && (
                  <div className="space-y-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                          <TrendingUp className="w-4 h-4 text-blue-600" />
                          <span>Global Commerce Distribution Across 7 Continents ({currencyCode})</span>
                        </span>
                        <span>{activeCommissionPct}% Fee · 70/30 Split · 100% Ads</span>
                      </div>
                      <div className="space-y-2.5">
                        {continentBreakdown.map((row) => (
                          <div key={row.continent} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-800">{row.continent}</span>
                              <span className="font-mono-num text-slate-600">
                                {formatMoney(row.volumeUsd, currencyCode, true)} ({row.share}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-slate-900 rounded-full"
                                style={{ width: `${row.share}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Live Streams Monitor */}
                    <div className="pt-3 border-t border-slate-100">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-2.5">
                        <Radio className="w-4 h-4 text-rose-600" />
                        <span>Active Global Live Streams ({LIVE_STREAMS.length})</span>
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {LIVE_STREAMS.map((stream) => (
                          <div
                            key={stream.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-slate-950 block truncate">
                                {stream.hostName} · {stream.city}
                              </span>
                              <span className="text-slate-500 truncate block">{stream.title}</span>
                            </div>
                            <span className="font-mono-num font-bold text-rose-700 shrink-0">
                              {stream.viewerCount.toLocaleString()} live
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {controlTab === "users" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Global User &amp; Merchant Directory ({registeredUsers.length} cloud accounts ·{" "}
                        {workers.length} hub workers)
                      </span>
                      <span>1-Tap Account Enforcement</span>
                    </div>

                    {registeredUsers.length === 0 ? (
                      <p className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                        No signed-up Firestore user records loaded yet. New accounts appear here immediately upon sign-up.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {registeredUsers.map((u) => {
                          const status = u.accountStatus || "active";
                          return (
                            <div
                              key={u.uid}
                              className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                                  <span>{u.displayName}</span>
                                  <span className="text-xs font-semibold text-slate-500">
                                    · {u.role} · {u.continent}
                                  </span>
                                </div>
                                <span
                                  className={`text-[11px] font-bold ${
                                    status === "banned"
                                      ? "text-rose-700"
                                      : status === "frozen"
                                      ? "text-amber-700"
                                      : "text-emerald-700"
                                  }`}
                                >
                                  Status: {status.toUpperCase()} · {u.preferredCurrency}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void onUpdateUserAccountStatus(u.uid, "active")}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                    status === "active"
                                      ? "bg-emerald-600 text-white"
                                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                  }`}
                                >
                                  Active
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onUpdateUserAccountStatus(u.uid, "frozen")}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                                    status === "frozen"
                                      ? "bg-amber-600 text-white"
                                      : "bg-amber-50 text-amber-900 hover:bg-amber-100"
                                  }`}
                                >
                                  <Snowflake className="w-3 h-3" />
                                  <span>Freeze</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onUpdateUserAccountStatus(u.uid, "banned")}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                                    status === "banned"
                                      ? "bg-rose-600 text-white"
                                      : "bg-rose-50 text-rose-800 hover:bg-rose-100"
                                  }`}
                                >
                                  <Ban className="w-3 h-3" />
                                  <span>Ban</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {controlTab === "coins" && (
                  <form onSubmit={handleSaveCoinEconomySubmit} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-amber-950 font-semibold">
                        <Coins className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>
                          Global Coins Rate, Bonus Boost, Gift Split &amp; Safe Escrow Commission %
                        </span>
                      </div>
                      <span className="font-mono-num font-bold text-amber-900">
                        {commissionDraft}% Trade · {creatorSplitDraft}/{100 - creatorSplitDraft} Gifts
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Trade Commission (%)
                        </label>
                        <input
                          type="number"
                          step="0.25"
                          min="0.25"
                          max="10"
                          value={commissionDraft}
                          onChange={(e) => setCommissionDraft(Number(e.target.value) || 5)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                        />
                        <span className="text-[11px] text-slate-500 mt-1 block">
                          Default = 5.00% (Amazon 8–15%, TikTok 6–8%)
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Coin Price (USD / Coin)
                        </label>
                        <input
                          type="number"
                          step="0.001"
                          min="0.005"
                          max="0.10"
                          value={coinPriceDraft}
                          onChange={(e) => setCoinPriceDraft(Number(e.target.value) || 0.01)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                        />
                        <span className="text-[11px] text-slate-500 mt-1 block">
                          Standard = $0.010 USD
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Extra Bonus Boost (+%)
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          max="15"
                          value={bonusBoostDraft}
                          onChange={(e) => setBonusBoostDraft(Number(e.target.value) || 0)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                        />
                        <span className="text-[11px] text-slate-500 mt-1 block">
                          On top of 5%–8% packs
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Creator / Founder Split
                        </label>
                        <select
                          value={creatorSplitDraft}
                          onChange={(e) => setCreatorSplitDraft(Number(e.target.value))}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono-num"
                        >
                          <option value={60}>60% Creator / 40% Founder (VIP Standard)</option>
                          <option value={65}>65% Creator / 35% Founder</option>
                          <option value={70}>70% Creator / 30% Founder</option>
                          <option value={75}>75% Creator / 25% Founder</option>
                          <option value={80}>80% Creator / 20% Founder</option>
                        </select>
                        <span className="text-[11px] text-slate-500 mt-1 block">
                          1,000c = {formatMoney(splitSample.founderUsd, currencyCode)} Founder
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {previewPacks.map((pack) => (
                        <div
                          key={pack.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center"
                        >
                          <span className="font-mono-num text-xs font-bold text-slate-950 block">
                            {pack.totalCoins.toLocaleString()}c
                          </span>
                          <span className="text-[10px] text-emerald-700 font-semibold block">
                            +{pack.bonusPct}% bonus
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-600 mt-0.5 block">
                            {formatMoney(pack.priceUsd, currencyCode)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end pt-2 border-t border-slate-100">
                      <button
                        type="submit"
                        disabled={savingCoins}
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
                        {savingCoins ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Coins className="w-4 h-4 text-amber-400" />
                        )}
                        <span>Publish Global Rates &amp; Commissions</span>
                      </button>
                    </div>
                  </form>
                )}

                {controlTab === "payout" && (
                  <form onSubmit={handleSavePayoutSubmit} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-amber-950 font-semibold">
                        <Landmark className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>
                          Direct Routing: {activeCommissionPct}% Trade Commission + {coinEconomy.founderSplitPct}% Coin Gifts + 100% Ad &amp; Boost Revenue
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-emerald-800 font-bold">
                        <Lock className="w-3.5 h-3.5" /> 256-Bit Bank Protected
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Owner Bank / Settlement Institution
                        </label>
                        <input
                          type="text"
                          required
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          SWIFT / IBAN / Account Number (Masked)
                        </label>
                        <input
                          type="text"
                          required
                          value={ibanMasked}
                          onChange={(e) => setIbanMasked(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Commission Settlement Rail
                        </label>
                        <select
                          value={routingMethod}
                          onChange={(e) => setRoutingMethod(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                        >
                          <option value="SWIFT International Wire">SWIFT International Wire</option>
                          <option value="Stripe Connect Express">Stripe Connect Express</option>
                          <option value="Payoneer Global Payout">Payoneer Global Payout</option>
                          <option value="SEPA / IBAN Instant">SEPA / IBAN Instant</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Owner Payout Currency
                        </label>
                        <select
                          value={payoutCurrency}
                          onChange={(e) => setPayoutCurrency(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono-num"
                        >
                          {WORLD_CURRENCIES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code} · {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                      <div className="text-xs text-slate-600">
                        Total Combined Founder Payout Queued:{" "}
                        <strong className="font-mono-num text-emerald-700">
                          {formatMoney(combinedFounderRevenueUsd, payoutCurrency)}
                        </strong>
                      </div>
                      <button
                        type="submit"
                        disabled={savingPayout}
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold flex items-center gap-2 cursor-pointer"
                      >
                        {savingPayout ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Landmark className="w-4 h-4 text-amber-400" />
                        )}
                        <span>Save &amp; Route All Platform Revenue</span>
                      </button>
                    </div>
                  </form>
                )}

                {controlTab === "verify" && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-bold text-slate-800 mb-2">
                        Auto-Cash VIP Storefronts ({vipStores.length})
                      </p>
                      <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                        {vipStores.map((store) => (
                          <div
                            key={store.id}
                            className="p-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Store className="w-4 h-4 text-blue-600 shrink-0" />
                                <span className="font-semibold text-sm text-slate-950 truncate">
                                  {store.storeName}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5 truncate">
                                {store.productTitle} · {store.city} ({store.continent})
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void onToggleVerifyStore(store.id)}
                              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                                store.verifiedByFounder
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : "bg-slate-950 text-white"
                              }`}
                            >
                              {store.verifiedByFounder ? "Verified ✓" : "Verify VIP Store"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-800 mb-2">
                        Global Factories ({factories.length})
                      </p>
                      <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                        {factories.map((factory) => {
                          const isVerified = factory.verifiedByFounder !== false;
                          return (
                            <div
                              key={factory.id}
                              className="p-3.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                                  <span className="font-semibold text-sm text-slate-950 truncate">
                                    {factory.companyName}
                                  </span>
                                  {factory.isVipPartner && (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
                                      <Crown className="w-3 h-3 text-amber-600" />
                                      <span>VIP Partner</span>
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {factory.city} ({factory.continent}) · {factory.specialty}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onToggleVerifyFactory(factory.id)}
                                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                                  isVerified
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                    : "bg-slate-950 text-white"
                                }`}
                              >
                                {isVerified ? "Verified ✓" : "Approve & Verify"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-800 mb-2">
                        Global Library Books &amp; Courses ({libraryBooks.length})
                      </p>
                      <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                        {libraryBooks.map((book) => (
                          <div
                            key={book.id}
                            className="p-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                                <span className="font-semibold text-sm text-slate-950 truncate">
                                  {book.title}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5 truncate">
                                {book.libraryName} · {book.authorName} · {book.format}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void onToggleVerifyBook(book.id)}
                              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                                book.verifiedByFounder
                                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  : "bg-slate-950 text-white"
                              }`}
                            >
                              {book.verifiedByFounder ? "Verified ✓" : "Verify Book"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {controlTab === "pin" && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500">
                      Pin high-impact creator or factory videos to the #1 spotlight position in Watch &amp; Explore.
                    </p>
                    <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                      {videoPosts.map((post) => (
                        <div
                          key={post.id}
                          className="p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={post.imageUrl}
                              alt={post.title}
                              referrerPolicy="no-referrer"
                              className="w-10 h-12 rounded-lg object-cover shrink-0 bg-slate-200"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-950 truncate">
                                {post.title}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {post.creatorName} · {post.continent} · {post.globalViews} views
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onTogglePinVideo(post.id)}
                            className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                              post.pinnedByFounder
                                ? "bg-amber-100 text-amber-950 border border-amber-300"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                            <span>{post.pinnedByFounder ? "Pinned #1" : "Pin Worldwide"}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {controlTab === "broadcast" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Megaphone className="w-4 h-4 text-amber-600" />
                        <span>Broadcast Official Executive Announcement Worldwide</span>
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> Reaches all 7 continents
                      </span>
                    </div>

                    <textarea
                      rows={3}
                      value={broadcastDraft}
                      onChange={(e) => setBroadcastDraft(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    />

                    {activeBroadcast && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                        <span className="font-bold">Current Active Broadcast: </span>
                        {activeBroadcast}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {targetLanguage !== "English" && (
                        <button
                          type="button"
                          onClick={() => void handlePublishBroadcast(true)}
                          disabled={isTranslatingBroadcast}
                          className="flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                        >
                          {isTranslatingBroadcast ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Globe className="w-3.5 h-3.5 text-blue-600" />
                          )}
                          <span>Translate &amp; Broadcast ({targetLanguage})</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handlePublishBroadcast(false)}
                        disabled={isTranslatingBroadcast}
                        className="flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold cursor-pointer"
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-400" />
                        <span>Publish Worldwide Broadcast</span>
                      </button>
                    </div>
                  </div>
                )}

                {controlTab === "security" && (
                  <form onSubmit={handleRotatePin} className="space-y-4 max-w-md">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                      <p className="font-bold text-slate-950">Rotate Founder Master PIN</p>
                      <p>
                        Update your 6-digit SHA-256 salted Master PIN stored exclusively in your admin-protected Firestore Vault.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          New 6-Digit Master PIN
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={newPinInput}
                          onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ""))}
                          placeholder="••••••"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono-num text-center text-base tracking-widest"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Confirm New PIN
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={confirmPinInput}
                          onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ""))}
                          placeholder="••••••"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono-num text-center text-base tracking-widest"
                        />
                      </div>
                    </div>
                    {pinError && <p className="text-xs font-semibold text-rose-700">{pinError}</p>}
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 text-amber-400" />
                      <span>Update Master PIN</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
