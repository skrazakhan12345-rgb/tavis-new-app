import React, { useEffect, useRef, useState } from "react";
import {
  Bike,
  Briefcase,
  Compass,
  Loader2,
  Mic,
  MicOff,
  Store,
  Volume2,
  Wallet,
  X,
} from "lucide-react";
import { formatMoney } from "../data/currencies";

export type VoiceAssistantIntent =
  | "search_jobs"
  | "list_product"
  | "check_wallet"
  | "search_market"
  | "open_riders"
  | "open_map"
  | "general_help";

export interface VoiceAssistantCommandResult {
  transcript: string;
  detectedLanguage: string;
  intent: VoiceAssistantIntent;
  searchQuery: string;
  spokenReply: string;
}

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetLanguage: string;
  currencyCode: string;
  escrowBalanceUsd: number;
  totalEarnedUsd: number;
  coinBalance: number;
  onExecuteVoiceIntent: (result: VoiceAssistantCommandResult) => void;
}

const VOICE_LANG_PRESETS = [
  { id: "Arabic", label: "العربية · Arabic", speechCode: "ar-SA", sample: "ابحث لي عن عمل كهربائي" },
  { id: "Urdu", label: "اردو · Urdu", speechCode: "ur-PK", sample: "میرا والیٹ بیلنس چیک کریں" },
  { id: "Persian (Farsi)", label: "فارسی · Persian", speechCode: "fa-IR", sample: "محصول جدید برای فروش ثبت کن" },
  { id: "English", label: "English", speechCode: "en-US", sample: "Search electrician jobs near me" },
];

