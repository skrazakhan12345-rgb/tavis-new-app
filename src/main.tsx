import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "./index.css";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";

declare global {
  interface Window {
    __tavisDeferredPrompt?: Event | null;
    gm_authFailure?: () => void;
  }
}

if (typeof window !== "undefined") {
  const dispatchQuotaWarning = () => {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
  };

  window.gm_authFailure = () => {
    dispatchQuotaWarning();
  };

  const origConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const joined = args.map((a) => String(a)).join(" ");
    if (/OverQuotaMapError|QuotaExceededError|API key expired|BillingNotEnabledMapError/i.test(joined)) {
      dispatchQuotaWarning();
    }
    origConsoleError(...args);
  };

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    window.__tavisDeferredPrompt = e;
    window.dispatchEvent(new Event("tavis:pwa-prompt-ready"));
  });

  window.addEventListener("appinstalled", () => {
    window.__tavisDeferredPrompt = null;
  });

  if ("serviceWorker" in navigator) {
    try {
      registerSW({ immediate: true });
    } catch {
      // Graceful fallback when running inside restricted preview environments
    }
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
