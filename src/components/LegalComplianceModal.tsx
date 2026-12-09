import React, { useState } from "react";
import { X, ShieldCheck, Trash2, CheckCircle2, Loader2 } from "lucide-react";

export type ComplianceSection = "privacy" | "terms" | "escrow" | "delete";

interface LegalComplianceModalProps {
  isOpen: boolean;
  initialSection?: ComplianceSection;
  hasSignedInUser: boolean;
  onClose: () => void;
  onDeleteAccount: () => Promise<void>;
}

export const LegalComplianceModal: React.FC<LegalComplianceModalProps> = ({
  isOpen,
  initialSection = "privacy",
  hasSignedInUser,
  onClose,
  onDeleteAccount,
}) => {
  const [section, setSection] = useState<ComplianceSection>(initialSection);
  const [deleting, setDeleting] = useState(false);
  const [deletedMessage, setDeletedMessage] = useState<string | null>(null);

  React.useEffect(() => {
    setSection(initialSection);
    setDeletedMessage(null);
  }, [initialSection, isOpen]);

  if (!isOpen) return null;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDeleteAccount();
      setDeletedMessage(
        "Your cloud profile, wallet settings, and personal preferences have been permanently removed."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg font-bold">
                TAVIS Legal, Privacy &amp; Data Protection
              </h2>
              <p className="text-xs text-slate-300">
                256-Bit Bank-Grade Security · Google Play Store Compliant Policies
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Legal Compliance"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-2xl">
            {[
              { id: "privacy" as const, label: "Privacy Policy" },
              { id: "terms" as const, label: "Terms of Service" },
              { id: "escrow" as const, label: "Escrow & Refund Policy" },
              { id: "delete" as const, label: "Account Deletion" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  section === item.id
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {section === "privacy" && (
            <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <h3 className="font-display text-base font-bold text-slate-950">
                1. TAVIS Global Privacy Policy
              </h3>
              <p>
                TAVIS protects user profiles, wallet balances, and transaction ledgers using 256-bit
                TLS transport encryption and strict owner-scoped Firestore access rules. Camera and
                microphone access are triggered exclusively when you tap Snap Photo, Speak, or Creator
                Studio.
              </p>
              <p>
                Payment credentials are handled by PCI-compliant gateways (Visa/Mastercard, Apple Pay,
                Google Pay, Stripe, Payoneer, ZainCash, JazzCash, EasyPaisa, UPI) and are never stored
                in plain text.
              </p>
            </div>
          )}

          {section === "terms" && (
            <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <h3 className="font-display text-base font-bold text-slate-950">
                2. Global Terms of Service
              </h3>
              <p>
                TAVIS connects daily workers, zero-investment resellers, shopkeepers, Auto-Cash VIP
                Stores, and factories worldwide. Standard trade orders carry a prestigious 5%
                commission (or rate configured in the Founder Portal, positioned slightly below Amazon
                and TikTok Shop), Live Gifts apply a transparent 65/35 creator/platform revenue split,
                and Promoted Ads &amp; Verified VIP Partner memberships fund platform infrastructure.
              </p>
              <p>
                Fraudulent listings, counterfeit goods, or abuse may result in account freeze or
                permanent suspension by platform administration.
              </p>
            </div>
          )}

          {section === "escrow" && (
            <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <h3 className="font-display text-base font-bold text-slate-950">
                3. Safe Escrow &amp; Refund Protection Policy
              </h3>
              <p>
                Every 1-Tap Safe Escrow checkout holds funds securely until delivery verification or
                worker shift completion. Buyers can open Dispute Guard directly from the Safe Escrow
                Wallet before funds are released to the counterparty.
              </p>
            </div>
          )}

          {section === "delete" && (
            <div className="space-y-4">
              <h3 className="font-display text-base font-bold text-slate-950">
                4. Data Protection &amp; Permanent Account Deletion
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                In compliance with Google Play Store data safety requirements, you can permanently
                delete your TAVIS profile and private wallet records at any time with one tap below.
              </p>
              {deletedMessage ? (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{deletedMessage}</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  {deleting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  <span>
                    {hasSignedInUser
                      ? "Permanently Delete My Account & Cloud Data"
                      : "Clear Local Session & App Data"}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
