import { useEffect, useState } from "react";

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  downlink?: number;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

const LITE_STORAGE_KEY = "tavis_lite_mode_v4";

function getConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === "undefined") return undefined;
  const nav = navigator as unknown as {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  };
  return nav.connection || nav.mozConnection || nav.webkitConnection;
}

export function useNetworkLiteMode() {
  const [effectiveType, setEffectiveType] = useState<string>(() => {
    return getConnection()?.effectiveType || "4g";
  });

  const [liteMode, setLiteMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(LITE_STORAGE_KEY);
      if (saved !== null) return saved === "true";
    } catch {
      // ignore storage errors
    }
    const conn = getConnection();
    return Boolean(
      conn?.saveData ||
        conn?.effectiveType === "slow-2g" ||
        conn?.effectiveType === "2g" ||
        conn?.effectiveType === "3g"
    );
  });

  useEffect(() => {
    const conn = getConnection();
    if (!conn) return;
    const syncNetwork = () => {
      setEffectiveType(conn.effectiveType || "4g");
      // Auto-enable Lite Mode if browser reports Save-Data or slow 2G while no explicit override saved
      try {
        if (window.localStorage.getItem(LITE_STORAGE_KEY) === null) {
          if (conn.saveData || conn.effectiveType === "slow-2g" || conn.effectiveType === "2g") {
            setLiteMode(true);
          }
        }
      } catch {
        // ignore
      }
    };
    syncNetwork();
    conn.addEventListener?.("change", syncNetwork);
    return () => conn.removeEventListener?.("change", syncNetwork);
  }, []);

  const toggleLiteMode = () => {
    setLiteMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LITE_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return {
    liteMode,
    toggleLiteMode,
    effectiveType,
  };
}
