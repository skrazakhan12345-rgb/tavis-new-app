import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  Bike,
  Car,
  CheckCircle2,
  Compass,
  Eye,
  Flag,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Music,
  Navigation,
  PhoneCall,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Siren,
  Square,
  Store,
  Home,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  GLOBAL_QUICK_CITIES,
  MAP_180_PLUS_LANGUAGES,
  MapGuidancePhrases,
  getLocalGuidancePhrases,
} from "../data/mapGuidanceData";
import {
  GeoCoord,
  TurnArrowKind,
  classifyManeuverArrow,
  distanceToPolylineMeters,
  haversineMeters,
  resolveGoogleMapsLanguageCode,
  speakVipMapVoice,
  stopVipMapVoice,
} from "../utils/vipMapNavigation";
import {
  playDrowsySirenAlarm,
  playHazardBeep,
  playSosCountdownTick,
  startSafeDrivingAudioStream,
  stopSafeDrivingAudioStream,
} from "../utils/driverSafetyAudio";
import { LiveCameraCaptureBox } from "./LiveCameraCaptureBox";
import {
  DeliveryRequestItem,
  MapLandmarkItem,
  SafetySosAlertItem,
} from "../types/user";
import { VideoPost } from "../data/tavisData";
import { LOCAL_ASSETS } from "../assets/localAssets";

const MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || "";

export interface VipMapDestinationTarget {
  label: string;
  city?: string;
  alleyNote?: string;
  coord?: GeoCoord;
  photoUrl?: string;
  pickupLabel?: string;
}

interface RouteStepSummary {
  instruction: string;
  arrow: TurnArrowKind;
  distanceLabel: string;
}

interface RouteComputedOutput {
  distanceMeters: number;
  durationSeconds: number;
  pathCoords: GeoCoord[];
  steps: RouteStepSummary[];
}

interface VipTalkingMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetLanguage: string;
  onChangeLanguage?: (lang: string) => void;
  userUid: string;
  userName: string;
  userContinent?: string;
  landmarks: MapLandmarkItem[];
  onSaveLandmark: (landmark: MapLandmarkItem) => void;
  onTriggerSosAlert: (alert: SafetySosAlertItem) => void;
  deliveryRequests: DeliveryRequestItem[];
  videoPosts: VideoPost[];
  initialDestination?: VipMapDestinationTarget | null;
}

function serializeCoordKey(coord: GeoCoord | string | null | undefined): string {
  if (!coord) return "";
  if (typeof coord === "string") return coord.trim();
  return `${coord.lat.toFixed(5)},${coord.lng.toFixed(5)}`;
}

