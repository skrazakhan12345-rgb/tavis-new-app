import React, { useState } from "react";
import {
  X,
  ShieldCheck,
  Volume2,
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  Phone,
  Truck,
  Zap,
} from "lucide-react";
import { formatMoney } from "../data/currencies";
import { PAYMENT_PROVIDERS } from "../types/user";

export interface EscrowTargetItem {
  id: string;
  title: string;
  counterparty: string;
  unitPriceUsd: number;
  defaultQty?: number;
  ctaLabel?: string;
}

interface EscrowCheckoutModalProps {
  item: EscrowTargetItem | null;
  currencyCode: string;
  targetLanguage: string;
  escrowBalanceUsd: number;
  commissionPct?: number;
  defaultPhone?: string;
  onClose: () => void;
  onConfirmPayment: (payload: {
    item: EscrowTargetItem;
    quantity: number;
    subtotalUsd: number;
    feeUsd: number;
    totalUsd: number;
    paymentMethod: string;
    buyerPhone?: string;
    gpsPinLabel?: string;
    paymentMode?: "cod" | "safe_escrow";
  }) => Promise<void>;
}

export const EscrowCheckoutModal: React.FC<EscrowCheckoutModalProps> = ({
  item,
  currencyCode,
  targetLanguage,
  escrowBalanceUsd,
  commissionPct = 5,
  defaultPhone = "",
  onClose,
  onConfirmPayment,
}) => {
  const [quantity, setQuantity] = useState(item?.defaultQty || 1);
  const [expressMode, setExpressMode] = useState<"safe_escrow" | "cod">("safe_escrow");
  const [paymentMethod, setPaymentMethod] = useState("Apple Pay / Google Pay");
  const [buyerPhone, setBuyerPhone] = useState(defaultPhone);
  const [gpsPinLabel, setGpsPinLabel] = useState("");
  const [gpsLocating, setGpsLocating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);

  React.useEffect(() => {
    setQuantity(item?.defaultQty || 1);
    setFormError(null);
  }, [item]);

  if (!item) return null;

  const activePct = expressMode === "cod" ? 0 : Math.max(5, Number(commissionPct) || 5);
  const rate = activePct / 100;
  const subtotalUsd = Number((item.unitPriceUsd * quantity).toFixed(2));
  const platformFeeUsd = Number((subtotalUsd * rate).toFixed(2));
  const totalUsd = Number((subtotalUsd + platformFeeUsd).toFixed(2));

  const handleAutoGpsPin = () => {
    setFormError(null);
    if (!navigator.geolocation) {
      setGpsPinLabel("GPS Auto-Pin · Current City Zone (Express Rider)");
      return;
    }
    setGpsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        setGpsPinLabel(`GPS Pin: ${lat}, ${lng} (±${Math.round(pos.coords.accuracy || 15)}m)`);
        setGpsLocating(false);
      },
      () => {
        setGpsPinLabel("Auto-Pin Location · Nearest Street Rider Zone");
        setGpsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const speakGuide = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const modeLabel =
      expressMode === "cod" ? "Cash on Delivery with fastest dispatch" : "5% Safe Escrow Protection";
    const utter = new SpeechSynthesisUtterance(
      `TAVIS 5-Second Express Checkout for ${item.title}. ${modeLabel}. Total is ${formatMoney(
        totalUsd,
        currencyCode
      )}. Just enter your phone and tap Auto-GPS pin to order immediately.`
    );
    utter.onstart = () => setVoiceActive(true);
    utter.onend = () => setVoiceActive(false);
    window.speechSynthesis.speak(utter);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanPhone = buyerPhone.trim();
    const cleanPin = gpsPinLabel.trim() || "Auto-GPS Express Pin · Nearest Delivery Hub";
    if (cleanPhone.length < 5) {
      setFormError("Enter your phone number for 5-second order & rider dispatch.");
      return;
    }

    setSubmitting(true);
    try {
      void fetch("/api/orders/fast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerPhone: cleanPhone,
          gpsPinLabel: cleanPin,
          itemTitle: item.title,
          totalUsd,
          paymentMode: expressMode,
        }),
      }).catch(() => {});

      await onConfirmPayment({
        item,
        quantity,
        subtotalUsd,
        feeUsd: platformFeeUsd,
        totalUsd,
        paymentMethod: expressMode === "cod" ? "Cash on Delivery (COD)" : paymentMethod,
        buyerPhone: cleanPhone,
        gpsPinLabel: cleanPin,
        paymentMode: expressMode,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Zap className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold">
                5-Second Express Buyer Checkout
              </h2>
              <p className="text-[11px] text-slate-300">
                No Account Needed · Fastest Dispatch · Cash on Delivery or 5% Safe Escrow
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            aria-label="Close Checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-blue-700 block">
                {item.counterparty}
              </span>
              <h3 className="font-display text-base font-bold text-slate-950 mt-0.5">
                {item.title}
              </h3>
              <span className="font-mono-num text-xs text-slate-600 mt-1 block">
                Unit rate: {formatMoney(item.unitPriceUsd, currencyCode)}
              </span>
            </div>
            <button
              type="button"
              onClick={speakGuide}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                voiceActive
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white border-slate-200 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Voice ({targetLanguage})</span>
            </button>
          </div>

          {/* 5-Second Phone + 1-Tap Auto-GPS Delivery Pin */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-emerald-700" />
                <span>Instant Dispatch Details (5 Seconds)</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                Zero Registration
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Mobile / WhatsApp Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="+964 780... / +92 300... / +1..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono-num focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                1-Tap Auto-GPS Delivery Pin
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={gpsPinLabel}
                  onChange={(e) => setGpsPinLabel(e.target.value)}
                  placeholder="Tap Pin GPS or enter street / landmark..."
                  className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleAutoGpsPin}
                  disabled={gpsLocating}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {gpsLocating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5" />
                  )}
                  <span>1-Tap GPS Pin</span>
                </button>
              </div>
            </div>
          </div>

          {/* Payment Protection Switch: COD vs 5% Safe Escrow */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setExpressMode("safe_escrow")}
              className={`p-3 rounded-2xl border text-left cursor-pointer transition-colors ${
                expressMode === "safe_escrow"
                  ? "bg-slate-950 text-white border-slate-950"
                  : "bg-white text-slate-800 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span className="text-xs font-extrabold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>5% Safe Escrow</span>
              </span>
              <span className="text-[10px] opacity-80 block mt-0.5">
                Funds locked till verified delivery
              </span>
            </button>
            <button
              type="button"
              onClick={() => setExpressMode("cod")}
              className={`p-3 rounded-2xl border text-left cursor-pointer transition-colors ${
                expressMode === "cod"
                  ? "bg-slate-950 text-white border-slate-950"
                  : "bg-white text-slate-800 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span className="text-xs font-extrabold flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-amber-400" />
                <span>Cash on Delivery</span>
              </span>
              <span className="text-[10px] opacity-80 block mt-0.5">
                Pay rider at door · Fastest Dispatch
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity / Units
              </label>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="min-h-[42px] px-3.5 bg-slate-50 hover:bg-slate-100 font-bold text-slate-800 cursor-pointer"
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full text-center font-mono-num text-sm font-bold py-2 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="min-h-[42px] px-3.5 bg-slate-50 hover:bg-slate-100 font-bold text-slate-800 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {expressMode === "safe_escrow" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Global / Local Payment Gateway
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium"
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
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span>Order Subtotal</span>
              <span className="font-mono-num font-semibold text-slate-950">
                {formatMoney(subtotalUsd, currencyCode)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>
                {expressMode === "cod"
                  ? "Express Dispatch Fee"
                  : `TAVIS Safe Escrow Protection (${activePct}%)`}
              </span>
              <span className="font-mono-num font-semibold text-emerald-700">
                {formatMoney(platformFeeUsd, currencyCode)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-bold text-slate-950">
              <span>{expressMode === "cod" ? "Pay Cash on Delivery" : "Total Escrow Protected"}</span>
              <span className="font-mono-num text-base">
                {formatMoney(totalUsd, currencyCode)}
              </span>
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-semibold">
              {formError}
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-slate-600">
            <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Anti-fraud AI monitors every order. Safe Escrow funds auto-protect until inspection proof passes.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>
              {expressMode === "cod"
                ? `Place Instant COD Order · ${formatMoney(totalUsd, currencyCode)}`
                : `${item.ctaLabel || "Confirm 5% Safe Escrow"} · ${formatMoney(totalUsd, currencyCode)}`}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
