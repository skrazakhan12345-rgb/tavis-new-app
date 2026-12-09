import React, { useState } from "react";
import { X, Coins, Sparkles, Gift, CheckCircle2, Loader2 } from "lucide-react";
import { CoinEconomyConfig, getCoinPacks, CoinPack } from "../data/tavisCoins";
import { formatMoney } from "../data/currencies";
import { PAYMENT_PROVIDERS } from "../types/user";

interface TavisCoinsModalProps {
  isOpen: boolean;
  onClose: () => void;
  coinBalance: number;
  spinTickets: number;
  currencyCode: string;
  coinEconomy: CoinEconomyConfig;
  onPurchasePack: (pack: CoinPack, gateway: string) => Promise<void>;
  onSpinReward: () => Promise<{ rewardLabel: string; coinsWon: number } | null>;
}

export const TavisCoinsModal: React.FC<TavisCoinsModalProps> = ({
  isOpen,
  onClose,
  coinBalance,
  spinTickets,
  currencyCode,
  coinEconomy,
  onPurchasePack,
  onSpinReward,
}) => {
  const [gateway, setGateway] = useState("Apple Pay / Google Pay");
  const [selectedSim, setSelectedSim] = useState("Asiacell");
  const [simPhoneNumber, setSimPhoneNumber] = useState("");
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const packs = getCoinPacks(coinEconomy);

  const handleBuy = async (pack: CoinPack) => {
    setBuyingId(pack.id);
    setStatusMsg(null);
    try {
      const selectedMethodLabel = gateway.includes("SIM")
        ? `Mobile SIM Load (${selectedSim} - ${simPhoneNumber || "Direct Airtime"})`
        : gateway;
      await onPurchasePack(pack, selectedMethodLabel);
      setStatusMsg(
        `Credited ${pack.totalCoins.toLocaleString()} TAVIS Coins (includes +${pack.bonusPct}% bonus)!`
      );
    } finally {
      setBuyingId(null);
    }
  };

  const handleSpin = async () => {
    setSpinning(true);
    setStatusMsg(null);
    try {
      const res = await onSpinReward();
      if (res) {
        setStatusMsg(`Spin & Win Reward: ${res.rewardLabel} (+${res.coinsWon} Coins)!`);
      }
    } finally {
      setSpinning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold">TAVIS Coins Vault</h2>
              <p className="text-xs text-slate-300">
                1 Coin = ${coinEconomy.coinPriceUsd.toFixed(3)} USD · 5%–8% Extra Bonus Value ·{" "}
                {coinEconomy.creatorSplitPct}/{coinEconomy.founderSplitPct} Live Gift Split
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close TAVIS Coins Vault"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="p-4 rounded-2xl bg-slate-950 text-white flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-300 block">Available Balance</span>
              <span className="font-mono-num text-2xl font-extrabold text-amber-300">
                {coinBalance.toLocaleString()} Coins
              </span>
            </div>

            <button
              type="button"
              disabled={spinning || spinTickets <= 0}
              onClick={() => void handleSpin()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {spinning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
              <span>Spin &amp; Win ({spinTickets} Free Spins)</span>
            </button>
          </div>

          {statusMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment Gateway ({currencyCode} Auto-Converted)
            </label>
            <select
              value={gateway}
              onChange={(e) => setGateway(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
            >
              {PAYMENT_PROVIDERS.map((p) => (
                <option key={p.provider} value={p.provider}>
                  {p.provider} · {p.regionHint}
                </option>
              ))}
            </select>

            {gateway.includes("SIM") && (
              <div className="mt-2.5 p-3 rounded-2xl bg-amber-500/10 border border-amber-300 space-y-2">
                <span className="text-[11px] font-bold text-amber-950 uppercase tracking-wide block">
                  Select Mobile Network Carrier:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {["Asiacell", "Zain", "Korek", "Jazz", "Zong", "Telenor", "Ufone", "STC", "Etisalat"].map((sim) => (
                    <button
                      key={sim}
                      type="button"
                      onClick={() => setSelectedSim(sim)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        selectedSim === sim
                          ? "bg-amber-500 text-slate-950 border-amber-500 shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {sim}
                    </button>
                  ))}
                </div>
                <input
                  type="tel"
                  value={simPhoneNumber}
                  onChange={(e) => setSimPhoneNumber(e.target.value)}
                  placeholder="Enter SIM Mobile Number (e.g. +964 770 ... or +92 300 ...)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-950">{pack.name}</span>
                    {pack.badge && (
                      <span className="text-[11px] font-bold text-blue-700">{pack.badge}</span>
                    )}
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-mono-num text-xl font-extrabold text-slate-950">
                      {pack.totalCoins.toLocaleString()}c
                    </span>
                    <span className="text-xs font-semibold text-emerald-700">
                      +{pack.bonusPct}%
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    Base {pack.baseCoins.toLocaleString()} + Bonus{" "}
                    {(pack.totalCoins - pack.baseCoins).toLocaleString()}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={buyingId === pack.id}
                  onClick={() => void handleBuy(pack)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {buyingId === pack.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{formatMoney(pack.priceUsd, currencyCode)}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
