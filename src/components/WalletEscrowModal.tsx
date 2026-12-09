import React, { useEffect, useState } from "react";
import {
  X,
  ShieldCheck,
  Lock,
  CreditCard,
  Plus,
  CheckCircle2,
  Fingerprint,
  Clock,
  Video,
  ShieldAlert,
  Calculator,
  FileSpreadsheet,
} from "lucide-react";
import { EscrowTransaction } from "../data/tavisData";
import { formatMoney } from "../data/currencies";
import { ConnectedPaymentMethod, PAYMENT_PROVIDERS } from "../types/user";
import { auth } from "../firebase";
import { SmartBusinessCalculator } from "./SmartBusinessCalculator";
import { SmartMiniExcelLedger } from "./SmartMiniExcelLedger";
import { LiveCameraCaptureBox } from "./LiveCameraCaptureBox";

interface WalletEscrowModalProps {
  isOpen: boolean;
  onClose: () => void;
  escrowBalanceUsd: number;
  totalEarnedUsd: number;
  currencyCode: string;
  targetLanguage?: string;
  transactions: EscrowTransaction[];
  paymentMethods: ConnectedPaymentMethod[];
  biometricEnabled: boolean;
  twoFactorEnabled: boolean;
  onToggleSecurity: (field: "biometricEnabled" | "twoFactorEnabled") => void;
  onAddPaymentMethod: (provider: string, labelMasked: string) => void;
  onReleaseEscrow: (txId: string) => void;
  onTopUpWallet: (amountUsd: number, provider: string) => void;
  onUploadInspectionVideo?: (txId: string, videoUrl: string) => void;
  onUploadPackingVideo?: (txId: string, packingVideoUrl: string) => void;
  onTriggerFraudFreeze?: (txId: string) => void;
  onSendLedgerInbox?: (summaryText: string, recipientName: string) => void;
}

