import React, { useState } from "react";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallBannerProps {
  variant?: "compact" | "card" | "floating";
  label?: string;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({
  variant = "card",
  label = "Install TAVIS App",
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (isInstalled) return null;
  if (variant === "floating" && dismissed) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const guideModal = showGuideModal ? (
    <div className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-950 border border-[#FFD700]/45 rounded-3xl w-full max-w-md p-5 space-y-4 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/tavis-logo.png"
              alt="TAVIS"
              className="w-10 h-10 rounded-xl border border-[#FFD700]/60 object-cover"
            />
            <div>
              <h3 className="font-display text-base font-extrabold text-[#FFD700]">
                Install TAVIS App
              </h3>
              <p className="text-[11px] text-zinc-400">
                Full-screen standalone mobile experience
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuideModal(false)}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close install instructions"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isIOS ? (
          <div className="space-y-3 text-xs text-zinc-200 bg-black p-4 rounded-2xl border border-white/10">
            <p className="font-bold text-[#00E5FF]">iPhone / iPad Safari (1-Tap Add):</p>
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#FFD700] text-black font-extrabold flex items-center justify-center shrink-0">
                1
              </span>
              <span>
                Tap the <Share className="w-3.5 h-3.5 inline text-[#00E5FF] mx-0.5" />{" "}
                <strong>Share</strong> button at the bottom of Safari.
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#FFD700] text-black font-extrabold flex items-center justify-center shrink-0">
                2
              </span>
              <span>
                Scroll and tap <PlusSquare className="w-3.5 h-3.5 inline text-[#FFD700] mx-0.5" />{" "}
                <strong>Add to Home Screen</strong>.
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#FFD700] text-black font-extrabold flex items-center justify-center shrink-0">
                3
              </span>
              <span>
                Tap <strong>Add</strong> — TAVIS opens full-screen without any browser bar!
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs text-zinc-200 bg-black p-4 rounded-2xl border border-white/10">
            <p className="font-bold text-[#00E5FF]">Android / Desktop Browser Install:</p>
            <p className="leading-relaxed">
              Open your browser menu (<strong>⋮</strong> or install icon in the address bar) and
              tap <strong>Install TAVIS</strong> or <strong>Add to Home Screen</strong> to launch in
              full-screen standalone app mode.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowGuideModal(false)}
          style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
          className="w-full min-h-[42px] rounded-xl hover:opacity-90 text-xs font-extrabold cursor-pointer"
        >
          Got It
        </button>
      </div>
    </div>
  ) : null;

  if (variant === "compact") {
    return (
      <>
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
          className="min-h-[34px] px-3 py-1.5 rounded-xl border border-white/20 hover:opacity-90 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow"
        >
          <Download className="w-3.5 h-3.5" style={{ color: "#FFFFFF" }} />
          <span>{label}</span>
        </button>
        {guideModal}
      </>
    );
  }

  if (variant === "floating") {
    return (
      <>
        <div className="pointer-events-auto flex items-center gap-2 bg-zinc-950/90 backdrop-blur-md border border-[#FFD700]/45 rounded-2xl px-3 py-2 shadow-xl">
          <img
            src="/tavis-logo.png"
            alt="TAVIS"
            className="w-7 h-7 rounded-lg object-cover border border-[#FFD700]/60 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-extrabold text-white truncate">{label}</p>
            <p className="text-[10px] text-[#00E5FF] truncate">
              {isIOS ? "Add to Home Screen" : "Fast full-screen mobile app"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
            className="px-2.5 py-1.5 rounded-xl hover:opacity-90 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer border border-white/20"
          >
            <Download className="w-3 h-3" style={{ color: "#FFFFFF" }} />
            <span>Install</span>
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Dismiss install banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        {guideModal}
      </>
    );
  }

  return (
    <>
      <div className="p-4 rounded-2xl bg-gradient-to-r from-zinc-900 via-black to-zinc-900 border border-[#FFD700]/45 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/tavis-logo.png"
            alt="TAVIS App Icon"
            className="w-11 h-11 rounded-xl border border-[#FFD700]/60 object-cover shrink-0"
          />
          <div className="min-w-0">
            <h4 className="font-display text-sm font-extrabold text-white flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#00E5FF]" />
              <span>{label}</span>
            </h4>
            <p className="text-xs text-zinc-300">
              {isIOS
                ? "Tap Install for 1-tap iPhone Home Screen setup (no browser bar)."
                : "Install directly onto your Android or desktop home screen for instant launch."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
          className="min-h-[42px] px-4 py-2 rounded-xl hover:opacity-90 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer shadow border border-white/20"
        >
          <Download className="w-4 h-4" style={{ color: "#FFFFFF" }} />
          <span>{isInstallable ? "Install Now" : "How to Install"}</span>
        </button>
      </div>
      {guideModal}
    </>
  );
};
