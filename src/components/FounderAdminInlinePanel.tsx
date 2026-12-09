import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Crown,
  KeyRound,
  Loader2,
  Lock,
  Megaphone,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Users,
  Video,
  Wallet,
  XCircle,
} from "lucide-react";
import { formatMoney } from "../data/currencies";
import { getUiStrings } from "../data/i18n";

export interface AdminWithdrawalRecord {
  id: string;
  userId: string;
  userName: string;
  userHandle: string;
  method: "ZainCash" | "QiCard" | "Bank Transfer" | "JazzCash / EasyPaisa" | "USDT";
  amountUsd: number;
  accountDetails: string;
  recipientName: string;
  status: "Pending Review" | "Approved & Paid" | "Rejected (Refunded)";
  createdAtLabel: string;
  createdAtMs: number;
}

export interface AdminUserSummary {
  uid: string;
  displayName: string;
  handle: string;
  email?: string;
  role: string;
  continent: string;
  referralCode: string;
  createdAtLabel: string;
}

interface FounderAdminInlinePanelProps {
  currencyCode: string;
  targetLanguage: string;
  activeBroadcast: string | null;
  localVideosCount: number;
  localEscrowBalanceUsd: number;
  onBroadcastAnnouncement: (msg: string) => void;
  onWithdrawalDecisionSynced?: (
    request: AdminWithdrawalRecord,
    decision: "approve" | "reject"
  ) => void;
  onOpenFullFounderPortal?: () => void;
}