export function speakVoiceReply(text: string, languageHint: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const lower = languageHint.toLowerCase();
    utter.lang = lower.includes("arab")
      ? "ar-SA"
      : lower.includes("urdu")
      ? "ur-PK"
      : lower.includes("persian") || lower.includes("farsi")
      ? "fa-IR"
      : "en-US";
    utter.rate = 0.96;
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore browser TTS unavailability
  }
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  targetLanguage,
  currencyCode,
  escrowBalanceUsd,
  totalEarnedUsd,
  coinBalance,
  onExecuteVoiceIntent,
}) => {
  const [selectedLang, setSelectedLang] = useState(
    VOICE_LANG_PRESETS.some((l) => l.id === targetLanguage) ? targetLanguage : "Arabic"
  );
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [manualPrompt, setManualPrompt] = useState("");
  const [lastResult, setLastResult] = useState<VoiceAssistantCommandResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!isOpen && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const submitToAssistant = async (payload: { audioBase64?: string; mimeType?: string; text?: string }) => {
    setErrorMsg(null);
    setIsProcessing(true);
    try {
      const res = await fetch("/api/ai/voice-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          targetLanguage: selectedLang,
          escrowBalanceUsd,
          totalEarnedUsd,
          coinBalance,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Voice assistant failed");
      const result: VoiceAssistantCommandResult = {
        transcript: String(data.transcript || payload.text || ""),
        detectedLanguage: String(data.detectedLanguage || selectedLang),
        intent: (data.intent as VoiceAssistantIntent) || "general_help",
        searchQuery: String(data.searchQuery || ""),
        spokenReply: String(data.spokenReply || "Ready."),
      };
      setLastResult(result);
      speakVoiceReply(result.spokenReply, result.detectedLanguage);
      onExecuteVoiceIntent(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not process voice request.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleMic = async () => {
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("Microphone permission unavailable. Tap one of the quick voice action icons below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          void submitToAssistant({
            audioBase64: reader.result as string,
            mimeType: blob.type || "audio/webm",
          });
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMsg("Please allow microphone access or tap any visual shortcut icon below.");
    }
  };

  const triggerInstantAction = (
    intent: VoiceAssistantIntent,
    spokenReply: string,
    searchQuery = ""
  ) => {
    const res: VoiceAssistantCommandResult = {
      transcript: spokenReply,
      detectedLanguage: selectedLang,
      intent,
      searchQuery,
      spokenReply,
    };
    setLastResult(res);
    speakVoiceReply(spokenReply, selectedLang);
    onExecuteVoiceIntent(res);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-zinc-950 text-white border border-amber-400/35 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden my-auto">
        <div
          className="px-6 py-4 flex items-center justify-between gap-3 border-b border-white/10"
          style={{
            background: "linear-gradient(135deg, #2b000b 0%, #5A0016 55%, #18181b 100%)",
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#5A0016]/40 border border-[#5A0016] flex items-center justify-center shrink-0">
              <Volume2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold tracking-tight">
                TAVIS Voice Assistant
              </h2>
              <p className="text-[11px] text-zinc-300">
                Speak in Arabic · اردو · فارسی · English — No reading or typing required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Voice Assistant"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Native Language Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {VOICE_LANG_PRESETS.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => setSelectedLang(lang.id)}
                className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                  selectedLang === lang.id
                    ? "bg-[#5A0016] text-white border-[#5A0016]"
                    : "bg-white/5 hover:bg-white/10 text-zinc-200 border-white/15"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>

          {/* Big Voice-First Microphone Button */}
          <div className="flex flex-col items-center justify-center py-3 space-y-3">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleToggleMic()}
              className={`w-24 h-24 rounded-full flex items-center justify-center shadow-2xl border-4 transition-transform cursor-pointer ${
                isRecording
                  ? "bg-rose-600 border-white animate-pulse scale-105"
                  : "bg-[#5A0016] hover:bg-[#73001c] border-white/40"
              }`}
              aria-label={isRecording ? "Stop Speaking" : "Tap and Speak"}
            >
              {isProcessing ? (
                <Loader2 className="w-10 h-10 text-white animate-spin" />
              ) : isRecording ? (
                <MicOff className="w-10 h-10 text-white" />
              ) : (
                <Mic className="w-10 h-10 text-white" />
              )}
            </button>
            <span className="text-xs font-extrabold text-zinc-300">
              {isProcessing
                ? "Listening & translating your voice..."
                : isRecording
                ? "Tap again when finished speaking"
                : "Tap Microphone & Speak in Your Language"}
            </span>
          </div>

          {/* Visual 1-Tap Voice Icons for Users Who Prefer Zero Typing */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                triggerInstantAction(
                  "search_jobs",
                  selectedLang === "Arabic"
                    ? "أفتح لك قسم الوظائف والعمال الآن."
                    : selectedLang === "Urdu"
                    ? "آپ کے لیے کام اور ملازمتیں کھول رہا ہوں۔"
                    : selectedLang === "Persian (Farsi)"
                    ? "در حال باز کردن بخش مشاغل و کارگران هستم."
                    : "Opening direct jobs and daily workers for you now."
                )
              }
              className="p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-left flex items-center gap-3 cursor-pointer"
            >
              <Briefcase className="w-6 h-6 text-sky-400 shrink-0" />
              <div>
                <strong className="text-xs font-extrabold block">Search Jobs</strong>
                <span className="text-[10px] text-zinc-300 block">وظائف · نوکری · کار</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerInstantAction(
                  "list_product",
                  selectedLang === "Arabic"
                    ? "افتح الكاميرا الحية لعرض منتجك للبيع في عشر ثوانٍ."
                    : selectedLang === "Urdu"
                    ? "دس سیکنڈ میں اپنا سامان بیچنے کے لیے لائیو کیمرہ کھول رہا ہوں۔"
                    : selectedLang === "Persian (Farsi)"
                    ? "دوربین زنده برای ثبت محصول شما باز شد."
                    : "Opening Live Camera product builder so you can list in 10 seconds."
                )
              }
              className="p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-left flex items-center gap-3 cursor-pointer"
            >
              <Store className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <strong className="text-xs font-extrabold block">Sell Product</strong>
                <span className="text-[10px] text-zinc-300 block">بيع منتج · بیچیں · فروش</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerInstantAction(
                  "check_wallet",
                  `Safe Escrow balance is ${formatMoney(
                    escrowBalanceUsd,
                    currencyCode
                  )}, earned balance is ${formatMoney(
                    totalEarnedUsd,
                    currencyCode
                  )}, and you have ${coinBalance.toLocaleString()} coins.`
                )
              }
              className="p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-left flex items-center gap-3 cursor-pointer"
            >
              <Wallet className="w-6 h-6 text-amber-400 shrink-0" />
              <div>
                <strong className="text-xs font-extrabold block">Hear Wallet Balance</strong>
                <span className="text-[10px] text-zinc-300 block">رصيدي · بیلنس · موجودی</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerInstantAction(
                  "open_riders",
                  "Opening TAVIS Express Riders delivery network."
                )
              }
              className="p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-left flex items-center gap-3 cursor-pointer"
            >
              <Bike className="w-6 h-6 text-rose-400 shrink-0" />
              <div>
                <strong className="text-xs font-extrabold block">Express Riders</strong>
                <span className="text-[10px] text-zinc-300 block">توصيل · رائڈر · پیک</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                triggerInstantAction(
                  "open_map",
                  selectedLang === "Arabic"
                    ? "أفتح لك الخريطة الناطقة الذكية ومساعد سلامة السائق الآن."
                    : selectedLang === "Urdu"
                    ? "آپ کے لیے بولنے والا وی آئی پی نقشہ اور ڈرائیور سیفٹی گائیڈ کھول رہا ہوں۔"
                    : selectedLang === "Persian (Farsi)"
                    ? "نقشه گویا و دستیار ایمنی راننده باز شد."
                    : "Opening TAVIS Global VIP Talking Map and Driver Safety Co-Pilot."
                )
              }
              className="col-span-2 p-3.5 rounded-2xl bg-[#5A0016]/80 hover:bg-[#5A0016] border border-amber-400/50 text-left flex items-center gap-3 cursor-pointer"
            >
              <Compass className="w-6 h-6 text-amber-300 shrink-0" />
              <div>
                <strong className="text-xs font-extrabold block text-amber-200">
                  VIP Talking Map &amp; Driver Safety Co-Pilot
                </strong>
                <span className="text-[10px] text-zinc-200 block">
                  خريطة ناطقة · بولنے والا نقشہ · 180+ Languages Guide &amp; SOS
                </span>
              </div>
            </button>
          </div>

          {/* Optional Text Assist */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualPrompt.trim()) return;
              void submitToAssistant({ text: manualPrompt.trim() });
              setManualPrompt("");
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={manualPrompt}
              onChange={(e) => setManualPrompt(e.target.value)}
              placeholder="Or type in Arabic, Urdu, Persian, English..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-zinc-400"
            />
            <button
              type="submit"
              disabled={isProcessing}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              Ask
            </button>
          </form>

          {lastResult && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-400/40 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-emerald-300 font-bold">
                <span>Detected: {lastResult.detectedLanguage}</span>
                <button
                  type="button"
                  onClick={() => speakVoiceReply(lastResult.spokenReply, lastResult.detectedLanguage)}
                  className="inline-flex items-center gap-1 underline cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Replay Voice</span>
                </button>
              </div>
              <p className="text-zinc-300">“{lastResult.transcript}”</p>
              <p className="text-white font-semibold">{lastResult.spokenReply}</p>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-400/40 text-rose-200 text-xs">
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
