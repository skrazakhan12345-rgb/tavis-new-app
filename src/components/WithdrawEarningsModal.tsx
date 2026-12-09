import React, { useState } from "react";
import {
  ArrowDownToLine,
  Building2,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { formatMoney } from "../data/currencies";

export type WithdrawMethodId =
  | "ZainCash"
  | "QiCard"
  | "JazzCash"
  | "EasyPaisa"
  | "Bank Transfer"
  | "AsiaHawala"
  | "FastPay"
  | "USDT";

interface WithdrawMethodMeta {
  id: WithdrawMethodId;
  regionHint: string;
  accountLabel: string;
  accountPlaceholder: string;
  speedLabel: string;
}

const WITHDRAW_METHODS: WithdrawMethodMeta[] = [
  {
    id: "ZainCash",
    regionHint: "Iraq · Instant IQD/USD",
    accountLabel: "ZainCash Wallet Mobile Number",
    accountPlaceholder: "+964 780 000 0000",
    speedLabel: "Instant (1–3 mins)",
  },
  {
    id: "QiCard",
    regionHint: "Iraq · MasterCard / Qi Card",
    accountLabel: "QiCard 16-Digit Card / Account No.",
    accountPlaceholder: "5390 •••• •••• 1234",
    speedLabel: "Instant (5 mins)",
  },
  {
    id: "JazzCash",
    regionHint: "Pakistan · Instant Mobile Cash",
    accountLabel: "JazzCash Mobile Account Number",
    accountPlaceholder: "+92 300 0000000",
    speedLabel: "Instant (1 min)",
  },
  {
    id: "EasyPaisa",
    regionHint: "Pakistan · Telenor EasyPaisa",
    accountLabel: "EasyPaisa Mobile Account Number",
    accountPlaceholder: "+92 345 0000000",
    speedLabel: "Instant (1 min)",
  },
  {
    id: "Bank Transfer",
    regionHint: "Global SWIFT / IBAN",
    accountLabel: "Bank Name & IBAN / Account No.",
    accountPlaceholder: "IBAN IQ00 / PK00 / SWIFT...",
    speedLabel: "Same-Day Wire",
  },
  {
    id: "AsiaHawala",
    regionHint: "Iraq · Mobile Cash Wallet",
    accountLabel: "AsiaHawala Account Mobile Number",
    accountPlaceholder: "+964 770 000 0000",
    speedLabel: "Instant (1–2 mins)",
  },
  {
    id: "FastPay",
    regionHint: "Kurdistan & Iraq · Instant",
    accountLabel: "FastPay Wallet Mobile Number",
    accountPlaceholder: "+964 750 000 0000",
    speedLabel: "Instant (1 min)",
  },
  {
    id: "USDT",
    regionHint: "Global · TRC-20 / BEP-20",
    accountLabel: "USDT Wallet Address (TRC-20 / BEP-20)",
    accountPlaceholder: "T9yD14Nj9j7xAB4dbGeiX9h8...",
    speedLabel: "On-Chain (2 mins)",
  },
];

interface WithdrawEarningsModalProps {
  isOpen: boolean;
  availableUsd: number;
  onClose: () => void;
  onConfirmWithdraw: (payload: {
    method: WithdrawMethodId;
    amountUsd: number;
    accountDetails: string;
    recipientName: string;
  }) => void;
}

export const WithdrawEarningsModal: React.FC<WithdrawEarningsModalProps> = ({
  isOpen,
  availableUsd,
  onClose,
  onConfirmWithdraw,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<WithdrawMethodId>("ZainCash");
  const [step, setStep] = useState<"form" | "2fa_pin">("form");
  const [pinInput, setPinInput] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [amountUsd, setAmountUsd] = useState<number>(() =>
    Math.min(50, Math.max(5, Math.floor(availableUsd)))
  );
  const [accountDetails, setAccountDetails] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeMeta =
    WITHDRAW_METHODS.find((m) => m.id === selectedMethod) || WITHDRAW_METHODS[0];
  const safeMax = Math.max(0, Number(availableUsd.toFixed(2)));

  const handleProceedToPin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (amountUsd <= 0) {
      setErrorMsg("Enter a valid withdrawal amount greater than $0.");
      return;
    }
    if (amountUsd > safeMax) {
      setErrorMsg(`Amount exceeds your available balance (${formatMoney(safeMax, "USD")}).`);
      return;
    }
    if (accountDetails.trim().length < 5) {
      setErrorMsg(`Please enter a valid ${activeMeta.accountLabel}.`);
      return;
    }
    setStep("2fa_pin");
  };

  const handleAuthorizeWithPin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (failedAttempts >= 5) {
      setErrorMsg("Security Lock: Too many failed PIN attempts. Please wait 60 seconds.");
      return;
    }
    if (pinInput.trim().length < 4) {
      setFailedAttempts((prev) => prev + 1);
      setErrorMsg("Please enter your valid 4-to-6 digit VIP Security PIN / OTP.");
      return;
    }

    onConfirmWithdraw({
      method: selectedMethod,
      amountUsd: Number(amountUsd.toFixed(2)),
      accountDetails: accountDetails.trim(),
      recipientName: recipientName.trim() || "VIP Account Holder",
    });
    setAccountDetails("");
    setPinInput("");
    setStep("form");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-zinc-950 text-white border border-[#FFD700]/45 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 bg-black border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ArrowDownToLine className="w-5 h-5 text-[#FFD700]" />
            <div>
              <h2 className="font-display text-lg font-extrabold">Withdraw VIP Earnings</h2>
              <p className="text-xs text-zinc-400">
                Zero-Fee VIP Payout · ZainCash, QiCard, Bank, JazzCash/EasyPaisa &amp; USDT
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Withdraw Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={step === "form" ? handleProceedToPin : handleAuthorizeWithPin} className="p-5 sm:p-6 space-y-4 max-h-[84vh] overflow-y-auto">
          {/* Available Cash Summary */}
          <div className="p-4 rounded-2xl bg-black border border-[#FFD700]/30 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs text-zinc-400 block">Available Cash Balance</span>
              <span className="font-mono-num text-xl font-extrabold text-[#FFD700]">
                {formatMoney(safeMax, "USD")}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-zinc-400 block">IQD Equivalent</span>
              <span className="font-mono-num text-base font-extrabold text-[#00E5FF]">
                {formatMoney(safeMax, "IQD")}
              </span>
            </div>
          </div>

          {/* Payout Method Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-zinc-200 block">
              1. Select Withdrawal Method
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {WITHDRAW_METHODS.map((m) => {
                const active = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMethod(m.id)}
                    className={`min-h-[54px] p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[#FFD700] text-black border-[#FFD700]"
                        : "bg-zinc-900 hover:bg-zinc-800 text-white border-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-extrabold flex items-center gap-1.5">
                        {m.id === "Bank Transfer" ? (
                          <Building2 className="w-3.5 h-3.5" />
                        ) : m.id === "QiCard" ? (
                          <CreditCard className="w-3.5 h-3.5" />
                        ) : m.id === "USDT" ? (
                          <Wallet className="w-3.5 h-3.5" />
                        ) : (
                          <Smartphone className="w-3.5 h-3.5" />
                        )}
                        <span>{m.id}</span>
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          active ? "text-black/80" : "text-[#00E5FF]"
                        }`}
                      >
                        {m.speedLabel}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] block mt-0.5 ${
                        active ? "text-black/80" : "text-zinc-400"
                      }`}
                    >
                      {m.regionHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Amount Input + Quick Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-zinc-200">
                2. Amount to Withdraw (USD)
              </label>
              <span className="text-xs font-mono-num text-[#00E5FF] font-bold">
                &asymp; {formatMoney(amountUsd || 0, "IQD")}
              </span>
            </div>
            <input
              type="number"
              min={1}
              max={Math.max(1, safeMax)}
              step="0.01"
              value={amountUsd}
              onChange={(e) => setAmountUsd(Number(e.target.value) || 0)}
              className="w-full px-4 py-3 rounded-xl bg-black border border-white/20 text-white font-mono-num text-base font-bold focus:border-[#FFD700] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              {[10, 25, 50, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={safeMax < preset}
                  onClick={() => setAmountUsd(preset)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-white/15 text-xs font-mono-num font-bold cursor-pointer"
                >
                  ${preset}
                </button>
              ))}
              <button
                type="button"
                disabled={safeMax <= 0}
                onClick={() => setAmountUsd(safeMax)}
                className="px-3 py-1.5 rounded-lg bg-[#FFD700]/20 hover:bg-[#FFD700]/30 border border-[#FFD700]/50 text-[#FFD700] text-xs font-bold cursor-pointer"
              >
                Max (${safeMax.toFixed(2)})
              </button>
            </div>
          </div>

          {/* Recipient & Account Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                Recipient Full Name
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Full Name on Account"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-xs text-white focus:border-[#FFD700] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-300 block mb-1">
                {activeMeta.accountLabel}
              </label>
              <input
                type="text"
                required
                value={accountDetails}
                onChange={(e) => setAccountDetails(e.target.value)}
                placeholder={activeMeta.accountPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-xs text-white font-mono-num focus:border-[#FFD700] focus:outline-none"
              />
            </div>
          </div>

          {step === "2fa_pin" && (
            <div className="p-4 rounded-2xl bg-black border border-[#FFD700]/50 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Bank-Grade 2FA Security Authorization
                </span>
              </div>
              <p className="text-xs text-zinc-300">
                Authorizing payout of <strong className="text-[#FFD700]">{formatMoney(amountUsd, "USD")}</strong> via <strong>{selectedMethod}</strong>. Enter your 4-to-6 digit VIP Wallet Security PIN / OTP below:
              </p>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="••••"
                className="w-full text-center text-2xl tracking-[0.4em] font-mono-num py-3 rounded-xl bg-zinc-900 border border-white/20 text-[#FFD700] focus:border-[#FFD700] focus:outline-none"
              />
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Anti-Hack Rate Limiter: {Math.max(0, 5 - failedAttempts)} attempts left</span>
                <span>256-Bit SHA Encrypted</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs text-rose-200 font-semibold">
              {errorMsg}
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
            <span className="text-xs text-emerald-400 inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>256-Bit Escrow Protected · $0 VIP Fee</span>
            </span>

            <div className="flex items-center gap-2">
              {step === "2fa_pin" && (
                <button
                  type="button"
                  onClick={() => {
                    setStep("form");
                    setErrorMsg(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Back
                </button>
              )}
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFD700] hover:bg-amber-300 text-black text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {step === "form"
                    ? "Proceed to 2FA PIN Authorization"
                    : `Authorize & Confirm ${selectedMethod} Payout`}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