function formatCountdown(targetMs?: number, nowMs = Date.now()): string {
  const effective = targetMs || nowMs + 72 * 3600 * 1000;
  const diff = Math.max(0, effective - nowMs);
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${hrs}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

export const WalletEscrowModal: React.FC<WalletEscrowModalProps> = ({
  isOpen,
  onClose,
  escrowBalanceUsd,
  totalEarnedUsd,
  currencyCode,
  targetLanguage = "English",
  transactions,
  paymentMethods,
  biometricEnabled,
  twoFactorEnabled,
  onToggleSecurity,
  onAddPaymentMethod,
  onReleaseEscrow,
  onTopUpWallet,
  onUploadInspectionVideo,
  onUploadPackingVideo,
  onTriggerFraudFreeze,
  onSendLedgerInbox,
}) => {
  const [newProvider, setNewProvider] = useState(PAYMENT_PROVIDERS[0].provider);
  const [newLabel, setNewLabel] = useState("");
  const [topUpUsd, setTopUpUsd] = useState(50);
  const [activeTool, setActiveTool] = useState<"none" | "calc" | "excel">("none");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [expandedPackingTxId, setExpandedPackingTxId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    onAddPaymentMethod(newProvider, newLabel.trim());
    setNewLabel("");
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg font-bold">
                Safe Escrow Wallet &amp; Global Gateways
              </h2>
              <p className="text-xs text-slate-300">
                256-Bit Encrypted &amp; Bank-Grade Protected · 5% Safe Escrow + Auto-Release Timer
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Wallet"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Balances & Bank-Grade Shield */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-slate-950 text-white">
              <span className="text-xs text-slate-300 block">Safe Escrow Balance</span>
              <span className="font-mono-num text-2xl font-extrabold text-emerald-400 mt-1 block">
                {formatMoney(escrowBalanceUsd, currencyCode)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-xs text-slate-500 block">Creator &amp; Trade Earnings</span>
              <span className="font-mono-num text-2xl font-extrabold text-slate-950 mt-1 block">
                {formatMoney(totalEarnedUsd, currencyCode)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col justify-between">
              <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>256-Bit Bank Protected</span>
              </span>
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => onToggleSecurity("biometricEnabled")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                    biometricEnabled ? "bg-emerald-700 text-white" : "bg-white text-slate-700"
                  }`}
                >
                  <Fingerprint className="w-3 h-3" />
                  <span>Biometric {biometricEnabled ? "ON" : "OFF"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSecurity("twoFactorEnabled")}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    twoFactorEnabled ? "bg-emerald-700 text-white" : "bg-white text-slate-700"
                  }`}
                >
                  2FA {twoFactorEnabled ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </div>

          {/* Built-in Business Tools Strip: Voice Currency Calculator & Smart Mini-Excel */}
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-slate-900 text-white">
            <span className="text-xs font-extrabold text-[#FFD700] mr-auto">
              2050 Business Tools:
            </span>
            <button
              type="button"
              onClick={() => setActiveTool((t) => (t === "calc" ? "none" : "calc"))}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                activeTool === "calc" ? "bg-[#FFD700] text-black" : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Voice Currency Calculator (IQD / PKR / USD)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool((t) => (t === "excel" ? "none" : "excel"))}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                activeTool === "excel" ? "bg-emerald-500 text-black" : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Mini-Excel Credit &amp; Billing Book</span>
            </button>
          </div>

          {activeTool === "calc" && (
            <SmartBusinessCalculator currencyCode={currencyCode} targetLanguage={targetLanguage} />
          )}

          {activeTool === "excel" && (
            <SmartMiniExcelLedger
              currencyCode={currencyCode}
              ownerUid={auth.currentUser?.uid}
              onSendToTavisInbox={onSendLedgerInbox}
            />
          )}

          {/* Instant Wallet Deposit */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <strong className="text-slate-950 block">Instant Safe Escrow Top-Up</strong>
              <span className="text-slate-600">
                Fund once, pay globally with 1 tap across 180+ currencies.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={topUpUsd}
                onChange={(e) => setTopUpUsd(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono-num font-bold"
              >
                {[25, 50, 100, 250, 500].map((v) => (
                  <option key={v} value={v}>
                    {formatMoney(v, currencyCode)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onTopUpWallet(topUpUsd, newProvider)}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-slate-950 text-white text-xs font-bold cursor-pointer"
              >
                + Deposit via {newProvider.split(" ")[0]}
              </button>
            </div>
          </div>

          {/* Connect Global Payment Gateway */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-950 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <span>Connected Global &amp; Local Payment Methods</span>
            </h3>
            <form onSubmit={handleConnect} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={newProvider}
                onChange={(e) => setNewProvider(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
              >
                {PAYMENT_PROVIDERS.map((p) => (
                  <option key={p.provider} value={p.provider}>
                    {p.provider} ({p.regionHint})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Account / Last 4 digits (e.g. •••• 4242)"
                className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Connect Method</span>
              </button>
            </form>

            {paymentMethods.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {paymentMethods.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <strong className="text-slate-950 block">{m.provider}</strong>
                      <span className="font-mono-num text-slate-600">{m.labelMasked}</span>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Safe Escrow Ledger with Auto-Release Timer, Video Inspection Proof & Instant Freeze */}
          <div className="space-y-2">
            <h3 className="font-display text-sm font-bold text-slate-950">
              Recent Escrow &amp; Platform Ledger
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {transactions.map((tx) => {
                const isHeld = tx.status === "Escrow Held (256-Bit)";
                const isFrozen = tx.status === "Dispute Guard" || tx.fraudFreezeTriggered;
                const hasPackingProof = Boolean(tx.packingVideoUrl || tx.inspectionVideoUrl);
                const needsPackingLock = isHeld && (!tx.txCategory || tx.txCategory === "trade");
                const releaseLocked = needsPackingLock && !hasPackingProof;
                return (
                  <div
                    key={tx.id}
                    className={`p-3.5 space-y-3 text-xs ${
                      isFrozen ? "bg-rose-50/70" : ""
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <strong className="text-slate-950 block truncate">{tx.title}</strong>
                        <span className="text-slate-500 block">
                          {tx.counterparty} · {tx.paymentMethod || "Safe Escrow"} · Fee{" "}
                          {formatMoney(tx.platformFeeUsd, currencyCode)}
                        </span>
                        {tx.gpsPinLabel && (
                          <span className="text-[11px] text-blue-700 font-semibold block">
                            📍 {tx.gpsPinLabel} {tx.buyerPhone ? `· ${tx.buyerPhone}` : ""}
                          </span>
                        )}
                        {isHeld && (
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-mono-num font-bold text-[10px] inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>Auto-Release: {formatCountdown(tx.autoReleaseAtMs, nowMs)}</span>
                            </span>
                            {hasPackingProof ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] inline-flex items-center gap-1">
                                <Video className="w-3 h-3" />
                                <span>5s Live Packing Video Verified ✓</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-900 font-bold text-[10px] inline-flex items-center gap-1">
                                <Video className="w-3 h-3" />
                                <span>5s Live Packing Video Required</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="font-mono-num font-bold text-slate-950">
                          {formatMoney(tx.amountUsd, currencyCode)}
                        </span>
                        {isHeld ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPackingTxId((cur) => (cur === tx.id ? null : tx.id))
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold cursor-pointer inline-flex items-center gap-1"
                            >
                              <Video className="w-3 h-3 text-blue-600" />
                              <span>{hasPackingProof ? "Packing Proof ✓" : "Record 5s Packing"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onTriggerFraudFreeze?.(tx.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Freeze funds & lock fraud attempt immediately"
                            >
                              <ShieldAlert className="w-3 h-3" />
                              <span>Fraud Freeze</span>
                            </button>
                            <button
                              type="button"
                              disabled={releaseLocked}
                              onClick={() => onReleaseEscrow(tx.id)}
                              title={
                                releaseLocked
                                  ? "Record 5-second live packing video before releasing shipping escrow"
                                  : "Confirm shipped & release Safe Escrow funds"
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold cursor-pointer"
                            >
                              {releaseLocked ? "Pack Video Needed" : "Confirm Shipped & Release"}
                            </button>
                          </>
                        ) : (
                          <span
                            className={`font-semibold ${
                              isFrozen ? "text-rose-700" : "text-emerald-700"
                            }`}
                          >
                            {tx.status}
                          </span>
                        )}
                      </div>
                    </div>

                    {isHeld && expandedPackingTxId === tx.id && (
                      <LiveCameraCaptureBox
                        mode="packing_5s"
                        compact
                        storageFolder="escrow_packing_videos"
                        existingProofUrl={tx.packingVideoUrl || tx.inspectionVideoUrl || null}
                        onVerified={(res) => {
                          if (onUploadPackingVideo) {
                            onUploadPackingVideo(tx.id, res.storageUrl);
                          } else {
                            onUploadInspectionVideo?.(tx.id, res.storageUrl);
                          }
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