export const FounderAdminInlinePanel: React.FC<FounderAdminInlinePanelProps> = ({
  currencyCode,
  targetLanguage,
  activeBroadcast,
  localVideosCount,
  localEscrowBalanceUsd,
  onBroadcastAnnouncement,
  onWithdrawalDecisionSynced,
  onOpenFullFounderPortal,
}) => {
  const ui = getUiStrings(targetLanguage);
  const [unlockedPin, setUnlockedPin] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [needsPinSetup, setNeedsPinSetup] = useState(false);
  const [hasEnvPin, setHasEnvPin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const [totalUsers, setTotalUsers] = useState(1420);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawalRecord[]>([]);
  const [announcementDraft, setAnnouncementDraft] = useState(activeBroadcast || "");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [publishingAnnouncement, setPublishingAnnouncement] = useState(false);

  useEffect(() => {
    setAnnouncementDraft(activeBroadcast || "");
  }, [activeBroadcast]);

  useEffect(() => {
    let active = true;
    void fetch("/api/founder/check-env-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { hasEnvPin?: boolean; needsPinSetup?: boolean } | null) => {
        if (!active || !data) return;
        setHasEnvPin(Boolean(data.hasEnvPin));
        setNeedsPinSetup(Boolean(data.needsPinSetup));
      })
      .catch(() => {
        // Keep PIN prompt ready safely
      });
    return () => {
      active = false;
    };
  }, []);

  const loadOverviewWithPin = async (pinToUse: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinToUse }),
      });
      const data = await res.json();
      if (!res.ok || !data.authorized) {
        setNeedsPinSetup(Boolean(data.needsPinSetup));
        throw new Error(data.error || "Invalid Founder Master PIN.");
      }
      setUnlockedPin(pinToUse);
      setTotalUsers(Number(data.totalUsers) || 1420);
      setUsers(Array.isArray(data.users) ? data.users : []);
      setWithdrawals(Array.isArray(data.withdrawalRequests) ? data.withdrawalRequests : []);
      if (typeof data.announcement === "string" && data.announcement) {
        setAnnouncementDraft(data.announcement);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not unlock Founder Admin.");
    } finally {
      setLoading(false);
    }
  };

  const handleSetupPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!/^\d{6}$/.test(pinInput.trim())) {
      setErrorMsg("Enter a 6-digit numeric Master PIN.");
      return;
    }
    if (pinInput.trim() !== confirmPinInput.trim()) {
      setErrorMsg("PINs do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/setup-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to initialize Master PIN.");
      setNeedsPinSetup(false);
      await loadOverviewWithPin(pinInput.trim());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save Master PIN.");
      setLoading(false);
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await loadOverviewWithPin(pinInput.trim());
  };

  const handleDecision = async (reqItem: AdminWithdrawalRecord, decision: "approve" | "reject") => {
    if (!unlockedPin) return;
    setProcessingId(reqItem.id);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/withdrawals/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: unlockedPin,
          requestId: reqItem.id,
          decision,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update withdrawal.");
      if (Array.isArray(data.withdrawalRequests)) {
        setWithdrawals(data.withdrawalRequests);
      }
      if (data.updated) {
        onWithdrawalDecisionSynced?.(data.updated as AdminWithdrawalRecord, decision);
      }
      setStatusToast(
        decision === "approve"
          ? `Approved ${formatMoney(reqItem.amountUsd, "USD")} payout via ${reqItem.method}!`
          : `Rejected ${reqItem.method} request & refunded ${formatMoney(reqItem.amountUsd, "USD")}.`
      );
      window.setTimeout(() => setStatusToast(null), 3200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not process withdrawal decision.");
    } finally {
      setProcessingId(null);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockedPin || !announcementDraft.trim()) return;
    setPublishingAnnouncement(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/announcement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: unlockedPin,
          message: announcementDraft.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish announcement.");
      onBroadcastAnnouncement(data.announcement);
      setStatusToast("Global announcement published live to all TAVIS users!");
      window.setTimeout(() => setStatusToast(null), 3200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to publish announcement.");
    } finally {
      setPublishingAnnouncement(false);
    }
  };

  const pendingCount = withdrawals.filter((w) => w.status === "Pending Review").length;
  const approvedSumUsd = withdrawals
    .filter((w) => w.status === "Approved & Paid")
    .reduce((acc, w) => acc + (Number(w.amountUsd) || 0), 0);

  if (!unlockedPin) {
    return (
      <div className="p-5 sm:p-6 rounded-3xl bg-black border border-[#FFD700]/45 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFD700]/15 border border-[#FFD700]/50 flex items-center justify-center">
              <Crown className="w-5 h-5 text-[#FFD700]" />
            </div>
            <div>
              <h4 className="font-display text-base font-extrabold text-white">
                {ui.founderDashboardTitle}
              </h4>
              <p className="text-xs text-zinc-400">
                {hasEnvPin
                  ? "Protected by FOUNDER_MASTER_PIN · Shakeel Raza Sovereign Access"
                  : needsPinSetup
                  ? "Create a 6-digit Founder Master PIN to secure admin controls"
                  : "Enter your 6-digit Founder Master PIN to manage payouts & platform stats"}
              </p>
            </div>
          </div>
          {onOpenFullFounderPortal && (
            <button
              type="button"
              onClick={onOpenFullFounderPortal}
              className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-bold text-[#00E5FF] cursor-pointer"
            >
              Open Full Executive Portal
            </button>
          )}
        </div>

        <form
          onSubmit={needsPinSetup ? handleSetupPin : handleUnlockSubmit}
          className="p-4 rounded-2xl bg-zinc-900 border border-white/10 space-y-3 max-w-md"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#FFD700]">
            <Lock className="w-4 h-4" />
            <span>
              {needsPinSetup ? "Set 6-Digit Founder Master PIN" : "Verify Founder Master PIN"}
            </span>
          </div>

          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder={hasEnvPin ? "Enter FOUNDER_MASTER_PIN" : "Enter 6-digit PIN"}
            className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-sm font-mono-num text-white focus:border-[#FFD700] focus:outline-none"
          />

          {needsPinSetup && (
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={confirmPinInput}
              onChange={(e) => setConfirmPinInput(e.target.value)}
              placeholder="Confirm 6-digit PIN"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-sm font-mono-num text-white focus:border-[#FFD700] focus:outline-none"
            />
          )}

          {errorMsg && (
            <p className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FFD700] hover:bg-amber-300 text-black text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            <span>{needsPinSetup ? "Initialize & Unlock Dashboard" : "Unlock Admin Dashboard"}</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-3xl bg-black border border-[#FFD700]/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div>
            <h4 className="font-display text-sm sm:text-base font-extrabold text-[#FFD700]">
              {ui.founderDashboardTitle} · Unlocked
            </h4>
            <p className="text-[11px] text-zinc-400">
              Live users, pending payouts &amp; global announcements
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadOverviewWithPin(unlockedPin)}
            className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          {onOpenFullFounderPortal && (
            <button
              type="button"
              onClick={onOpenFullFounderPortal}
              className="px-3 py-1.5 rounded-xl bg-[#FFD700] text-black text-xs font-extrabold cursor-pointer"
            >
              Full Executive Portal
            </button>
          )}
        </div>
      </div>

      {statusToast && (
        <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-400/50 text-xs font-semibold text-emerald-100 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusToast}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-2xl bg-rose-950/70 border border-rose-500/50 text-xs font-semibold text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Live Platform Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-black border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{ui.totalUsers}</span>
            <Users className="w-3.5 h-3.5 text-[#00E5FF]" />
          </div>
          <p className="font-mono-num text-xl font-extrabold text-white">
            {totalUsers.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-400">7 Continents Active</p>
        </div>

        <div className="p-4 rounded-2xl bg-black border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{ui.pendingWithdrawals}</span>
            <Wallet className="w-3.5 h-3.5 text-[#FFD700]" />
          </div>
          <p className="font-mono-num text-xl font-extrabold text-[#FFD700]">{pendingCount}</p>
          <p className="text-[11px] text-zinc-400">Awaiting review</p>
        </div>

        <div className="p-4 rounded-2xl bg-black border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Approved Payouts</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <p className="font-mono-num text-xl font-extrabold text-emerald-400">
            {formatMoney(approvedSumUsd, currencyCode)}
          </p>
          <p className="text-[11px] text-zinc-400">Escrow {formatMoney(localEscrowBalanceUsd, currencyCode)}</p>
        </div>

        <div className="p-4 rounded-2xl bg-black border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Active Videos</span>
            <Video className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <p className="font-mono-num text-xl font-extrabold text-white">{localVideosCount}</p>
          <p className="text-[11px] text-[#00E5FF]">HD Vertical Showcase</p>
        </div>
      </div>

      {/* Withdrawal Requests Queue (Approve / Reject) */}
      <div className="rounded-3xl bg-black border border-white/15 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <h5 className="font-display text-sm font-extrabold text-white">
            Withdrawal Requests (ZainCash, QiCard, JazzCash, EasyPaisa, USDT)
          </h5>
          <span className="text-xs font-mono-num text-[#FFD700] font-bold">
            {withdrawals.length} Total
          </span>
        </div>

        <div className="divide-y divide-white/10 max-h-80 overflow-y-auto">
          {withdrawals.length === 0 ? (
            <p className="p-6 text-xs text-zinc-400 text-center">
              No withdrawal requests yet.
            </p>
          ) : (
            withdrawals.map((reqItem) => {
              const isPending = reqItem.status === "Pending Review";
              const isApproved = reqItem.status === "Approved & Paid";
              return (
                <div
                  key={reqItem.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-white">{reqItem.userName}</strong>
                      <span className="font-mono-num text-[#00E5FF]">{reqItem.userHandle}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isPending
                            ? "bg-amber-500/20 text-[#FFD700] border border-[#FFD700]/40"
                            : isApproved
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                            : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                        }`}
                      >
                        {reqItem.status}
                      </span>
                    </div>
                    <p className="text-zinc-300">
                      {reqItem.method} · <span className="font-mono-num">{reqItem.accountDetails}</span>{" "}
                      · {reqItem.recipientName}
                    </p>
                    <p className="text-[11px] text-zinc-400">{reqItem.createdAtLabel}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right mr-1">
                      <span className="font-mono-num text-sm font-extrabold text-[#FFD700] block">
                        {formatMoney(reqItem.amountUsd, "USD")}
                      </span>
                      <span className="font-mono-num text-[10px] text-zinc-400">
                        {formatMoney(reqItem.amountUsd, currencyCode)}
                      </span>
                    </div>

                    {isPending && (
                      <>
                        <button
                          type="button"
                          disabled={processingId === reqItem.id}
                          onClick={() => void handleDecision(reqItem, "approve")}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{ui.approve}</span>
                        </button>
                        <button
                          type="button"
                          disabled={processingId === reqItem.id}
                          onClick={() => void handleDecision(reqItem, "reject")}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{ui.reject}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Global Announcement Publisher */}
      <form
        onSubmit={handlePublishAnnouncement}
        className="p-4 sm:p-5 rounded-3xl bg-black border border-[#00E5FF]/40 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-[#FFD700]" />
          <h5 className="font-display text-sm font-extrabold text-white">
            {ui.publishAnnouncement}
          </h5>
        </div>
        <textarea
          rows={2}
          value={announcementDraft}
          onChange={(e) => setAnnouncementDraft(e.target.value)}
          placeholder="Broadcast a live announcement across TAVIS worldwide..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-xs text-white focus:border-[#FFD700] focus:outline-none"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={publishingAnnouncement || !announcementDraft.trim()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FFD700] hover:bg-amber-300 text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {publishingAnnouncement ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Megaphone className="w-4 h-4" />
            )}
            <span>{ui.publishAnnouncement}</span>
          </button>
        </div>
      </form>

      {/* Registered Users Snapshot */}
      {users.length > 0 && (
        <div className="rounded-3xl bg-black border border-white/10 overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
            <h5 className="font-display text-xs font-extrabold text-zinc-200">
              Recent Registered Members
            </h5>
            <span className="text-[11px] font-mono-num text-[#00E5FF]">{users.length} Listed</span>
          </div>
          <div className="divide-y divide-white/10 max-h-48 overflow-y-auto">
            {users.map((u) => (
              <div
                key={u.uid}
                className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <strong className="text-white">{u.displayName}</strong>{" "}
                  <span className="font-mono-num text-[#00E5FF]">{u.handle}</span>
                </div>
                <div className="text-[11px] text-zinc-400 font-mono-num">
                  {u.role} · {u.continent} · {u.referralCode}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
