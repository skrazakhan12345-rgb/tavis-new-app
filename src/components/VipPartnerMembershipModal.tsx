import React, { useState } from "react";
import {
  X,
  Crown,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Building2,
  Search,
  TrendingUp,
  CreditCard,
  Loader2,
  Lock,
  ArrowRight,
} from "lucide-react";
import { formatMoney } from "../data/currencies";
import { PAYMENT_PROVIDERS, UserProfile } from "../types/user";

interface VipPartnerMembershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  currencyCode: string;
  escrowBalanceUsd: number;
  onUpgradeVipPartner: (opts: {
    paymentMethod: string;
    amountUsd: number;
  }) => Promise<void>;
}

export const VIP_PARTNER_MONTHLY_USD = 19.99;

export const VipPartnerMembershipModal: React.FC<VipPartnerMembershipModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  currencyCode,
  escrowBalanceUsd,
  onUpgradeVipPartner,
}) => {
  const [paymentMethod, setPaymentMethod] = useState("Apple Pay / Google Pay");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const isAlreadyVip = Boolean(userProfile?.isVipPartner);

  const handleConfirmUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await onUpgradeVipPartner({
        paymentMethod,
        amountUsd: VIP_PARTNER_MONTHLY_USD,
      });
      setFeedback("Verified VIP Partner Membership activated with Golden Crown Badge!");
      window.setTimeout(() => {
        onClose();
      }, 1800);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden my-auto">
        {/* Golden VIP Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Crown className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight">
                  Verified VIP Partner
                </h2>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 uppercase tracking-wider">
                  Official
                </span>
              </div>
              <p className="text-xs text-amber-200/90 mt-0.5">
                Exclusively for Global Factories, Wholesalers &amp; Flagship Brands
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            aria-label="Close VIP Partner Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirmUpgrade} className="p-6 space-y-5">
          {/* Active Partner Status Banner */}
          {isAlreadyVip && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 font-bold">
                <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Your Account has Active Verified VIP Partner Status</span>
              </div>
              <span className="text-emerald-700 font-bold">Golden Badge Active</span>
            </div>
          )}

          {feedback && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Pricing Card with 180+ Local Currency Auto-Detection */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                VIP Partner Membership Rate
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono-num text-3xl font-extrabold text-slate-950">
                  ${VIP_PARTNER_MONTHLY_USD}
                </span>
                <span className="text-xs text-slate-500 font-medium">/ month</span>
              </div>
              <p className="text-xs font-mono-num text-emerald-700 font-bold mt-1">
                Auto-converted: {formatMoney(VIP_PARTNER_MONTHLY_USD, currencyCode)} ({currencyCode})
              </p>
            </div>

            <div className="text-xs sm:text-right space-y-0.5 text-slate-600 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
              <span className="font-semibold text-slate-900 block">Cancel or renew anytime</span>
              <span className="text-[11px] text-slate-500 block">100% routes to Shakeel Raza Founder Vault</span>
            </div>
          </div>

          {/* Key Exclusive VIP Partner Privileges */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Verified Partner Privileges across 7 Continents
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
              <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-950">
                  <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Golden VIP Crown Badge</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Visible across your factory profile, product catalog, video posts, and store listings.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-950">
                  <Search className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Priority Top Search Rank</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Ranked above standard listings when buyers snap photos or speak product queries in 100+ languages.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-950">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Highest Buyer Trust</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Verified factory credential reduces buyer hesitation, driving up to 3.8x higher Safe Escrow orders.
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-950">
                  <TrendingUp className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Wholesale Lead Alerts</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Priority notifications for large container inquiries, reseller drops, and direct factory RFQs.
                </p>
              </div>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Select Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium"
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

          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              256-bit encrypted checkout. 100% of VIP membership revenue routes directly to Founder Shakeel Raza.
            </span>
          </div>

          {/* Submit Action */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Crown className="w-4 h-4 text-amber-400" />
            )}
            <span>
              {isAlreadyVip ? "Renew VIP Partner" : "Activate Verified VIP Partner"} ·{" "}
              {formatMoney(VIP_PARTNER_MONTHLY_USD, currencyCode)}
            </span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </form>
      </div>
    </div>
  );
};
