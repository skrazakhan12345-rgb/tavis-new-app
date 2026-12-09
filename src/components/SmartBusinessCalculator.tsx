import React, { useMemo, useRef, useState } from "react";
import {
  Calculator,
  Delete,
  Globe,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
} from "lucide-react";
import { getCurrencySpec, WORLD_CURRENCIES } from "../data/currencies";

interface SmartBusinessCalculatorProps {
  currencyCode: string;
  targetLanguage?: string;
}

function safeEvalArithmetic(expr: string): number {
  const cleaned = expr.replace(/[^0-9+\-*/().\s]/g, "").trim();
  if (!cleaned) return 0;
  try {
    // Only arithmetic operators and digits remain after strict character sanitization
    const result = Function(`"use strict"; return (${cleaned});`)();
    const num = Number(result);
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

export const SmartBusinessCalculator: React.FC<SmartBusinessCalculatorProps> = ({
  currencyCode,
  targetLanguage = "English",
}) => {
  const [expression, setExpression] = useState("150 * 4");
  const [inputCurrency, setInputCurrency] = useState<string>(currencyCode || "USD");
  const [transcript, setTranscript] = useState<string>("");
  const [isRecording, setIsRecording] = useState(false);
  const [isSolvingVoice, setIsSolvingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const numericValue = useMemo(() => safeEvalArithmetic(expression), [expression]);

  const inputSpec = useMemo(() => getCurrencySpec(inputCurrency), [inputCurrency]);
  const amountInUsd = useMemo(() => {
    const rate = inputSpec.rateFromUsd || 1;
    return numericValue / rate;
  }, [numericValue, inputSpec.rateFromUsd]);

  const multiCurrencyTargets = useMemo(() => {
    const priorityCodes = ["IQD", "PKR", "USD", currencyCode, "SAR", "AED", "EUR", "GBP", "CNY", "TRY"];
    const unique = Array.from(new Set(priorityCodes.filter(Boolean)));
    return unique.slice(0, 8).map((code) => {
      const spec = getCurrencySpec(code);
      const val = amountInUsd * spec.rateFromUsd;
      const decimals = spec.rateFromUsd >= 50 ? 0 : 2;
      return {
        code: spec.code,
        name: spec.name,
        symbol: spec.symbol,
        countryHint: spec.countryHint,
        formatted: `${spec.symbol}${spec.symbol.length > 1 ? " " : ""}${val.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })}`,
      };
    });
  }, [amountInUsd, currencyCode]);

  const appendKey = (key: string) => {
    setVoiceError(null);
    if (key === "C") {
      setExpression("");
      setTranscript("");
      return;
    }
    if (key === "DEL") {
      setExpression((prev) => prev.slice(0, -1));
      return;
    }
    if (key === "=") {
      const evaluated = safeEvalArithmetic(expression);
      setExpression(String(Number(evaluated.toFixed(4))));
      return;
    }
    setExpression((prev) => (prev === "0" && /^[0-9]$/.test(key) ? key : `${prev}${key}`));
  };

  const handleSpeakResult = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const iqdVal = multiCurrencyTargets.find((c) => c.code === "IQD")?.formatted || "";
    const pkrVal = multiCurrencyTargets.find((c) => c.code === "PKR")?.formatted || "";
    const usdVal = multiCurrencyTargets.find((c) => c.code === "USD")?.formatted || "";
    const utter = new SpeechSynthesisUtterance(
      `${numericValue.toLocaleString()} ${inputSpec.name} equals ${usdVal}, ${iqdVal}, and ${pkrVal}.`
    );
    window.speechSynthesis.speak(utter);
  };

  const runVoiceMathRequest = async (payload: {
    audioBase64?: string;
    mimeType?: string;
    text?: string;
  }) => {
    setIsSolvingVoice(true);
    setVoiceError(null);
    try {
      const res = await fetch("/api/ai/voice-math", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          targetLanguage,
          currencyCode: inputCurrency,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Voice math error");
      if (data.transcript) setTranscript(String(data.transcript));
      if (data.expression) setExpression(String(data.expression));
      else if (typeof data.result === "number") setExpression(String(data.result));
      if (data.detectedCurrency && WORLD_CURRENCIES.some((c) => c.code === data.detectedCurrency)) {
        setInputCurrency(String(data.detectedCurrency));
      }
    } catch (err) {
      setVoiceError(
        err instanceof Error ? err.message : "Could not process voice calculation right now."
      );
    } finally {
      setIsSolvingVoice(false);
    }
  };

  const handleToggleVoice = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    setVoiceError(null);
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
          const reader = new FileReader();
          reader.onload = () => {
            void runVoiceMathRequest({
              audioBase64: reader.result as string,
              mimeType: blob.type || "audio/webm",
            });
          };
          reader.readAsDataURL(blob);
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
        setIsRecording(true);
        return;
      } catch {
        // Fall through to Web Speech API if mic permissions differ
      }
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError("Microphone unavailable. Type math above or use the keypad.");
      return;
    }
    try {
      const rec = new SpeechRec() as {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
      rec.lang = "en-US";
      rec.onresult = (ev) => {
        const text = ev.results?.[0]?.[0]?.transcript || "";
        if (text) void runVoiceMathRequest({ text });
      };
      rec.onerror = () => setVoiceError("Voice recognition failed. Please try keypad.");
      rec.start();
    } catch {
      setVoiceError("Voice input unavailable in this browser.");
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-slate-950 text-[#FFD700] flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-950">
              Smart Voice &amp; Multi-Currency Calculator
            </h3>
            <p className="text-[11px] text-slate-500">
              Speak math in Arabic, Urdu, Persian, English or Chinese · Live IQD, PKR, USD &amp; Global FX
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSpeakResult}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            title="Read result aloud"
          >
            <Volume2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Speak FX</span>
          </button>
          <button
            type="button"
            onClick={() => void handleToggleVoice()}
            disabled={isSolvingVoice}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
              isRecording
                ? "bg-rose-600 text-white animate-pulse"
                : "bg-slate-950 hover:bg-slate-800 text-[#FFD700]"
            }`}
          >
            {isSolvingVoice ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isRecording ? (
              <MicOff className="w-3.5 h-3.5" />
            ) : (
              <Mic className="w-3.5 h-3.5" />
            )}
            <span>{isRecording ? "Stop & Solve" : isSolvingVoice ? "Solving..." : "Voice Math"}</span>
          </button>
        </div>
      </div>

      {/* Expression Input + Base Currency Selector */}
      <div className="rounded-2xl bg-slate-950 text-white p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <Globe className="w-3.5 h-3.5 text-cyan-400" />
            <span>Input Currency:</span>
            <select
              value={inputCurrency}
              onChange={(e) => setInputCurrency(e.target.value)}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs font-mono-num font-bold text-[#FFD700]"
            >
              {WORLD_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) · {c.countryHint}
                </option>
              ))}
            </select>
          </div>
          {transcript && (
            <span className="text-[11px] text-emerald-300 font-semibold inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>&ldquo;{transcript}&rdquo;</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder="Type math e.g. 250 * 3 + 45"
            className="flex-1 bg-transparent border-b border-white/15 pb-1 text-sm font-mono-num text-slate-200 focus:outline-none focus:border-[#FFD700]"
          />
          <button
            type="button"
            onClick={() => void runVoiceMathRequest({ text: expression })}
            disabled={isSolvingVoice || !expression.trim()}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-cyan-300 cursor-pointer shrink-0"
          >
            AI Parse
          </button>
        </div>

        <div className="flex items-baseline justify-between pt-1">
          <span className="text-xs text-slate-400">Result in {inputSpec.code}</span>
          <span className="font-mono-num text-2xl sm:text-3xl font-black text-[#FFD700]">
            {inputSpec.symbol}
            {inputSpec.symbol.length > 1 ? " " : ""}
            {numericValue.toLocaleString(undefined, {
              maximumFractionDigits: inputSpec.rateFromUsd >= 50 ? 0 : 2,
            })}
          </span>
        </div>
      </div>

      {voiceError && (
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {voiceError}
        </div>
      )}

      {/* Simultaneous Multi-Currency Live Grid (IQD, PKR, USD & Global) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {multiCurrencyTargets.map((item) => {
          const isKeyHighlight = item.code === "IQD" || item.code === "PKR" || item.code === "USD";
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => setInputCurrency(item.code)}
              className={`p-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                inputCurrency === item.code
                  ? "bg-blue-50 border-blue-400"
                  : isKeyHighlight
                  ? "bg-amber-50/70 border-amber-200 hover:bg-amber-50"
                  : "bg-slate-50 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span className="text-slate-900">{item.code}</span>
                <span className="truncate max-w-[75px]">{item.countryHint}</span>
              </div>
              <span className="font-mono-num text-sm font-extrabold text-slate-950 block mt-0.5 truncate">
                {item.formatted}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact Responsive Keypad */}
      <div className="grid grid-cols-4 gap-1.5 text-xs font-extrabold">
        {["C", "(", ")", "DEL", "7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+"].map(
          (k) => (
            <button
              key={k}
              type="button"
              onClick={() => appendKey(k)}
              className={`min-h-[38px] rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                k === "="
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : k === "C"
                  ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                  : ["/", "*", "-", "+", "(", ")"].includes(k)
                  ? "bg-slate-900 hover:bg-slate-800 text-[#FFD700]"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-950"
              }`}
            >
              {k === "DEL" ? (
                <Delete className="w-4 h-4" />
              ) : k === "C" ? (
                <span className="inline-flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" />
                  <span>C</span>
                </span>
              ) : (
                k
              )}
            </button>
          )
        )}
      </div>
    </div>
  );
};