// ============================================================================
// Internal Child Component 1: Modern Places (New) Autocomplete Search
// ============================================================================
const MapPlacesSearchControl: React.FC<{
  mapsLanguage: string;
  onSelectPlaceCoord: (dest: VipMapDestinationTarget) => void;
}> = ({ mapsLanguage, onSelectPlaceCoord }) => {
  const placesLib = useMapsLibrary("places");
  const [queryText, setQueryText] = useState("");
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const tokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = queryText.trim();
    if (!trimmed) {
      lastKeyRef.current = null;
      setSuggestions([]);
      setSearchError(null);
      return;
    }

    const reqKey = `${trimmed}::${mapsLanguage}`;
    if (lastKeyRef.current === reqKey) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastKeyRef.current = reqKey;
      if (!tokenRef.current) {
        tokenRef.current = new placesLib.AutocompleteSessionToken();
      }
      setSearching(true);
      setSearchError(null);

      placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        language: mapsLanguage,
        sessionToken: tokenRef.current,
      })
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res.suggestions || []);
          setSearching(false);
        })
        .catch(() => {
          if (cancelled) return;
          // Do not auto-retry failed requests
          setSuggestions([]);
          setSearching(false);
          setSearchError("Place search temporarily unavailable.");
        });
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, queryText, mapsLanguage]);

  const handlePickSuggestion = async (
    sugg: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!sugg.placePrediction) return;
    try {
      const place = sugg.placePrediction.toPlace();
      await place.fetchFields({
        fields: ["displayName", "formattedAddress", "location"],
      });
      const loc = place.location;
      if (loc) {
        onSelectPlaceCoord({
          label:
            (place.displayName as string) ||
            sugg.placePrediction.text.text ||
            "Destination",
          city: place.formattedAddress || "",
          coord: { lat: loc.lat(), lng: loc.lng() },
        });
      }
      setQueryText("");
      setSuggestions([]);
      tokenRef.current = null;
      lastKeyRef.current = null;
    } catch {
      setSearchError("Could not load selected place coordinates.");
    }
  };

  return (
    <div className="relative flex-1 min-w-[220px]">
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900 border border-white/15">
        <Search className="w-4 h-4 text-amber-300 shrink-0" />
        <input
          type="text"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search any city, village, street, or alley worldwide..."
          className="w-full bg-transparent text-xs text-white placeholder:text-zinc-400 focus:outline-none"
        />
        {searching && <Loader2 className="w-3.5 h-3.5 text-amber-300 animate-spin shrink-0" />}
      </div>

      {searchError && (
        <p className="text-[11px] text-amber-300 mt-1 px-1">{searchError}</p>
      )}

      {suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl bg-zinc-950 border border-white/20 shadow-2xl max-h-56 overflow-y-auto divide-y divide-white/10">
          {suggestions.map((sugg, idx) => {
            const pred = sugg.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || `${idx}`}>
                <button
                  type="button"
                  onClick={() => void handlePickSuggestion(sugg)}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-white/10 text-xs text-white flex items-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{pred.text.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

// ============================================================================
// Internal Child Component 2: Routes API Renderer (useRef polylines + dedup)
// ============================================================================
const VipRouteOverlay: React.FC<{
  origin: GeoCoord | string | null;
  destination: GeoCoord | string | null;
  travelMode: "DRIVING" | "WALKING" | "TWO_WHEELER";
  offRouteAlert: boolean;
  recalcCounter: number;
  onRouteComputed: (output: RouteComputedOutput) => void;
  onRouteError: (msg: string | null) => void;
}> = ({
  origin,
  destination,
  travelMode,
  offRouteAlert,
  recalcCounter,
  onRouteComputed,
  onRouteError,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary("routes");

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onComputedRef = useRef(onRouteComputed);
  const onErrorRef = useRef(onRouteError);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onComputedRef.current = onRouteComputed;
    onErrorRef.current = onRouteError;
  });

  const originKey = serializeCoordKey(origin);
  const destKey = serializeCoordKey(destination);

  useEffect(() => {
    if (!originKey || !destKey || !routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      return;
    }

    const requestKey = `${originKey}->${destKey}:${travelMode}:${recalcCounter}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        p.setOptions({
          strokeColor: offRouteAlert ? "#f59e0b" : "#FFD700",
          strokeWeight: 7,
        });
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reuse = inFlightRef.current?.key === requestKey;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (reuse && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];

      const req: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current as google.maps.LatLngLiteral | string,
        destination: destinationRef.current as google.maps.LatLngLiteral | string,
        travelMode: travelMode as google.maps.TravelModeString,
        fields: ["path", "distanceMeters", "durationMillis", "viewport", "legs"],
      };
      activePromise = routesLib.Route.computeRoutes(req);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current(null);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        if (!routes || routes.length === 0) {
          onErrorRef.current("No turn-by-turn street route returned; showing direct VIP compass.");
          return;
        }

        const primaryRoute = routes[0];
        const lines = primaryRoute.createPolylines();
        lines.forEach((line) => {
          line.setOptions({
            strokeColor: offRouteAlert ? "#f59e0b" : "#FFD700",
            strokeOpacity: 0.95,
            strokeWeight: 7,
          });
          line.setMap(map);
        });
        polylinesRef.current = lines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        const extractedCoords: GeoCoord[] = (primaryRoute.path || []).map((pt) => {
          const anyPt = pt as unknown as { lat: number | (() => number); lng: number | (() => number) };
          return {
            lat: typeof anyPt.lat === "function" ? anyPt.lat() : Number(anyPt.lat),
            lng: typeof anyPt.lng === "function" ? anyPt.lng() : Number(anyPt.lng),
          };
        });

        const stepsList: RouteStepSummary[] = [];
        const firstLeg = primaryRoute.legs?.[0];
        if (firstLeg?.steps) {
          for (const st of firstLeg.steps) {
            const inst = st.instructions || "Continue along street";
            const distM = st.distanceMeters ?? 0;
            stepsList.push({
              instruction: inst,
              arrow: classifyManeuverArrow(inst),
              distanceLabel:
                distM >= 1000 ? `${(distM / 1000).toFixed(1)} km` : `${Math.round(distM)} m`,
            });
          }
        }

        onComputedRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationSeconds: Math.round((primaryRoute.durationMillis ?? 0) / 1000),
          pathCoords: extractedCoords,
          steps: stepsList,
        });
      })
      .catch(() => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onErrorRef.current("Using smart offline alley guidance for this pin.");
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, travelMode, recalcCounter, offRouteAlert]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

// Helper component to pan camera smoothly when selected city or destination updates
const MapViewportController: React.FC<{ focusCoord: GeoCoord | null; zoom?: number }> = ({
  focusCoord,
  zoom,
}) => {
  const map = useMap();
  const lastFocusRef = useRef<string>("");

  useEffect(() => {
    if (!map || !focusCoord) return;
    const key = `${focusCoord.lat.toFixed(4)},${focusCoord.lng.toFixed(4)}:${zoom ?? ""}`;
    if (lastFocusRef.current === key) return;
    lastFocusRef.current = key;
    map.panTo(focusCoord);
    if (typeof zoom === "number") {
      map.setZoom(zoom);
    }
  }, [map, focusCoord, zoom]);

  return null;
};

// ============================================================================
// Main Phase 3 Modal Component
// ============================================================================
export const VipTalkingMapModal: React.FC<VipTalkingMapModalProps> = ({
  isOpen,
  onClose,
  targetLanguage,
  onChangeLanguage,
  userUid,
  userName,
  userContinent = "Asia",
  landmarks,
  onSaveLandmark,
  onTriggerSosAlert,
  deliveryRequests,
  videoPosts,
  initialDestination = null,
}) => {
  const [selectedLang, setSelectedLang] = useState(targetLanguage || "English");
  const [phrases, setPhrases] = useState<MapGuidancePhrases>(() =>
    getLocalGuidancePhrases(targetLanguage || "English")
  );
  const [translatingVoice, setTranslatingVoice] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);

  // Current position & destination
  const [currentCoord, setCurrentCoord] = useState<GeoCoord>({ lat: 31.9958, lng: 44.3145 });
  const [focusCoord, setFocusCoord] = useState<GeoCoord | null>({ lat: 31.9958, lng: 44.3145 });
  const [destination, setDestination] = useState<VipMapDestinationTarget | null>(
    initialDestination || {
      label: "Al-Sadr Market Shop #14 (Blue Gate Alley)",
      city: "Najaf, Iraq",
      alleyNote: "Turn right beside the green tea stall into Blue Gate pedestrian alley.",
      coord: { lat: 31.9964, lng: 44.3168 },
      photoUrl: LOCAL_ASSETS.videoElectronicsWarehouseA,
    }
  );
  const [travelMode, setTravelMode] = useState<"DRIVING" | "WALKING" | "TWO_WHEELER">("DRIVING");
  const [mapTypeId, setMapTypeId] = useState<"roadmap" | "hybrid">("roadmap");
  const [routeOutput, setRouteOutput] = useState<RouteComputedOutput | null>(null);
  const [routeNotice, setRouteNotice] = useState<string | null>(null);
  const [recalcCounter, setRecalcCounter] = useState(0);

  // Kid & Elder-Friendly Turning / Off-Route / Arrival State
  const [navState, setNavState] = useState<"ready" | "on_track" | "wrong_turn" | "arrived">(
    "on_track"
  );
  const [currentStepIdx, setCurrentStepIdx] = useState(0);

  // Add My Home / Shop Location Drawer State
  const [pinDrawerOpen, setPinDrawerOpen] = useState(false);
  const [pinCoord, setPinCoord] = useState<GeoCoord>({ lat: 31.9958, lng: 44.3145 });
  const [pinName, setPinName] = useState("");
  const [pinCategory, setPinCategory] = useState<MapLandmarkItem["category"]>("shop");
  const [pinCity, setPinCity] = useState("Najaf, Iraq");
  const [pinAlleyNote, setPinAlleyNote] = useState("");
  const [pinPhotoUrl, setPinPhotoUrl] = useState("");
  const [pinVisibility, setPinVisibility] = useState<"public" | "private">("public");
  const [geocodingAddress, setGeocodingAddress] = useState(false);
  const [pinToast, setPinToast] = useState<string | null>(null);

  // AI Driver Safety Co-Pilot & Audio Driving Mode State
  const [drivingSafetyMoving, setDrivingSafetyMoving] = useState(false);
  const [liveSpeedKmh, setLiveSpeedKmh] = useState(0);
  const [safeAudioPlaying, setSafeAudioPlaying] = useState(false);
  const [frontCamMonitorActive, setFrontCamMonitorActive] = useState(false);
  const [drowsyAlertActive, setDrowsyAlertActive] = useState(false);
  const [rearHazardActive, setRearHazardActive] = useState(false);
  const [emergencyContact, setEmergencyContact] = useState("+964 780 000 0000 (Family)");
  const [sosCountdownSec, setSosCountdownSec] = useState<number | null>(null);
  const [sosSentLog, setSosSentLog] = useState<string | null>(null);

  const frontCamVideoRef = useRef<HTMLVideoElement | null>(null);
  const frontCamStreamRef = useRef<MediaStream | null>(null);
  const drowsyIntervalRef = useRef<number | null>(null);
  const prevLuminanceRef = useRef<number | null>(null);
  const darkCyclesRef = useRef(0);
  const lastSpokenNavRef = useRef<string>("");

  const mapsLangCode = useMemo(() => resolveGoogleMapsLanguageCode(selectedLang), [selectedLang]);

  // Sync incoming initialDestination when opened from Express Riders
  useEffect(() => {
    if (initialDestination) {
      setDestination(initialDestination);
      if (initialDestination.coord) {
        setFocusCoord(initialDestination.coord);
      }
      setNavState("on_track");
    }
  }, [initialDestination]);

  // Keep selected language phrases fresh via local pack + Gemini 180+ language live phrasing
  useEffect(() => {
    if (!isOpen) return;
    const base = getLocalGuidancePhrases(selectedLang);
    setPhrases(base);

    const lower = selectedLang.toLowerCase();
    const isBuiltIn =
      lower === "english" ||
      lower.startsWith("urdu") ||
      lower.startsWith("arabic") ||
      lower.startsWith("iraqi") ||
      lower.startsWith("persian") ||
      lower.startsWith("hindi") ||
      lower.startsWith("turkish") ||
      lower.startsWith("spanish") ||
      lower.startsWith("french") ||
      lower.startsWith("swahili") ||
      lower.startsWith("kurdish") ||
      lower.startsWith("chinese");

    if (isBuiltIn) return;

    let cancelled = false;
    setTranslatingVoice(true);
    fetch("/api/maps/translate-guidance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: selectedLang,
        streetOrLandmark: destination?.label || "Main Bazaar Street",
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setPhrases((prev) => ({
          ...prev,
          onTrack: String(data.onTrack || prev.onTrack),
          wrongTurn: String(data.wrongTurn || prev.wrongTurn),
          arrived: String(data.arrived || prev.arrived),
          drowsyWakeUp: String(data.drowsyWakeUp || prev.drowsyWakeUp),
          rearHazard: String(data.rearHazard || prev.rearHazard),
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setTranslatingVoice(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedLang, destination?.label]);

  const stopFrontCameraMonitor = useCallback(() => {
    if (drowsyIntervalRef.current !== null) {
      window.clearInterval(drowsyIntervalRef.current);
      drowsyIntervalRef.current = null;
    }
    if (frontCamStreamRef.current) {
      frontCamStreamRef.current.getTracks().forEach((t) => t.stop());
      frontCamStreamRef.current = null;
    }
    if (frontCamVideoRef.current) {
      frontCamVideoRef.current.srcObject = null;
    }
    setFrontCamMonitorActive(false);
  }, []);

  // Cleanup everything on modal close or unmount
  useEffect(() => {
    if (!isOpen) {
      stopFrontCameraMonitor();
      stopSafeDrivingAudioStream();
      stopVipMapVoice();
      setSafeAudioPlaying(false);
      setSosCountdownSec(null);
    }
    return () => {
      stopFrontCameraMonitor();
      stopSafeDrivingAudioStream();
      stopVipMapVoice();
    };
  }, [isOpen, stopFrontCameraMonitor]);

  // Safe Driving Audio toggle sync
  useEffect(() => {
    if (!isOpen) return;
    if ((drivingSafetyMoving || safeAudioPlaying) && !voiceMuted) {
      startSafeDrivingAudioStream(voiceMuted);
    } else {
      stopSafeDrivingAudioStream();
    }
  }, [isOpen, drivingSafetyMoving, safeAudioPlaying, voiceMuted]);

  const triggerDrowsinessAlarm = useCallback(() => {
    setDrowsyAlertActive(true);
    playDrowsySirenAlarm(voiceMuted);
    speakVipMapVoice(phrases.drowsyWakeUp, selectedLang, {
      urgent: true,
      muted: voiceMuted,
    });
  }, [phrases.drowsyWakeUp, selectedLang, voiceMuted]);

  const triggerRearHazardWarning = useCallback(() => {
    setRearHazardActive(true);
    playHazardBeep(voiceMuted);
    speakVipMapVoice(phrases.rearHazard, selectedLang, {
      urgent: true,
      muted: voiceMuted,
    });
    window.setTimeout(() => setRearHazardActive(false), 6000);
  }, [phrases.rearHazard, selectedLang, voiceMuted]);

  const startCrashSosCountdown = useCallback(
    (triggerType: SafetySosAlertItem["triggerType"] = "crash_15s") => {
      setSosSentLog(null);
      setSosCountdownSec(15);
      speakVipMapVoice(phrases.sosTriggered, selectedLang, {
        urgent: true,
        muted: voiceMuted,
      });
      // Immediately record active countdown event for reference if needed
      if (triggerType !== "crash_15s") {
        onTriggerSosAlert({
          id: `sos_${Date.now()}`,
          ownerId: userUid,
          driverName: userName,
          triggerType,
          lat: currentCoord.lat,
          lng: currentCoord.lng,
          locationLabel: destination?.city || pinCity || "Active Route GPS Pin",
          emergencyContact,
          status: "active",
          createdAtMs: Date.now(),
        });
      }
    },
    [
      phrases.sosTriggered,
      selectedLang,
      voiceMuted,
      onTriggerSosAlert,
      userUid,
      userName,
      currentCoord.lat,
      currentCoord.lng,
      destination?.city,
      pinCity,
      emergencyContact,
    ]
  );

  // 15-second crash countdown timer
  useEffect(() => {
    if (sosCountdownSec === null) return;
    if (sosCountdownSec <= 0) {
      const gpsUrl = `https://maps.google.com/?q=${currentCoord.lat.toFixed(5)},${currentCoord.lng.toFixed(5)}`;
      const alertItem: SafetySosAlertItem = {
        id: `sos_${Date.now()}`,
        ownerId: userUid,
        driverName: userName,
        triggerType: "crash_15s",
        lat: currentCoord.lat,
        lng: currentCoord.lng,
        locationLabel: `${destination?.label || pinCity} (${currentCoord.lat.toFixed(4)}, ${currentCoord.lng.toFixed(4)})`,
        emergencyContact,
        status: "dispatched",
        createdAtMs: Date.now(),
      };
      onTriggerSosAlert(alertItem);
      setSosSentLog(`SOS DISPATCHED TO ${emergencyContact} · Exact GPS: ${gpsUrl}`);
      setSosCountdownSec(null);
      playDrowsySirenAlarm(voiceMuted);
      return;
    }

    const timer = window.setTimeout(() => {
      playSosCountdownTick(voiceMuted);
      setSosCountdownSec((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [
    sosCountdownSec,
    currentCoord.lat,
    currentCoord.lng,
    userUid,
    userName,
    destination?.label,
    pinCity,
    emergencyContact,
    onTriggerSosAlert,
    voiceMuted,
  ]);

  // DeviceMotion crash spike listener when modal is open
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const handleMotion = (ev: DeviceMotionEvent) => {
      const acc = ev.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      // Sudden severe G-spike (~2.8G+) indicates hard impact
      if (mag > 28 && sosCountdownSec === null) {
        startCrashSosCountdown("crash_15s");
      }
    };
    window.addEventListener("devicemotion", handleMotion);
    return () => window.removeEventListener("devicemotion", handleMotion);
  }, [isOpen, sosCountdownSec, startCrashSosCountdown]);

  // Geolocation live watch when modal is open
  useEffect(() => {
    if (!isOpen || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const nextPt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentCoord(nextPt);
        const speedKmh =
          typeof pos.coords.speed === "number" && pos.coords.speed >= 0
            ? Math.round(pos.coords.speed * 3.6)
            : 0;
        setLiveSpeedKmh(speedKmh);
        if (speedKmh > 8) {
          setDrivingSafetyMoving(true);
        }

        if (destination?.coord) {
          const distToDest = haversineMeters(nextPt, destination.coord);
          if (distToDest <= 25) {
            setNavState("arrived");
            if (lastSpokenNavRef.current !== "arrived") {
              lastSpokenNavRef.current = "arrived";
              speakVipMapVoice(phrases.arrived, selectedLang, { urgent: true, muted: voiceMuted });
            }
          } else if (routeOutput?.pathCoords && routeOutput.pathCoords.length > 1) {
            const devM = distanceToPolylineMeters(nextPt, routeOutput.pathCoords);
            if (devM > 45) {
              setNavState("wrong_turn");
              if (lastSpokenNavRef.current !== "wrong_turn") {
                lastSpokenNavRef.current = "wrong_turn";
                speakVipMapVoice(phrases.wrongTurn, selectedLang, {
                  urgent: true,
                  muted: voiceMuted,
                });
                setRecalcCounter((c) => c + 1);
              }
            }
          }
        }
      },
      () => {
        // Keep manual / city GPS when permission blocked
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [isOpen, destination?.coord, routeOutput?.pathCoords, phrases, selectedLang, voiceMuted]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setFocusCoord(currentCoord);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentCoord(c);
        setFocusCoord(c);
        setPinCoord(c);
        speakVipMapVoice(phrases.onTrack, selectedLang, { muted: voiceMuted });
      },
      () => {
        setFocusCoord(currentCoord);
      }
    );
  };

  const handleToggleFrontCameraDrowsiness = async () => {
    if (frontCamMonitorActive) {
      stopFrontCameraMonitor();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      triggerDrowsinessAlarm();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false,
      });
      frontCamStreamRef.current = stream;
      setFrontCamMonitorActive(true);
      darkCyclesRef.current = 0;

      window.setTimeout(() => {
        if (frontCamVideoRef.current) {
          frontCamVideoRef.current.srcObject = stream;
          void frontCamVideoRef.current.play().catch(() => {});
        }
      }, 40);

      // Periodic optical + optional Gemini frame check every 2.5 seconds
      drowsyIntervalRef.current = window.setInterval(async () => {
        const video = frontCamVideoRef.current;
        if (!video || video.readyState < 2) return;
        const canvas = document.createElement("canvas");
        canvas.width = 96;
        canvas.height = 72;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, 96, 72);
        const frameData = ctx.getImageData(24, 18, 48, 22).data;
        let lumSum = 0;
        for (let i = 0; i < frameData.length; i += 4) {
          lumSum += 0.299 * frameData[i] + 0.587 * frameData[i + 1] + 0.114 * frameData[i + 2];
        }
        const avgLum = lumSum / (frameData.length / 4);
        const prev = prevLuminanceRef.current;
        prevLuminanceRef.current = avgLum;

        // If eye-region stays abnormally dark/motionless across cycles or sudden loom occurs
        if (avgLum < 38 || (prev !== null && Math.abs(avgLum - prev) < 0.35)) {
          darkCyclesRef.current += 1;
        } else {
          darkCyclesRef.current = 0;
        }

        if (darkCyclesRef.current >= 3) {
          darkCyclesRef.current = 0;
          // Confirm via backend AI driver-safety-check if available, or trigger immediately
          try {
            const snapshot = canvas.toDataURL("image/jpeg", 0.65);
            const res = await fetch("/api/ai/driver-safety-check", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ imageBase64: snapshot, mimeType: "image/jpeg" }),
            });
            const ai = await res.json();
            if (ai?.eyesClosedOrDrowsy) {
              triggerDrowsinessAlarm();
            } else if (ai?.suddenHazard) {
              triggerRearHazardWarning();
            }
          } catch {
            triggerDrowsinessAlarm();
          }
        }
      }, 2500);
    } catch {
      setPinToast("Allow front camera permission or use Test Sleepy Alert below.");
    }
  };

  const handleOpenAddPinHere = async (coordOverride?: GeoCoord) => {
    const target = coordOverride || currentCoord;
    setPinCoord(target);
    setPinDrawerOpen(true);
    setGeocodingAddress(true);
    try {
      const res = await fetch("/api/maps/reverse-geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: target.lat,
          lng: target.lng,
          language: mapsLangCode,
        }),
      });
      const data = await res.json();
      if (data.streetOrAlley) {
        setPinCity(data.formattedAddress || pinCity);
        setPinAlleyNote((prev) => prev || `Street / Alley: ${data.streetOrAlley}`);
      }
    } catch {
      // Keep user's editable alley notes cleanly
    } finally {
      setGeocodingAddress(false);
    }
  };

  const handleSaveNewLandmark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinName.trim()) return;
    const item: MapLandmarkItem = {
      id: `lm_${Date.now()}`,
      ownerId: userUid,
      ownerName: userName,
      name: pinName.trim().slice(0, 100),
      category: pinCategory,
      city: pinCity.trim() || "Local Neighborhood",
      continent: userContinent,
      lat: pinCoord.lat,
      lng: pinCoord.lng,
      alleyNote: pinAlleyNote.trim() || "Pinned via TAVIS 1-Tap Location Tool",
      photoUrl: pinPhotoUrl || LOCAL_ASSETS.vipSaffronLuxury,
      visibility: pinVisibility,
      createdAtMs: Date.now(),
    };
    onSaveLandmark(item);
    setDestination({
      label: item.name,
      city: item.city,
      alleyNote: item.alleyNote,
      coord: { lat: item.lat, lng: item.lng },
      photoUrl: item.photoUrl,
    });
    setFocusCoord({ lat: item.lat, lng: item.lng });
    setPinDrawerOpen(false);
    setPinName("");
    setPinAlleyNote("");
    setPinPhotoUrl("");
    setPinToast(`Saved "${item.name}" to global VIP map & voice guide!`);
    window.setTimeout(() => setPinToast(null), 4000);
  };

  const handleTestCorrectTurn = () => {
    setNavState("on_track");
    const steps = routeOutput?.steps;
    let announcement = phrases.onTrack;
    if (steps && steps.length > 0) {
      const nextIdx = (currentStepIdx + 1) % steps.length;
      setCurrentStepIdx(nextIdx);
      announcement = `${steps[nextIdx].instruction}. ${phrases.onTrack}`;
    } else if (destination) {
      announcement = `Head straight toward ${destination.label}. ${phrases.onTrack}`;
    }
    speakVipMapVoice(announcement, selectedLang, { urgent: true, muted: voiceMuted });
  };

  const handleSimulateWrongTurn = () => {
    setNavState("wrong_turn");
    setRecalcCounter((c) => c + 1);
    speakVipMapVoice(phrases.wrongTurn, selectedLang, { urgent: true, muted: voiceMuted });
  };

  const handleSimulateArrival = () => {
    setNavState("arrived");
    const destVoice = destination
      ? `${phrases.arrived} (${destination.label})`
      : phrases.arrived;
    speakVipMapVoice(destVoice, selectedLang, { urgent: true, muted: voiceMuted });
  };

  if (!isOpen) return null;

  const activeStep: RouteStepSummary =
    routeOutput?.steps[currentStepIdx] || {
      instruction:
        navState === "wrong_turn"
          ? phrases.wrongTurn
          : navState === "arrived"
          ? phrases.arrived
          : destination?.alleyNote || `Follow glowing VIP arrow toward ${destination?.label || "Destination"}`,
      arrow:
        navState === "wrong_turn"
          ? "uturn"
          : navState === "arrived"
          ? "arrived"
          : "straight",
      distanceLabel: routeOutput
        ? `${(routeOutput.distanceMeters / 1000).toFixed(1)} km`
        : "250 m",
    };

  const renderBigVipArrow = (kind: TurnArrowKind) => {
    const cls = "w-11 h-11 drop-shadow-lg";
    if (kind === "uturn") return <RotateCcw className={`${cls} text-rose-300 animate-bounce`} />;
    if (kind === "arrived") return <Flag className={`${cls} text-emerald-300`} />;
    if (kind === "left") return <ArrowLeft className={`${cls} text-[#FFD700] animate-pulse`} />;
    if (kind === "right") return <ArrowRight className={`${cls} text-[#FFD700] animate-pulse`} />;
    return <ArrowUp className={`${cls} text-[#FFD700] animate-pulse`} />;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-zinc-950 text-white border border-amber-400/35 rounded-3xl w-full max-w-6xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[95vh]">
        {/* Header Bar */}
        <div
          className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 shrink-0"
          style={{
            background: "linear-gradient(135deg, #2b000b 0%, #5A0016 58%, #09090b 100%)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#FFD700]/20 border border-[#FFD700]/50 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-[#FFD700]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base sm:text-lg font-extrabold tracking-tight truncate">
                  TAVIS Global VIP Talking Map &amp; AI Life-Saver Co-Pilot
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-extrabold">
                  180+ Languages · 7 Continents
                </span>
              </div>
              <p className="text-[11px] text-amber-100/85 truncate">
                Worldwide Streets &amp; Alleys · Kid/Elder Visual Voice Guide · Drowsiness, Hazard &amp; 15s Crash SOS
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* 180+ Language Selector */}
            <select
              aria-label="Select Voice Guidance Language (180+ Languages)"
              value={selectedLang}
              onChange={(e) => {
                setSelectedLang(e.target.value);
                onChangeLanguage?.(e.target.value);
              }}
              className="max-w-[180px] px-2.5 py-2 rounded-xl bg-black/60 border border-[#FFD700]/45 text-xs font-bold text-[#FFD700]"
            >
              {MAP_180_PLUS_LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setVoiceMuted((m) => {
                  const next = !m;
                  if (next) {
                    stopVipMapVoice();
                    stopSafeDrivingAudioStream();
                  }
                  return next;
                });
              }}
              className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              aria-label={voiceMuted ? "Unmute VIP Voice" : "Mute VIP Voice"}
            >
              {voiceMuted ? (
                <VolumeX className="w-4 h-4 text-rose-300" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-300" />
              )}
              <span className="hidden sm:inline">{voiceMuted ? "Muted" : "Voice On"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label="Close VIP Map"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Scrollable Workspace */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* CRITICAL 15-SECOND CRASH SOS COUNTDOWN OVERLAY BANNER */}
          {sosCountdownSec !== null && (
            <div className="p-4 rounded-2xl bg-rose-700 border-2 border-white shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse">
              <div className="flex items-center gap-3">
                <Siren className="w-9 h-9 text-white shrink-0" />
                <div>
                  <strong className="text-sm sm:text-base font-extrabold block">
                    CRASH / EMERGENCY IMPACT DETECTED — SOS IN {sosCountdownSec}s
                  </strong>
                  <span className="text-xs text-rose-100 block">
                    Sending exact GPS ({currentCoord.lat.toFixed(5)}, {currentCoord.lng.toFixed(5)}) to{" "}
                    {emergencyContact}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSosCountdownSec(null);
                  stopVipMapVoice();
                  setPinToast("Crash SOS Alert cancelled — glad you are safe!");
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-rose-900 font-extrabold text-xs sm:text-sm cursor-pointer shrink-0 shadow"
              >
                I&apos;m Okay — Cancel SOS ({sosCountdownSec}s)
              </button>
            </div>
          )}

          {sosSentLog && (
            <div className="p-3 rounded-2xl bg-rose-950 border border-rose-400 text-rose-100 text-xs font-bold flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-rose-300 shrink-0" />
                <span>{sosSentLog}</span>
              </span>
              <button
                type="button"
                onClick={() => setSosSentLog(null)}
                className="underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* KID & ELDER-FRIENDLY BIG VIP GUIDANCE BANNER */}
          <div
            className={`p-4 rounded-2xl border-2 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
              navState === "wrong_turn"
                ? "bg-rose-950/90 border-rose-400"
                : navState === "arrived"
                ? "bg-emerald-950/90 border-emerald-400"
                : "bg-zinc-900 border-[#FFD700]/70"
            }`}
          >
            <div className="flex items-center gap-4 min-w-0">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 border ${
                  navState === "wrong_turn"
                    ? "bg-rose-600/40 border-rose-300"
                    : navState === "arrived"
                    ? "bg-emerald-600/40 border-emerald-300"
                    : "bg-[#5A0016] border-[#FFD700]"
                }`}
              >
                {renderBigVipArrow(activeStep.arrow)}
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {navState === "wrong_turn" ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>WRONG WAY — TURN BACK</span>
                    </span>
                  ) : navState === "arrived" ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1">
                      <Flag className="w-3.5 h-3.5" />
                      <span>VIP ARRIVAL CONFIRMED — STOP HERE</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600/30 border border-emerald-400/60 text-emerald-200 text-[11px] font-extrabold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      <span>You are on the right track!</span>
                    </span>
                  )}

                  {translatingVoice && (
                    <span className="text-[10px] text-amber-300 inline-flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Adapting {selectedLang} voice...</span>
                    </span>
                  )}
                </div>

                <p className="text-sm sm:text-base font-extrabold text-white leading-snug">
                  {navState === "wrong_turn"
                    ? phrases.wrongTurn
                    : navState === "arrived"
                    ? phrases.arrived
                    : activeStep.instruction}
                </p>

                <p className="text-xs text-zinc-300">
                  Target: <strong className="text-[#FFD700]">{destination?.label || "Any Street"}</strong>{" "}
                  · {activeStep.distanceLabel}
                  {routeOutput
                    ? ` (${Math.max(1, Math.round(routeOutput.durationSeconds / 60))} min)`
                    : ""}
                </p>
              </div>
            </div>

            {/* Destination Landmark Photo Thumbnail for Elders & Kids + Voice Actions */}
            <div className="flex items-center gap-2.5 shrink-0">
              {destination?.photoUrl && (
                <img
                  src={destination.photoUrl}
                  alt={destination.label}
                  className="w-16 h-16 rounded-xl object-cover border-2 border-[#FFD700]/60 shrink-0"
                />
              )}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={handleTestCorrectTurn}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Speak Next Turn</span>
                </button>
                <button
                  type="button"
                  onClick={handleSimulateWrongTurn}
                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                  <span>Test Wrong Turn</span>
                </button>
                <button
                  type="button"
                  onClick={handleSimulateArrival}
                  className="px-3 py-2 rounded-xl bg-[#FFD700] hover:bg-amber-300 text-black text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>VIP Arrival</span>
                </button>
              </div>
            </div>
          </div>

          {pinToast && (
            <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-400/50 text-emerald-100 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{pinToast}</span>
            </div>
          )}

          {/* GOOGLE MAPS VIEWPORT + 1-TAP CONTROLS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 8 Cols: Full Interactive Map */}
            <div className="lg:col-span-8 space-y-3">
              {MAPS_API_KEY ? (
                <APIProvider apiKey={MAPS_API_KEY} language={mapsLangCode}>
                  {/* Top Search, Travel Mode & Add Pin Bar */}
                  <div className="flex flex-wrap items-center gap-2">
                    <MapPlacesSearchControl
                      mapsLanguage={mapsLangCode}
                      onSelectPlaceCoord={(dest) => {
                        setDestination(dest);
                        if (dest.coord) setFocusCoord(dest.coord);
                        setNavState("on_track");
                        speakVipMapVoice(
                          `Navigating to ${dest.label}. ${phrases.onTrack}`,
                          selectedLang,
                          { muted: voiceMuted }
                        );
                      }}
                    />

                    <div className="flex items-center gap-1 bg-zinc-900 border border-white/15 rounded-xl p-1">
                      {[
                        { id: "DRIVING" as const, icon: Car, label: "Car" },
                        { id: "TWO_WHEELER" as const, icon: Bike, label: "Bike" },
                        { id: "WALKING" as const, icon: Navigation, label: "Walk" },
                      ].map((mode) => {
                        const Icon = mode.icon;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setTravelMode(mode.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                              travelMode === mode.id
                                ? "bg-[#FFD700] text-black"
                                : "text-zinc-300 hover:bg-white/10"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{mode.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setMapTypeId((m) => (m === "roadmap" ? "hybrid" : "roadmap"))
                      }
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-sky-400" />
                      <span>{mapTypeId === "roadmap" ? "Satellite Alleys" : "Street Map"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLocateMe}
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LocateFixed className="w-3.5 h-3.5 text-emerald-400" />
                      <span>My GPS</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleOpenAddPinHere()}
                      className="px-3.5 py-2 rounded-xl bg-[#5A0016] hover:bg-[#73001c] border border-[#FFD700]/60 text-[#FFD700] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add My Home / Shop Location</span>
                    </button>
                  </div>

                  {/* Quick 7-Continent Street & Alley Jump Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {GLOBAL_QUICK_CITIES.map((city) => (
                      <button
                        key={city.label}
                        type="button"
                        onClick={() => {
                          const pt = { lat: city.lat, lng: city.lng };
                          setCurrentCoord({ lat: city.lat - 0.004, lng: city.lng - 0.004 });
                          setFocusCoord(pt);
                          setDestination({
                            label: city.label,
                            city: city.continent,
                            alleyNote: city.alleyHint,
                            coord: pt,
                          });
                          setNavState("on_track");
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-zinc-200 whitespace-nowrap cursor-pointer"
                      >
                        {city.label}
                      </button>
                    ))}
                  </div>

                  {/* Explicit-Height GoogleMap Canvas (CF2 compliant) */}
                  <div className="relative h-[340px] sm:h-[420px] w-full rounded-2xl overflow-hidden border border-white/15 bg-zinc-900">
                    <GoogleMap
                      mapId="DEMO_MAP_ID"
                      defaultCenter={currentCoord}
                      defaultZoom={15}
                      mapTypeId={mapTypeId}
                      gestureHandling="greedy"
                      streetViewControl={true}
                      fullscreenControl={false}
                      internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                      onClick={(ev) => {
                        const latLng = ev.detail.latLng;
                        if (latLng && pinDrawerOpen) {
                          setPinCoord({ lat: latLng.lat, lng: latLng.lng });
                        }
                      }}
                    >
                      <MapViewportController focusCoord={focusCoord} />

                      {/* Driver / User Current Position Pin */}
                      <AdvancedMarker position={currentCoord} title="Your Live Location">
                        <div className="w-7 h-7 rounded-full bg-sky-500 border-2 border-white shadow-xl flex items-center justify-center">
                          <Navigation className="w-3.5 h-3.5 text-white fill-white" />
                        </div>
                      </AdvancedMarker>

                      {/* Active Destination Marker */}
                      {destination?.coord && (
                        <AdvancedMarker
                          position={destination.coord}
                          title={destination.label}
                        >
                          <Pin
                            background="#5A0016"
                            borderColor="#FFD700"
                            glyphColor="#FFD700"
                          />
                        </AdvancedMarker>
                      )}

                      {/* Global Seeded + User-Added Landmark Pins */}
                      {landmarks.map((lm) => (
                        <AdvancedMarker
                          key={lm.id}
                          position={{ lat: lm.lat, lng: lm.lng }}
                          title={`${lm.name} · ${lm.city}`}
                          onClick={() => {
                            setDestination({
                              label: lm.name,
                              city: lm.city,
                              alleyNote: lm.alleyNote,
                              coord: { lat: lm.lat, lng: lm.lng },
                              photoUrl: lm.photoUrl,
                            });
                            setFocusCoord({ lat: lm.lat, lng: lm.lng });
                            setNavState("on_track");
                            speakVipMapVoice(
                              `${lm.name}. ${lm.alleyNote}`,
                              selectedLang,
                              { muted: voiceMuted }
                            );
                          }}
                        >
                          <div className="px-2 py-1 rounded-xl bg-zinc-950/90 border border-[#FFD700]/75 text-white text-[10px] font-bold shadow-lg flex items-center gap-1 cursor-pointer hover:scale-105 transition-transform">
                            {lm.category === "home" ? (
                              <Home className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Store className="w-3 h-3 text-[#FFD700]" />
                            )}
                            <span className="max-w-[110px] truncate">{lm.name}</span>
                          </div>
                        </AdvancedMarker>
                      ))}

                      {/* Modern Routes API Polyline Layer */}
                      <VipRouteOverlay
                        origin={currentCoord}
                        destination={destination?.coord || destination?.label || null}
                        travelMode={travelMode}
                        offRouteAlert={navState === "wrong_turn"}
                        recalcCounter={recalcCounter}
                        onRouteComputed={(out) => {
                          setRouteOutput(out);
                          setCurrentStepIdx(0);
                        }}
                        onRouteError={(msg) => setRouteNotice(msg)}
                      />
                    </GoogleMap>

                    {routeNotice && (
                      <div className="absolute bottom-2 left-2 right-2 px-3 py-1.5 rounded-xl bg-black/80 border border-white/15 text-[11px] text-amber-200">
                        {routeNotice}
                      </div>
                    )}
                  </div>
                </APIProvider>
              ) : (
                <div className="h-[340px] rounded-2xl border border-amber-400/40 bg-zinc-900 p-6 flex flex-col items-center justify-center text-center space-y-2">
                  <Compass className="w-10 h-10 text-amber-300" />
                  <p className="text-sm font-bold text-white">
                    Configure VITE_GOOGLE_MAPS_API_KEY to activate live Google Maps tiles.
                  </p>
                  <p className="text-xs text-zinc-400">
                    Voice guidance, 1-tap landmarks, and AI Driver Safety Co-Pilot remain fully operational.
                  </p>
                </div>
              )}

              {/* 1-TAP ADD MY HOME / SHOP LOCATION FORM (Anti-Fake Live Camera Photo) */}
              {pinDrawerOpen && (
                <form
                  onSubmit={handleSaveNewLandmark}
                  className="p-4 rounded-2xl bg-zinc-900 border border-[#FFD700]/50 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-extrabold text-[#FFD700] flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" />
                        <span>1-Tap Pin My Home, Shop or Alley Landmark</span>
                      </h3>
                      <p className="text-[11px] text-zinc-400">
                        GPS Pin: {pinCoord.lat.toFixed(5)}, {pinCoord.lng.toFixed(5)} · Tap anywhere on map to adjust
                        {geocodingAddress ? " · Looking up street name..." : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPinDrawerOpen(false)}
                      className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={pinName}
                      onChange={(e) => setPinName(e.target.value)}
                      placeholder="Location Name (e.g. Bilal Solar Shop / My House)"
                      className="sm:col-span-2 px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white"
                    />
                    <select
                      value={pinCategory}
                      onChange={(e) =>
                        setPinCategory(e.target.value as MapLandmarkItem["category"])
                      }
                      className="px-3 py-2 rounded-xl bg-black border border-white/15 text-xs font-bold text-white"
                    >
                      <option value="shop">Shop / Bazaar Stall</option>
                      <option value="home">My Home</option>
                      <option value="warehouse">Factory / Warehouse</option>
                      <option value="mosque_landmark">Village / Corner Landmark</option>
                      <option value="rider_hub">Express Rider Stop</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={pinCity}
                      onChange={(e) => setPinCity(e.target.value)}
                      placeholder="City / Village (e.g. Najaf, Baghdad, Lahore, Karachi)"
                      className="px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={pinAlleyNote}
                      onChange={(e) => setPinAlleyNote(e.target.value)}
                      placeholder="Alley / Door clue (e.g. Next to green bakery gate)"
                      className="px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white"
                    />
                  </div>

                  <div className="bg-white text-slate-950 rounded-2xl overflow-hidden">
                    <LiveCameraCaptureBox
                      mode="photo_or_clip"
                      compact
                      title="Live Landmark Photo (Real Unfiltered Camera)"
                      subtitle="Take a quick real photo of the shop gate, alley sign, or front door so drivers recognize it."
                      storageFolder="map_landmark_photos"
                      existingProofUrl={pinPhotoUrl || null}
                      onVerified={(res) => setPinPhotoUrl(res.previewUrl)}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPinVisibility((v) => (v === "public" ? "private" : "public"))
                      }
                      className="px-3 py-2 rounded-xl bg-black border border-white/15 text-xs font-bold text-zinc-200 cursor-pointer"
                    >
                      Visibility: {pinVisibility === "public" ? "Public Map Pin" : "Private (Family Only)"}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Save Location &amp; Voice Pin
                    </button>
                  </div>
                </form>
              )}

              {/* PARKED VIDEO HUB vs MOVING SAFE DRIVING AUDIO BAR */}
              <div className="p-4 rounded-2xl bg-zinc-900 border border-white/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {drivingSafetyMoving ? (
                      <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                    ) : (
                      <Play className="w-4 h-4 text-[#FFD700]" />
                    )}
                    <strong className="text-xs sm:text-sm font-extrabold">
                      {drivingSafetyMoving
                        ? "Safe Driving Audio Mode Active (Video Locked for Safety)"
                        : "Parked Video Hub (Vehicle Stationary)"}
                    </strong>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono-num text-zinc-300">
                      {liveSpeedKmh > 0 ? `${liveSpeedKmh} km/h` : drivingSafetyMoving ? "Moving" : "Parked (0 km/h)"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDrivingSafetyMoving((m) => {
                          const next = !m;
                          if (next) {
                            setSafeAudioPlaying(true);
                            speakVipMapVoice(phrases.safeAudioBanner, selectedLang, {
                              muted: voiceMuted,
                            });
                          }
                          return next;
                        });
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                        drivingSafetyMoving
                          ? "bg-emerald-600 text-white"
                          : "bg-white/10 hover:bg-white/20 text-zinc-200"
                      }`}
                    >
                      {drivingSafetyMoving ? "Switch to Parked" : "Simulate Moving / Drive"}
                    </button>
                  </div>
                </div>

                {drivingSafetyMoving ? (
                  <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-400/40 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs">
                      <Music className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span>{phrases.safeAudioBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSafeAudioPlaying((s) => !s)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {safeAudioPlaying ? (
                        <>
                          <Square className="w-3 h-3 fill-white" />
                          <span>Pause Driving Audio</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-white" />
                          <span>Play TAVIS Audio</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(videoPosts.length > 0
                      ? videoPosts.slice(0, 3)
                      : [
                          {
                            id: "parked_1",
                            title: "Lahore Bazaar Evening Market Highlights",
                            creatorName: "TAVIS Creators",
                            imageUrl: LOCAL_ASSETS.liveFashionBazaar,
                          },
                          {
                            id: "parked_2",
                            title: "Baghdad Saffron & Spice Hub Tour",
                            creatorName: "Tigris Trade",
                            imageUrl: LOCAL_ASSETS.vipSaffronLuxury,
                          },
                          {
                            id: "parked_3",
                            title: "Najaf Solar & Electronics Showcase",
                            creatorName: "Al-Noor Tech",
                            imageUrl: LOCAL_ASSETS.videoElectronicsWarehouseA,
                          },
                        ]
                    ).map((vid) => (
                      <div
                        key={vid.id}
                        className="p-2 rounded-xl bg-black border border-white/10 flex items-center gap-2.5"
                      >
                        <img
                          src={vid.imageUrl || LOCAL_ASSETS.liveFashionBazaar}
                          alt={vid.title}
                          className="w-12 h-14 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <strong className="text-[11px] font-bold text-white line-clamp-2 block">
                            {vid.title}
                          </strong>
                          <span className="text-[10px] text-zinc-400 block truncate">
                            {vid.creatorName}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 Cols: AI Driver Safety Co-Pilot + Landmarks + Express Riders Queue */}
            <div className="lg:col-span-4 space-y-4">
              {/* AI DRIVER SAFETY CO-PILOT PANEL */}
              <div className="p-4 rounded-2xl bg-zinc-900 border border-rose-400/40 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>AI Driver Life-Saver Co-Pilot</span>
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-bold">
                    24/7 Active
                  </span>
                </div>

                {/* Front Camera Drowsiness Monitor */}
                <div className="p-3 rounded-xl bg-black border border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-200 inline-flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5" />
                      <span>Eye-Closure &amp; Sleepiness Guard</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleFrontCameraDrowsiness()}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                        frontCamMonitorActive
                          ? "bg-emerald-600 text-white"
                          : "bg-white/10 hover:bg-white/20 text-zinc-200"
                      }`}
                    >
                      {frontCamMonitorActive ? "Camera Guard ON" : "Start Front Cam"}
                    </button>
                  </div>

                  {frontCamMonitorActive && (
                    <video
                      ref={frontCamVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-24 rounded-lg object-cover border border-emerald-500/40"
                    />
                  )}

                  {drowsyAlertActive && (
                    <div className="p-2.5 rounded-xl bg-rose-700 text-white text-[11px] font-extrabold space-y-1.5">
                      <p>{phrases.drowsyWakeUp}</p>
                      <button
                        type="button"
                        onClick={() => setDrowsyAlertActive(false)}
                        className="px-2.5 py-1 rounded bg-white text-rose-900 text-[10px] font-extrabold cursor-pointer"
                      >
                        I Am Awake — Silence Alarm
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={triggerDrowsinessAlarm}
                    className="w-full py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-extrabold cursor-pointer"
                  >
                    Test Sleepy Wake-Up Alarm + Voice
                  </button>
                </div>

                {/* Rear Approaching Vehicle Hazard */}
                <div className="p-3 rounded-xl bg-black border border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-200 inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      <span>Approaching Vehicle Radar</span>
                    </span>
                    <span className="text-[10px] text-emerald-300 font-bold">Motion + Vision</span>
                  </div>
                  {rearHazardActive && (
                    <div className="p-2 rounded-lg bg-amber-600 text-slate-950 text-[11px] font-extrabold">
                      {phrases.rearHazard}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={triggerRearHazardWarning}
                    className="w-full py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[11px] font-extrabold cursor-pointer"
                  >
                    Test Approaching Vehicle Warning
                  </button>
                </div>

                {/* 15-Second Crash SOS Contacts */}
                <div className="p-3 rounded-xl bg-black border border-white/10 space-y-2">
                  <label className="text-[11px] font-bold text-rose-200 block">
                    Family / Emergency SOS Contact (15s Auto-Dispatch):
                  </label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => startCrashSosCountdown("crash_15s")}
                    className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Siren className="w-3.5 h-3.5" />
                    <span>Trigger / Test 15s Crash SOS Alert</span>
                  </button>
                </div>
              </div>

              {/* EXPRESS RIDERS & TAXI DISPATCH PICKUP ROUTES */}
              {deliveryRequests.length > 0 && (
                <div className="p-4 rounded-2xl bg-zinc-900 border border-white/15 space-y-2.5">
                  <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <Bike className="w-4 h-4" />
                    <span>Express Riders &amp; Taxi Dispatch Pins</span>
                  </h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {deliveryRequests.slice(0, 4).map((req) => (
                      <button
                        key={req.id}
                        type="button"
                        onClick={() => {
                          const cityMatch = GLOBAL_QUICK_CITIES.find((c) =>
                            c.label.toLowerCase().includes(req.city.toLowerCase())
                          );
                          const destCoord = cityMatch
                            ? { lat: cityMatch.lat, lng: cityMatch.lng }
                            : currentCoord;
                          if (cityMatch) {
                            setCurrentCoord({ lat: cityMatch.lat - 0.005, lng: cityMatch.lng - 0.005 });
                            setFocusCoord(destCoord);
                          }
                          setDestination({
                            label: `${req.storeName} → ${req.dropoffArea}`,
                            city: req.city,
                            alleyNote: `Pickup: ${req.pickupArea} · Dropoff: ${req.dropoffArea}`,
                            coord: destCoord,
                          });
                          setNavState("on_track");
                          speakVipMapVoice(
                            `Rider route loaded for ${req.city}. Pickup at ${req.pickupArea}. ${phrases.onTrack}`,
                            selectedLang,
                            { muted: voiceMuted }
                          );
                        }}
                        className="w-full p-2.5 rounded-xl bg-black hover:bg-white/5 border border-white/10 text-left space-y-0.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-white">
                          <span>{req.storeName}</span>
                          <span className="text-emerald-400">{req.city}</span>
                        </div>
                        <p className="text-[10px] text-zinc-400 truncate">
                          {req.pickupArea} → {req.dropoffArea}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* PINNED NEIGHBORHOOD & SHOP LANDMARKS */}
              <div className="p-4 rounded-2xl bg-zinc-900 border border-white/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#FFD700] flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4" />
                    <span>Pinned Shops &amp; Local Alleys ({landmarks.length})</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => void handleOpenAddPinHere()}
                    className="text-[11px] font-bold text-[#FFD700] hover:underline cursor-pointer"
                  >
                    + Add Pin
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {landmarks.map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => {
                        setDestination({
                          label: lm.name,
                          city: lm.city,
                          alleyNote: lm.alleyNote,
                          coord: { lat: lm.lat, lng: lm.lng },
                          photoUrl: lm.photoUrl,
                        });
                        setFocusCoord({ lat: lm.lat, lng: lm.lng });
                        setNavState("on_track");
                        speakVipMapVoice(
                          `Guided to ${lm.name} in ${lm.city}. ${lm.alleyNote}`,
                          selectedLang,
                          { muted: voiceMuted }
                        );
                      }}
                      className="w-full p-2 rounded-xl bg-black hover:bg-white/5 border border-white/10 flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <img
                        src={lm.photoUrl || LOCAL_ASSETS.vipSaffronLuxury}
                        alt={lm.name}
                        className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/15"
                      />
                      <div className="min-w-0 flex-1">
                        <strong className="text-xs font-bold text-white block truncate">
                          {lm.name}
                        </strong>
                        <span className="text-[10px] text-amber-300 block truncate">
                          {lm.city}
                        </span>
                        <span className="text-[10px] text-zinc-400 block truncate">
                          {lm.alleyNote}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
