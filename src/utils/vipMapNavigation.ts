import { MAP_180_PLUS_LANGUAGES } from "../data/mapGuidanceData";

export interface GeoCoord {
  lat: number;
  lng: number;
}

export type TurnArrowKind = "straight" | "left" | "right" | "uturn" | "arrived";

export function haversineMeters(a: GeoCoord, b: GeoCoord): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function distancePointToSegmentMeters(
  pt: GeoCoord,
  segA: GeoCoord,
  segB: GeoCoord
): number {
  const refLat = ((segA.lat + segB.lat) / 2) * (Math.PI / 180);
  const metersPerLat = 111132;
  const metersPerLng = 111320 * Math.cos(refLat);

  const ax = 0;
  const ay = 0;
  const bx = (segB.lng - segA.lng) * metersPerLng;
  const by = (segB.lat - segA.lat) * metersPerLat;
  const px = (pt.lng - segA.lng) * metersPerLng;
  const py = (pt.lat - segA.lat) * metersPerLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return Math.hypot(px, py);

  const t = Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function distanceToPolylineMeters(pt: GeoCoord, path: GeoCoord[]): number {
  if (path.length === 0) return 0;
  if (path.length === 1) return haversineMeters(pt, path[0]);
  let minMeters = Infinity;
  for (let i = 0; i < path.length - 1; i += 1) {
    const dist = distancePointToSegmentMeters(pt, path[i], path[i + 1]);
    if (dist < minMeters) minMeters = dist;
  }
  return minMeters;
}

export function computeBearingDeg(from: GeoCoord, to: GeoCoord): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function classifyManeuverArrow(instruction: string): TurnArrowKind {
  const lower = instruction.toLowerCase();
  if (/u-turn|turn back|reverse|wrong way|عكس|واپس/.test(lower)) return "uturn";
  if (/arrive|destination|stop here|وصلت|پہنچ/.test(lower)) return "arrived";
  if (/left|بائیں|يسار/.test(lower)) return "left";
  if (/right|دائیں|يمين/.test(lower)) return "right";
  return "straight";
}

export function resolveSpeechLanguageTag(languageLabel: string): string {
  const exact = MAP_180_PLUS_LANGUAGES.find(
    (opt) => opt.id.toLowerCase() === languageLabel.toLowerCase()
  );
  if (exact) return exact.ttsCode;
  const partial = MAP_180_PLUS_LANGUAGES.find((opt) =>
    opt.id.toLowerCase().includes(languageLabel.toLowerCase())
  );
  return partial?.ttsCode || "en-US";
}

export function resolveGoogleMapsLanguageCode(languageLabel: string): string {
  const exact = MAP_180_PLUS_LANGUAGES.find(
    (opt) => opt.id.toLowerCase() === languageLabel.toLowerCase()
  );
  if (exact) return exact.mapsLang;
  const partial = MAP_180_PLUS_LANGUAGES.find((opt) =>
    opt.id.toLowerCase().includes(languageLabel.toLowerCase())
  );
  return partial?.mapsLang || "en";
}

export function speakVipMapVoice(
  text: string,
  languageLabel: string,
  options?: { urgent?: boolean; muted?: boolean; rate?: number }
): void {
  if (options?.muted) return;
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
  try {
    if (options?.urgent) {
      window.speechSynthesis.cancel();
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = resolveSpeechLanguageTag(languageLabel);
    utter.rate = options?.rate ?? (options?.urgent ? 1.02 : 0.94);
    utter.pitch = options?.urgent ? 1.08 : 1;
    utter.volume = 1;
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful fallback when TTS isn't supported in headless browser
  }
}

export function stopVipMapVoice(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
