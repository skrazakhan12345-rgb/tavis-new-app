import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Volume2,
} from "lucide-react";
import { collection, deleteDoc, doc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase";
import { WORLD_CURRENCIES } from "../data/currencies";

export type LedgerType = "udhaar" | "monthly_billing" | "salary";

export interface CreditLedgerRow {
  id: string;
  ownerId: string;
  ledgerType: LedgerType;
  partyName: string;
  partyPhone?: string;
  categoryLabel?: string;
  amount: number;
  currencyCode: string;
  dueDateIso: string;
  cycleDays?: number;
  paid: boolean;
  paidAtLabel?: string;
  notes?: string;
}

interface SmartMiniExcelLedgerProps {
  currencyCode: string;
  ownerUid?: string;
  onSendToTavisInbox?: (summaryText: string, recipientName: string) => void;
}

const LEDGER_STORAGE_KEY = "tavis_credit_ledger_v1";

function daysOffsetIso(days: number): string {
  return new Date(Date.now() + days * 24 * 3600 * 1000).toISOString().slice(0, 10);
}

const DEFAULT_SEED_ROWS: CreditLedgerRow[] = [
  {
    id: "ledger_seed_1",
    ownerId: "local_owner",
    ledgerType: "udhaar",
    partyName: "Bilal Grocery Customer",
    partyPhone: "+92 300 4120987",
    categoryLabel: "General Store Credit",
    amount: 14500,
    currencyCode: "PKR",
    dueDateIso: daysOffsetIso(-2),
    cycleDays: 30,
    paid: false,
    notes: "Monthly ration & tea boxes",
  },
  {
    id: "ledger_seed_2",
    ownerId: "local_owner",
    ledgerType: "monthly_billing",
    partyName: "Al-Mansoor Shop #4 (Generator + Fiber)",
    partyPhone: "+964 780 5521004",
    categoryLabel: "Generator / Internet / Rent",
    amount: 85000,
    currencyCode: "IQD",
    dueDateIso: daysOffsetIso(-1),
    cycleDays: 30,
    paid: false,
    notes: "30-day cycle ended yesterday",
  },
  {
    id: "ledger_seed_3",
    ownerId: "local_owner",
    ledgerType: "salary",
    partyName: "Tariq Warehouse Helper",
    partyPhone: "+92 321 7749012",
    categoryLabel: "Monthly Staff Salary",
    amount: 420,
    currencyCode: "USD",
    dueDateIso: daysOffsetIso(5),
    cycleDays: 30,
    paid: true,
    paidAtLabel: "Paid · Receipt Sent",
    notes: "Paid in full",
  },
];

export const SmartMiniExcelLedger: React.FC<SmartMiniExcelLedgerProps> = ({
  currencyCode,
  ownerUid,
  onSendToTavisInbox,
}) => {
  const [activeTab, setActiveTab] = useState<LedgerType>("udhaar");
  const [rows, setRows] = useState<CreditLedgerRow[]>(() => {
    if (typeof window === "undefined") return DEFAULT_SEED_ROWS;
    try {
      const raw = window.localStorage.getItem(LEDGER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CreditLedgerRow[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_SEED_ROWS;
  });

  // New entry form
  const [partyName, setPartyName] = useState("");
  const [partyPhone, setPartyPhone] = useState("");
  const [categoryLabel, setCategoryLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [rowCurrency, setRowCurrency] = useState(currencyCode || "USD");
  const [dueDateIso, setDueDateIso] = useState(() => daysOffsetIso(30));
  const [notes, setNotes] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const autoAlertSpokenRef = useRef(false);

  const effectiveOwner = auth.currentUser?.uid || ownerUid || "local_owner";

  useEffect(() => {
    try {
      window.localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(rows));
    } catch {
      // ignore
    }
  }, [rows]);

  // Load Firestore ledger if signed in
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!isFirebaseConfigured || !uid) return;
    let cancelled = false;
    getDocs(query(collection(db, "creditLedger"), where("ownerId", "==", uid)))
      .then((snap) => {
        if (cancelled || snap.empty) return;
        const cloudRows = snap.docs.map((d) => d.data() as CreditLedgerRow);
        setRows((prev) => {
          const map = new Map<string, CreditLedgerRow>();
          for (const r of [...cloudRows, ...prev]) map.set(r.id, r);
          return Array.from(map.values());
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ownerUid]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const overdueRows = useMemo(
    () => rows.filter((r) => !r.paid && r.dueDateIso <= todayIso),
    [rows, todayIso]
  );

  const speakAlert = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utter);
  };

  // Automatic Spoken Voice Alert when 30-day cycle completes / due date passes
  useEffect(() => {
    if (autoAlertSpokenRef.current || overdueRows.length === 0) return;
    autoAlertSpokenRef.current = true;
    const summary = overdueRows
      .slice(0, 3)
      .map((r) => `${r.partyName}, ${r.amount.toLocaleString()} ${r.currencyCode}`)
      .join("; ");
    speakAlert(`Due payment alert. ${overdueRows.length} unpaid accounts past due: ${summary}`);
  }, [overdueRows]);

  const filteredRows = useMemo(
    () => rows.filter((r) => r.ledgerType === activeTab),
    [rows, activeTab]
  );

  const totalUnpaidCount = useMemo(() => rows.filter((r) => !r.paid).length, [rows]);
  const totalPaidCount = useMemo(() => rows.filter((r) => r.paid).length, [rows]);

  const handleAddRow = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = Number(amount);
    if (!partyName.trim() || !Number.isFinite(numAmt) || numAmt <= 0) return;

    const defaultCat =
      activeTab === "udhaar"
        ? "General Store Credit"
        : activeTab === "monthly_billing"
        ? "Generator / Internet / Rent"
        : "Staff Salary";

    const newRow: CreditLedgerRow = {
      id: `led_${Date.now()}`,
      ownerId: effectiveOwner,
      ledgerType: activeTab,
      partyName: partyName.trim().slice(0, 140),
      partyPhone: partyPhone.trim().slice(0, 40) || undefined,
      categoryLabel: (categoryLabel.trim() || defaultCat).slice(0, 80),
      amount: numAmt,
      currencyCode: rowCurrency.slice(0, 16),
      dueDateIso: dueDateIso || daysOffsetIso(30),
      cycleDays: 30,
      paid: false,
      notes: notes.trim().slice(0, 240) || undefined,
    };

    setRows((prev) => [newRow, ...prev]);
    setPartyName("");
    setPartyPhone("");
    setCategoryLabel("");
    setAmount("");
    setNotes("");

    if (isFirebaseConfigured && auth.currentUser) {
      try {
        await setDoc(doc(db, "creditLedger", newRow.id), {
          ...newRow,
          ownerId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Local persistence retains row cleanly
      }
    }
    setToast(`Added ${newRow.partyName} (${newRow.amount.toLocaleString()} ${newRow.currencyCode})`);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleTogglePaid = async (row: CreditLedgerRow) => {
    const nextPaid = !row.paid;
    const paidStamp = nextPaid
      ? `Paid ${new Date().toLocaleDateString()} · Verified ✅`
      : undefined;

    setRows((prev) =>
      prev.map((r) => (r.id === row.id ? { ...r, paid: nextPaid, paidAtLabel: paidStamp } : r))
    );

    if (nextPaid) {
      const receiptMsg = `✅ Payment Verified Receipt: ${row.partyName} paid ${row.amount.toLocaleString()} ${row.currencyCode} (${row.categoryLabel || row.ledgerType}). Status: PAID IN FULL.`;
      speakAlert(
        `Payment verified. ${row.partyName} paid ${row.amount.toLocaleString()} ${row.currencyCode}. Digital receipt ready.`
      );
      setToast(receiptMsg);
      window.setTimeout(() => setToast(null), 4500);
    }

    if (isFirebaseConfigured && auth.currentUser) {
      try {
        await updateDoc(doc(db, "creditLedger", row.id), {
          paid: nextPaid,
          paidAtLabel: paidStamp || "",
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if local seed
      }
    }
  };

  const handleDeleteRow = async (rowId: string) => {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
    if (isFirebaseConfigured && auth.currentUser) {
      try {
        await deleteDoc(doc(db, "creditLedger", rowId));
      } catch {
        // Ignore if local seed
      }
    }
  };

  const formatReceiptOrReminder = (row: CreditLedgerRow) => {
    if (row.paid) {
      return `✅ TAVIS Digital Receipt: Dear ${row.partyName}, thank you! Payment of ${row.amount.toLocaleString()} ${row.currencyCode} for ${row.categoryLabel || row.ledgerType} is VERIFIED PAID (${row.paidAtLabel || "Confirmed"}).`;
    }
    return `Polite TAVIS Reminder: Dear ${row.partyName}, your 30-day balance of ${row.amount.toLocaleString()} ${row.currencyCode} for ${row.categoryLabel || row.ledgerType} (Due ${row.dueDateIso}) is ready for settlement. Thank you!`;
  };

  const handleCopyExport = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${label} copied! Paste in WhatsApp or SMS.`);
    } catch {
      setToast(text);
    }
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleExportAllTab = () => {
    const csvLines = [
      "Name,Category,Amount,Currency,DueDate,Status",
      ...filteredRows.map(
        (r) =>
          `"${r.partyName}","${r.categoryLabel || ""}",${r.amount},${r.currencyCode},${r.dueDateIso},${
            r.paid ? "PAID" : "UNPAID"
          }`
      ),
    ].join("\n");
    void handleCopyExport(csvLines, "Mini-Excel sheet (CSV)");
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-950">
              Smart Mini-Excel Ledger &amp; 30-Day Voice Alerts
            </h3>
            <p className="text-[11px] text-slate-500">
              Udhaar Khata, 30-Day Billing &amp; Salary Tracker · {totalPaidCount} Paid ✅ · {totalUnpaidCount} Open
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {overdueRows.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const summary = overdueRows
                  .map((r) => `${r.partyName} owes ${r.amount.toLocaleString()} ${r.currencyCode}`)
                  .join(". ");
                speakAlert(`Overdue billing alert. ${summary}`);
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Voice Alert ({overdueRows.length} Due)</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportAllTab}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Sheet</span>
          </button>
        </div>
      </div>

      {/* Overdue Spoken Alert Strip */}
      {overdueRows.length > 0 && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-950">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>30-Day Cycle / Due Alert:</strong>{" "}
              {overdueRows.map((r) => `${r.partyName} (${r.amount.toLocaleString()} ${r.currencyCode})`).join(", ")}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              speakAlert(
                overdueRows
                  .map(
                    (r) =>
                      `${r.partyName} has an unpaid balance of ${r.amount.toLocaleString()} ${r.currencyCode}.`
                  )
                  .join(" ")
              )
            }
            className="px-2.5 py-1 rounded-lg bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Speak Unpaid Names</span>
          </button>
        </div>
      )}

      {toast && (
        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* 3 Mini-Excel Sub-Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-2xl bg-slate-100">
        {[
          { id: "udhaar" as const, label: "Credit Book (Udhaar Khata)" },
          { id: "monthly_billing" as const, label: "30-Day Monthly Billing (Gen/Net/Rent)" },
          { id: "salary" as const, label: "Salary Tracker" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 min-w-[150px] px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              activeTab === tab.id ? "bg-slate-950 text-[#FFD700] shadow-sm" : "text-slate-600 hover:text-slate-950"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Quick Entry Form */}
      <form onSubmit={handleAddRow} className="grid grid-cols-1 sm:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
        <input
          type="text"
          required
          value={partyName}
          onChange={(e) => setPartyName(e.target.value)}
          placeholder={
            activeTab === "udhaar"
              ? "Customer name"
              : activeTab === "monthly_billing"
              ? "Member / Shop unit"
              : "Worker / Staff name"
          }
          className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
        />
        <input
          type="number"
          min="1"
          step="any"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount"
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono-num"
        />
        <select
          value={rowCurrency}
          onChange={(e) => setRowCurrency(e.target.value)}
          className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono-num font-bold"
        >
          {WORLD_CURRENCIES.slice(0, 25).map((c) => (
            <option key={c.code} value={c.code}>
              {c.code}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dueDateIso}
          onChange={(e) => setDueDateIso(e.target.value)}
          className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono-num"
        />
        <button
          type="submit"
          className="min-h-[36px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Row</span>
        </button>

        <input
          type="text"
          value={categoryLabel}
          onChange={(e) => setCategoryLabel(e.target.value)}
          placeholder={
            activeTab === "monthly_billing" ? "Generator / Fiber / Shop Rent" : "Item / Role note (optional)"
          }
          className="sm:col-span-3 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
        />
        <input
          type="tel"
          value={partyPhone}
          onChange={(e) => setPartyPhone(e.target.value)}
          placeholder="Phone / WhatsApp (optional)"
          className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-mono-num"
        />
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Extra note"
          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
        />
      </form>

      {/* Excel-Style Rows */}
      <div className="border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[640px]">
          <thead className="bg-slate-900 text-white">
            <tr>
              <th className="py-2.5 px-3 font-bold">Member / Party</th>
              <th className="py-2.5 px-3 font-bold">Category</th>
              <th className="py-2.5 px-3 font-bold">Amount</th>
              <th className="py-2.5 px-3 font-bold">Due / 30d</th>
              <th className="py-2.5 px-3 font-bold">Status</th>
              <th className="py-2.5 px-3 font-bold text-right">Receipt &amp; Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-500">
                  No rows in this sheet yet. Add your first entry above.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => {
                const isOverdue = !row.paid && row.dueDateIso <= todayIso;
                const msgText = formatReceiptOrReminder(row);
                return (
                  <tr
                    key={row.id}
                    className={
                      row.paid
                        ? "bg-emerald-50/40"
                        : isOverdue
                        ? "bg-rose-50/60"
                        : "bg-white hover:bg-slate-50"
                    }
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 font-bold text-slate-950">
                        {row.paid && (
                          <span title="Verified Paid Receipt Sent" aria-label="Paid">
                            ✅
                          </span>
                        )}
                        <span>{row.partyName}</span>
                      </div>
                      {row.partyPhone && (
                        <span className="text-[10px] font-mono-num text-slate-500 block">
                          {row.partyPhone}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      <span>{row.categoryLabel || row.ledgerType}</span>
                      {row.notes && <span className="block text-[10px] text-slate-500">{row.notes}</span>}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num font-extrabold text-slate-950">
                      {row.amount.toLocaleString()} {row.currencyCode}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num">
                      <span className={isOverdue ? "text-rose-700 font-bold" : "text-slate-600"}>
                        {row.dueDateIso}
                      </span>
                      {isOverdue && (
                        <span className="block text-[10px] font-extrabold text-rose-600">
                          DUE NOW
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => void handleTogglePaid(row)}
                        className={`px-2.5 py-1 rounded-lg font-extrabold cursor-pointer inline-flex items-center gap-1 ${
                          row.paid
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300"
                        }`}
                      >
                        {row.paid ? "✅ Paid (Receipt Sent)" : "Mark Paid"}
                      </button>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => speakAlert(msgText)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                          title={row.paid ? "Speak Digital Receipt" : "Speak Polite Reminder"}
                        >
                          <Volume2 className="w-3.5 h-3.5 text-blue-600" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyExport(
                              msgText,
                              row.paid ? "Verified Receipt" : "Polite Reminder"
                            )
                          }
                          className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer"
                          title="Copy for WhatsApp"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                        {onSendToTavisInbox && (
                          <button
                            type="button"
                            onClick={() => {
                              onSendToTavisInbox(msgText, row.partyName);
                              setToast(`Sent to ${row.partyName} via TAVIS Inbox!`);
                              window.setTimeout(() => setToast(null), 3200);
                            }}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 cursor-pointer"
                            title="Send to TAVIS Inbox"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteRow(row.id)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
