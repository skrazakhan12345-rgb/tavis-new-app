import React, { useState } from "react";
import { X, Sparkles, Loader2, ShieldCheck } from "lucide-react";
import { formatMoney } from "../data/currencies";
import { EscrowTargetItem } from "./EscrowCheckoutModal";

interface AuraNegotiatorModalProps {
  target: { title: string; sellerName: string; priceUsd: number } | null;
  targetLanguage: string;
  currencyCode: string;
  onClose: () => void;
  onAcceptOfferToEscrow: (item: EscrowTargetItem) => void;
}

export const AuraNegotiatorModal: React.FC<AuraNegotiatorModalProps> = ({
  target,
  targetLanguage,
  currencyCode,
  onClose,
  onAcceptOfferToEscrow,
}) => {
  const [buyerNote, setBuyerNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    recommendedOfferUsd: number;
    savingsUsd: number;
    escrowTerms: string;
    negotiationMessage: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    setResult(null);
    setErrorMsg(null);
    setBuyerNote("");
  }, [target]);

  if (!target) return null;

  const handleRunNegotiation = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/aura-negotiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemTitle: target.title,
          sellerName: target.sellerName,
          targetPriceUsd: target.priceUsd,
          userOffer: buyerNote,
          targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Aura negotiation failed.");
      setResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not negotiate offer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-display text-lg font-bold">TAVIS Aura 2050 Negotiator</h2>
              <p className="text-xs text-slate-300">
                Autonomous cross-border price &amp; Safe Escrow terms agent ({targetLanguage})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Aura Negotiator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-blue-700">{target.sellerName}</span>
              <h3 className="font-display text-sm font-bold text-slate-950">{target.title}</h3>
            </div>
            <span className="font-mono-num text-base font-extrabold text-slate-950 shrink-0">
              List: {formatMoney(target.priceUsd, currencyCode)}
            </span>
          </div>

          <form onSubmit={handleRunNegotiation} className="space-y-3">
            <textarea
              rows={2}
              value={buyerNote}
              onChange={(e) => setBuyerNote(e.target.value)}
              placeholder="Optional: e.g. Buying 10 units immediately with Safe Escrow — request 12% discount + 6-day shipping..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Negotiate Best Deal with TAVIS Aura</span>
            </button>
          </form>

          {errorMsg && (
            <p className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs">
              {errorMsg}
            </p>
          )}

          {result && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-emerald-950 text-sm">
                  Agreed Offer: {formatMoney(result.recommendedOfferUsd, currencyCode)}
                </strong>
                <span className="font-mono-num font-bold text-emerald-700">
                  Save {formatMoney(result.savingsUsd, currencyCode)}
                </span>
              </div>
              <p className="text-slate-800 leading-relaxed">{result.negotiationMessage}</p>
              <p className="text-emerald-900 font-semibold">Terms: {result.escrowTerms}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAcceptOfferToEscrow({
                    id: `aura_${Date.now()}`,
                    title: `${target.title} (Aura Negotiated)`,
                    counterparty: target.sellerName,
                    unitPriceUsd: result.recommendedOfferUsd,
                    ctaLabel: "Lock Aura Deal",
                  });
                }}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Lock Deal in 1-Tap Safe Escrow</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
