import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Film,
  Gauge,
  Globe,
  Grid3x3,
  ImagePlus,
  Lock,
  MessageCircle,
  MessageCircleOff,
  Music,
  Play,
  RefreshCw,
  Sparkles,
  Timer,
  Type,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZapOff,
} from "lucide-react";
import { HubCategory, VideoPost } from "../data/tavisData";
import { UserProfile } from "../types/user";
import { LOCAL_ASSETS } from "../assets/localAssets";

export const BEAUTY_FILTER_PRESETS = [
  {
    id: "natural",
    label: "Natural",
    cssFilter: "none",
    glowOverlay: "",
    swatch: "from-zinc-600 to-zinc-800",
  },
  {
    id: "face_glow",
    label: "Face-Glow",
    cssFilter: "brightness(1.08) contrast(0.95) saturate(1.12) blur(0.2px)",
    glowOverlay: "bg-gradient-to-t from-rose-300/10 via-amber-100/10 to-white/10",
    swatch: "from-rose-400 to-amber-200",
  },
  {
    id: "studio_light",
    label: "Studio",
    cssFilter: "brightness(1.16) contrast(1.08) saturate(1.08)",
    glowOverlay: "bg-gradient-to-br from-white/25 via-transparent to-black/25",
    swatch: "from-slate-100 to-slate-400",
  },
  {
    id: "royal_gold",
    label: "Royal Gold",
    cssFilter: "brightness(1.08) contrast(1.06) saturate(1.22) sepia(0.16)",
    glowOverlay: "bg-gradient-to-tr from-[#FFD700]/15 via-transparent to-amber-300/10",
    swatch: "from-amber-300 to-yellow-600",
  },
  {
    id: "vivid_hdr",
    label: "Vivid HDR",
    cssFilter: "contrast(1.18) saturate(1.32) brightness(1.04)",
    glowOverlay: "bg-gradient-to-b from-[#00E5FF]/10 via-transparent to-transparent",
    swatch: "from-cyan-400 to-blue-600",
  },
  {
    id: "warm_sunset",
    label: "Sunset",
    cssFilter: "saturate(1.25) sepia(0.22) brightness(1.05)",
    glowOverlay: "bg-gradient-to-t from-orange-500/20 via-amber-400/10 to-transparent",
    swatch: "from-orange-400 to-rose-600",
  },
  {
    id: "cinema_noir",
    label: "Noir",
    cssFilter: "grayscale(0.92) contrast(1.28) brightness(1.04)",
    glowOverlay: "bg-gradient-to-b from-black/15 via-transparent to-black/30",
    swatch: "from-zinc-400 to-black",
  },
] as const;

export const VIRAL_TEMPLATES = [
  {
    id: "product_showcase",
    label: "Product Showcase",
    ctaType: "Buy Now" as const,
    category: "shopkeepers" as HubCategory,
    sampleTitle: "Factory-Direct VIP Drop · Ultra-HD Showcase",
    sampleDesc: "Shot in TAVIS Studio with Face-Glow lighting & 1-Tap Safe Escrow. #VIPDrop #GlobalTrade",
  },
  {
    id: "worker_skill",
    label: "Worker Skill Reel",
    ctaType: "Hire Now" as const,
    category: "workers" as HubCategory,
    sampleTitle: "Certified Skilled Craft & Instant Video Interview Ready",
    sampleDesc: "Available today for daily or project hire via Safe Escrow. #SkilledWorker #HireNow",
  },
  {
    id: "music_sync",
    label: "Music Sync",
    ctaType: "Resell Direct" as const,
    category: "resellers" as HubCategory,
    sampleTitle: "Trending Viral Beat · Zero-Investment Reseller Reel",
    sampleDesc: "Share worldwide in 180+ languages with 0% upfront stock cost. #Viral #Reseller",
  },
  {
    id: "luxury_promo",
    label: "Luxury Promo",
    ctaType: "Buy Now" as const,
    category: "factories" as HubCategory,
    sampleTitle: "Royal Gold Collection · Direct Factory Wholesale",
    sampleDesc: "High-standard export batch ready for global boutiques. #RoyalGold #FactoryDirect",
  },
] as const;

export const TRENDING_TRACKS = [
  { id: "original", label: "Original Sound", bpm: 0, baseFreq: 0 },
  { id: "royal_gold_beat", label: "Royal Gold Beat", bpm: 112, baseFreq: 220 },
  { id: "baghdad_oud", label: "Baghdad Oud Fusion", bpm: 96, baseFreq: 293.66 },
  { id: "karachi_groove", label: "Karachi Street Groove", bpm: 108, baseFreq: 246.94 },
  { id: "dubai_sunset", label: "Dubai Marina Sunset", bpm: 102, baseFreq: 261.63 },
  { id: "tokyo_drift", label: "Tokyo Cyber Drift", bpm: 124, baseFreq: 329.63 },
] as const;

const DURATION_OPTIONS = [
  { id: "10m", label: "10m", maxSeconds: 600 },
  { id: "60s", label: "60s", maxSeconds: 60 },
  { id: "15s", label: "15s", maxSeconds: 15 },
  { id: "PHOTO", label: "PHOTO", maxSeconds: 0 },
  { id: "TEXT", label: "TEXT", maxSeconds: 0 },
] as const;

const TEXT_BG_STYLES = [
  { id: "crimson", label: "Crimson Luxe", bg: "from-rose-950 via-black to-red-900" },
  { id: "gold", label: "Royal Gold", bg: "from-amber-900 via-zinc-950 to-yellow-800" },
  { id: "cyan", label: "Ocean Studio", bg: "from-cyan-950 via-slate-950 to-blue-900" },
  { id: "emerald", label: "Silk Road", bg: "from-emerald-950 via-black to-teal-900" },
] as const;

export function getBeautyFilterCss(filterId?: string): string {
  const found = BEAUTY_FILTER_PRESETS.find((f) => f.id === filterId);
  return found?.cssFilter || "none";
}

export function getBeautyGlowOverlay(filterId?: string): string {
  const found = BEAUTY_FILTER_PRESETS.find((f) => f.id === filterId);
  return found?.glowOverlay || "";
}

interface CreatorStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  targetLanguage: string;
  detectedContinent: string;
  detectedCity: string;
  onPublishVideo: (post: VideoPost) => void;
  onOpenLive?: () => void;
  followersCount?: number;
  isFounderSignedIn?: boolean;
}

export const CreatorStudioModal: React.FC<CreatorStudioModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  targetLanguage,
  detectedContinent,
  detectedCity,
  onPublishVideo,
  onOpenLive,
  followersCount = 420,
  isFounderSignedIn = false,
}) => {
  const [studioStage, setStudioStage] = useState<"camera" | "post">("camera");
  const [bottomMode, setBottomMode] = useState<"LIVE" | "CAMERA" | "CREATE">("CAMERA");
  const [captureMode, setCaptureMode] = useState<"10m" | "60s" | "15s" | "PHOTO" | "TEXT">("15s");

  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string>("");
  const [capturedPosterUrl, setCapturedPosterUrl] = useState<string>(
    LOCAL_ASSETS.globalSkylinePoster
  );
  const [isPhotoOnly, setIsPhotoOnly] = useState(false);

  const [selectedFilter, setSelectedFilter] = useState<string>("face_glow");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("product_showcase");
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [selectedTrack, setSelectedTrack] = useState<string>("original");
  const [soundDrawerOpen, setSoundDrawerOpen] = useState(false);
  const [speedStripOpen, setSpeedStripOpen] = useState(false);
  const [filterBarOpen, setFilterBarOpen] = useState(false);
  const [gridEnabled, setGridEnabled] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<0 | 3 | 10>(0);
  const [countdownLeft, setCountdownLeft] = useState<number>(0);
  const [liveLockNoticeOpen, setLiveLockNoticeOpen] = useState(false);

  const canGoLive = Boolean(isFounderSignedIn) || followersCount >= 1000;
  const followerProgressPct = Math.min(100, Math.round((followersCount / 1000) * 100));

  const [textPostContent, setTextPostContent] = useState(
    "New factory-direct arrival! Tap below to order via Safe Escrow."
  );
  const [textBgIndex, setTextBgIndex] = useState(0);

  const [previewMuted, setPreviewMuted] = useState<boolean>(false);
  const [title, setTitle] = useState<string>("Factory-Direct VIP Drop · Ultra-HD Showcase");
  const [caption, setCaption] = useState<string>(
    "Shot in TAVIS Studio with Face-Glow lighting & 1-Tap Safe Escrow. #VIPDrop #GlobalTrade"
  );
  const [priceUsd, setPriceUsd] = useState<number>(35);
  const [postVisibility, setPostVisibility] = useState<"public" | "private">("public");
  const [commentsDisabled, setCommentsDisabled] = useState<boolean>(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<"user" | "environment">("user");
  const [isVirtualCamera, setIsVirtualCamera] = useState(false);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveCameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const virtualCamRafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const beatTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const stopCameraStream = useCallback(() => {
    if (virtualCamRafRef.current) {
      window.cancelAnimationFrame(virtualCamRafRef.current);
      virtualCamRafRef.current = null;
    }
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    if (liveCameraVideoRef.current) {
      liveCameraVideoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setIsVirtualCamera(false);
    setIsRecordingClip(false);
    setRecordSeconds(0);
  }, []);

  const stopMusicSynth = useCallback(() => {
    if (beatTimerRef.current) {
      window.clearInterval(beatTimerRef.current);
      beatTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const startVirtualStudioCamera = useCallback(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 540;
    canvas.height = 960;
    const ctx = canvas.getContext("2d");
    let frame = 0;

    const renderFrame = () => {
      if (ctx) {
        frame += 0.025;
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, "#09090b");
        grad.addColorStop(0.5, "#16161c");
        grad.addColorStop(1, "#200a10");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const glowX = 270 + Math.sin(frame) * 60;
        const glowY = 420 + Math.cos(frame * 0.8) * 55;
        const rad = ctx.createRadialGradient(glowX, glowY, 20, glowX, glowY, 240);
        rad.addColorStop(0, "rgba(254, 44, 85, 0.25)");
        rad.addColorStop(0.5, "rgba(0, 242, 234, 0.14)");
        rad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(270, 440, 105 + Math.sin(frame * 1.4) * 5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
        ctx.font = "bold 22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("TAVIS LIVE STUDIO", 270, 435);
        ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
        ctx.font = "600 14px sans-serif";
        ctx.fillText("Beauty Glow · Speed · Sound Sync Ready", 270, 466);
      }
      virtualCamRafRef.current = window.requestAnimationFrame(renderFrame);
    };
    renderFrame();

    const stream = canvas.captureStream(30);
    cameraStreamRef.current = stream;
    setIsVirtualCamera(true);
    setCameraActive(true);
  }, []);

  const startLiveCamera = useCallback(
    async (facingOverride?: "user" | "environment") => {
      const targetFacing = facingOverride || cameraFacing;
      stopCameraStream();

      if (!navigator.mediaDevices?.getUserMedia) {
        startVirtualStudioCamera();
        return;
      }

      const attempts: MediaStreamConstraints[] = [
        {
          video: { facingMode: targetFacing, width: { ideal: 720 }, height: { ideal: 1280 } },
          audio: true,
        },
        { video: { facingMode: targetFacing }, audio: false },
        { video: true, audio: false },
      ];

      let stream: MediaStream | null = null;
      for (const constraints of attempts) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch {
          // try next constraint
        }
      }

      if (!stream) {
        startVirtualStudioCamera();
        return;
      }

      cameraStreamRef.current = stream;
      setIsVirtualCamera(false);
      setCameraActive(true);
    },
    [cameraFacing, startVirtualStudioCamera, stopCameraStream]
  );

  // Immediately activate live viewfinder when studio opens
  useEffect(() => {
    if (!isOpen) {
      if (countdownTimerRef.current) window.clearInterval(countdownTimerRef.current);
      setCountdownLeft(0);
      stopCameraStream();
      stopMusicSynth();
      setStudioStage("camera");
      setBottomMode("CAMERA");
      setPostVisibility("public");
      setCommentsDisabled(false);
      return;
    }

    if (studioStage === "camera" && captureMode !== "TEXT") {
      void startLiveCamera();
    }

    return () => {
      if (countdownTimerRef.current) window.clearInterval(countdownTimerRef.current);
      stopCameraStream();
      stopMusicSynth();
    };
  }, [isOpen, studioStage, captureMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bind camera stream cleanly to <video>
  useEffect(() => {
    if (!cameraActive || !liveCameraVideoRef.current || !cameraStreamRef.current) return;
    const vid = liveCameraVideoRef.current;
    vid.srcObject = cameraStreamRef.current;
    vid.muted = true;
    vid.play().catch(() => {});
  }, [cameraActive, isVirtualCamera, studioStage]);

  // Play recorded/gallery preview clip on Post step
  useEffect(() => {
    if (studioStage !== "post" || !selectedVideoUrl || isPhotoOnly || !previewVideoRef.current) return;
    const vid = previewVideoRef.current;
    vid.load();
    vid.playbackRate = playbackSpeed;
    vid.play().catch(() => {});
  }, [selectedVideoUrl, studioStage, isPhotoOnly, playbackSpeed]);

  // Recording elapsed timer & auto-stop at chosen duration (15s / 60s / 10m)
  useEffect(() => {
    if (!isRecordingClip) {
      setRecordSeconds(0);
      return;
    }
    const maxSecs =
      DURATION_OPTIONS.find((d) => d.id === captureMode)?.maxSeconds || 60;
    const id = window.setInterval(() => {
      setRecordSeconds((s) => {
        const next = s + 1;
        if (maxSecs > 0 && next >= maxSecs && recorderRef.current) {
          recorderRef.current.stop();
          setIsRecordingClip(false);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecordingClip, captureMode]);

  const playTrackPreview = (trackId: string) => {
    setSelectedTrack(trackId);
    stopMusicSynth();
    const track = TRENDING_TRACKS.find((t) => t.id === trackId);
    if (!track || track.bpm === 0 || typeof window === "undefined") return;
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;
      let step = 0;
      const notes = [1, 1.25, 1.5, 1.875];
      const intervalMs = Math.round((60 / track.bpm) * 500);
      beatTimerRef.current = window.setInterval(() => {
        if (ctx.state === "closed") return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = step % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(track.baseFreq * notes[step % notes.length], now);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
        step++;
      }, intervalMs);
    } catch {
      // ignore autoplay restriction
    }
  };

  if (!isOpen) return null;

  const activeFilterObj =
    BEAUTY_FILTER_PRESETS.find((f) => f.id === selectedFilter) || BEAUTY_FILTER_PRESETS[0];
  const activeTemplateObj =
    VIRAL_TEMPLATES.find((t) => t.id === selectedTemplate) || VIRAL_TEMPLATES[0];
  const activeTrackObj =
    TRENDING_TRACKS.find((t) => t.id === selectedTrack) || TRENDING_TRACKS[0];

  const captureCanvasPosterFromVideo = (vid: HTMLVideoElement | null): string | null => {
    if (!vid || vid.videoWidth === 0 || vid.videoHeight === 0) return null;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 540;
      canvas.height = 960;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      if (activeFilterObj.cssFilter !== "none") {
        ctx.filter = activeFilterObj.cssFilter;
      }
      ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      return dataUrl.startsWith("data:image") ? dataUrl : null;
    } catch {
      return null;
    }
  };

  const renderTextPostToDataUrl = (): string => {
    const canvas = document.createElement("canvas");
    canvas.width = 540;
    canvas.height = 960;
    const ctx = canvas.getContext("2d");
    if (!ctx) return LOCAL_ASSETS.globalSkylinePoster;
    const grad = ctx.createLinearGradient(0, 0, 540, 960);
    const palettes = [
      ["#4c0519", "#000000", "#7f1d1d"],
      ["#78350f", "#09090b", "#a16207"],
      ["#083344", "#020617", "#1e3a8a"],
      ["#064e3b", "#000000", "#115e59"],
    ];
    const [c1, c2, c3] = palettes[textBgIndex % palettes.length];
    grad.addColorStop(0, c1);
    grad.addColorStop(0.5, c2);
    grad.addColorStop(1, c3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 540, 960);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.textAlign = "center";
    const words = (textPostContent.trim() || "TAVIS VIP").split(/\s+/);
    const lines: string[] = [];
    let current = "";
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (candidate.length > 22) {
        lines.push(current);
        current = w;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    const startY = 480 - (lines.length * 46) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 270, startY + idx * 48);
    });
    return canvas.toDataURL("image/jpeg", 0.88);
  };

  const handleToggleFlash = () => {
    const next = !flashEnabled;
    setFlashEnabled(next);
    const videoTrack = cameraStreamRef.current?.getVideoTracks()?.[0];
    if (videoTrack && "applyConstraints" in videoTrack) {
      void videoTrack
        .applyConstraints({
          advanced: [{ torch: next } as unknown as MediaTrackConstraintSet],
        })
        .catch(() => {});
    }
  };

  const handleFlipCamera = () => {
    const next = cameraFacing === "user" ? "environment" : "user";
    setCameraFacing(next);
    void startLiveCamera(next);
  };

  const beginRecordingOrSnap = () => {
    if (captureMode === "TEXT") {
      const img = renderTextPostToDataUrl();
      setCapturedPosterUrl(img);
      setSelectedVideoUrl("");
      setIsPhotoOnly(true);
      setTitle(textPostContent.trim().slice(0, 65) || "TAVIS Studio Update");
      setCaption(`${textPostContent.trim()} #TAVIS #VIP`);
      stopCameraStream();
      setStudioStage("post");
      setBottomMode("CREATE");
      return;
    }

    if (captureMode === "PHOTO") {
      const snap = captureCanvasPosterFromVideo(liveCameraVideoRef.current);
      if (snap) setCapturedPosterUrl(snap);
      setSelectedVideoUrl("");
      setIsPhotoOnly(true);
      stopCameraStream();
      setStudioStage("post");
      setBottomMode("CREATE");
      return;
    }

    if (isRecordingClip && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecordingClip(false);
      return;
    }

    if (!cameraStreamRef.current) return;
    try {
      const snap = captureCanvasPosterFromVideo(liveCameraVideoRef.current);
      if (snap) setCapturedPosterUrl(snap);
      const mimeTypes = ["video/webm;codecs=vp9,opus", "video/webm", "video/mp4"];
      const supportedMime = mimeTypes.find(
        (m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)
      );
      const rec = supportedMime
        ? new MediaRecorder(cameraStreamRef.current, { mimeType: supportedMime })
        : new MediaRecorder(cameraStreamRef.current);
      recordedChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: rec.mimeType || "video/webm",
        });
        const url = URL.createObjectURL(blob);
        setSelectedVideoUrl(url);
        setIsPhotoOnly(false);
        stopCameraStream();
        setStudioStage("post");
        setBottomMode("CREATE");
      };
      recorderRef.current = rec;
      rec.start(250);
      setIsRecordingClip(true);
    } catch {
      // Fallback: move cleanly to post preview with studio sample
      setSelectedVideoUrl(
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4"
      );
      setIsPhotoOnly(false);
      stopCameraStream();
      setStudioStage("post");
      setBottomMode("CREATE");
    }
  };

  const handleShutterPress = () => {
    if (isRecordingClip) {
      beginRecordingOrSnap();
      return;
    }
    if (timerSeconds > 0 && countdownLeft === 0) {
      setCountdownLeft(timerSeconds);
      let remaining = timerSeconds;
      if (countdownTimerRef.current) window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        setCountdownLeft(remaining);
        if (remaining <= 0) {
          if (countdownTimerRef.current) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          beginRecordingOrSnap();
        }
      }, 1000);
      return;
    }
    beginRecordingOrSnap();
  };

  const handleGalleryPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCameraStream();
    const isImage = file.type.startsWith("image/");
    const url = URL.createObjectURL(file);
    if (isImage) {
      setCapturedPosterUrl(url);
      setSelectedVideoUrl("");
      setIsPhotoOnly(true);
    } else {
      setSelectedVideoUrl(url);
      setIsPhotoOnly(false);
    }
    const cleanName = file.name.replace(/\.[^/.]+$/, "");
    if (cleanName) setTitle(cleanName);
    setStudioStage("post");
    setBottomMode("CREATE");
    e.target.value = "";
  };

  const handleApplyTemplate = (tplId: string) => {
    setSelectedTemplate(tplId);
    const tpl = VIRAL_TEMPLATES.find((t) => t.id === tplId);
    if (tpl) {
      setTitle(tpl.sampleTitle);
      setCaption(tpl.sampleDesc);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    stopCameraStream();
    stopMusicSynth();
    const videoToUse = isPhotoOnly
      ? undefined
      : selectedVideoUrl ||
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4";
    const newPost: VideoPost = {
      id: `vid_upload_${Date.now()}`,
      creatorName: userProfile?.displayName || "You · TAVIS VIP Creator",
      creatorHandle: userProfile?.displayName
        ? `@${userProfile.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 16)}`
        : "@tavis_vip_creator",
      roleLabel: `${activeTemplateObj.label} · ${activeFilterObj.label}`,
      continent: userProfile?.continent || detectedContinent || "Asia",
      city: detectedCity || "Global Studio",
      originalLanguage: targetLanguage,
      topicTag: activeTemplateObj.label,
      title: title.trim() || activeTemplateObj.sampleTitle,
      description: `${caption.trim()} · ${activeTrackObj.label} (${playbackSpeed}x)`,
      imageUrl: capturedPosterUrl || LOCAL_ASSETS.globalSkylinePoster,
      videoUrl: videoToUse,
      likes: 1,
      bookmarks: 0,
      shares: 0,
      globalViews: "1",
      ctaType: activeTemplateObj.ctaType,
      priceUsd: Math.max(1, Number(priceUsd) || 35),
      category: activeTemplateObj.category,
      boostReachMultiplier: 2,
      filterPreset: selectedFilter,
      templatePreset: selectedTemplate,
      playbackSpeed,
      musicTrack: activeTrackObj.label,
      visibility: postVisibility,
      commentsDisabled,
    };
    onPublishVideo(newPost);
    onClose();
  };

  const maxRecSecs =
    DURATION_OPTIONS.find((d) => d.id === captureMode)?.maxSeconds || 15;

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-hidden select-none">
      <input
        ref={galleryInputRef}
        type="file"
        accept="video/*,image/*"
        onChange={handleGalleryPick}
        className="hidden"
      />

      {studioStage === "camera" ? (
        <div className="relative flex-1 w-full h-full bg-black overflow-hidden flex flex-col justify-between">
          {/* Edge-to-Edge Live Viewfinder OR Text Canvas */}
          {captureMode === "TEXT" ? (
            <div
              className={`absolute inset-0 bg-gradient-to-br ${
                TEXT_BG_STYLES[textBgIndex % TEXT_BG_STYLES.length].bg
              } flex flex-col items-center justify-center p-8`}
            >
              <textarea
                value={textPostContent}
                onChange={(e) => setTextPostContent(e.target.value)}
                rows={4}
                placeholder="Type your update or offer..."
                className="w-full max-w-md bg-transparent text-center font-display text-2xl sm:text-3xl font-extrabold text-white placeholder:text-white/50 focus:outline-none resize-none"
              />
              <button
                type="button"
                onClick={() => setTextBgIndex((i) => (i + 1) % TEXT_BG_STYLES.length)}
                className="mt-4 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold text-white cursor-pointer"
              >
                Theme: {TEXT_BG_STYLES[textBgIndex % TEXT_BG_STYLES.length].label}
              </button>
            </div>
          ) : (
            <video
              ref={liveCameraVideoRef}
              autoPlay
              muted
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
              style={{
                filter: activeFilterObj.cssFilter,
                transform: cameraFacing === "user" && !isVirtualCamera ? "scaleX(-1)" : undefined,
              }}
            />
          )}

          {/* Beauty Glow Soft Layer */}
          {captureMode !== "TEXT" && activeFilterObj.glowOverlay && (
            <div
              className={`absolute inset-0 pointer-events-none ${activeFilterObj.glowOverlay}`}
            />
          )}

          {/* Soft Fill-Light Screen Flash Overlay */}
          {flashEnabled && (
            <div className="absolute inset-0 pointer-events-none ring-[14px] ring-inset ring-white/40" />
          )}

          {/* 3x3 Rule-of-Thirds Grid Overlay */}
          {gridEnabled && (
            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 z-10">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/20" />
              ))}
            </div>
          )}

          {/* Top Scrim */}
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/25 to-transparent pointer-events-none z-10" />
          <div className="absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none z-10" />

          {/* Top Bar: Close X on Left + Floating 'Add sound' Pill Centered */}
          <div className="relative z-20 pt-3 px-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                stopMusicSynth();
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-start text-white drop-shadow cursor-pointer"
              aria-label="Close Camera Studio"
            >
              <X className="w-7 h-7 stroke-[2.2]" />
            </button>

            <button
              type="button"
              onClick={() => setSoundDrawerOpen((s) => !s)}
              className="px-4 py-2 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <Music className="w-3.5 h-3.5" />
              <span>
                {selectedTrack === "original" ? "Add sound" : activeTrackObj.label}
              </span>
            </button>

            <div className="w-[44px] flex justify-end">
              {isRecordingClip && (
                <span className="px-2 py-0.5 rounded bg-[#FE2C55] text-[11px] font-mono-num font-bold">
                  {recordSeconds}s
                </span>
              )}
            </div>
          </div>

          {/* Live Timer Countdown Display */}
          {countdownLeft > 0 && (
            <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none bg-black/25">
              <span className="font-display text-8xl font-black text-white drop-shadow-2xl animate-ping">
                {countdownLeft}
              </span>
            </div>
          )}

          {/* Right-Side Vertical Tool Strip */}
          <div className="absolute right-3 top-20 z-20 flex flex-col items-center gap-4 text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            <button
              type="button"
              onClick={handleFlipCamera}
              className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
              aria-label="Flip Camera"
            >
              <RefreshCw className="w-6 h-6" />
              <span className="text-[10px] font-semibold">Flip</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSpeedStripOpen((v) => !v);
                setFilterBarOpen(false);
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
              aria-label="Playback Speed"
            >
              <Gauge className={`w-6 h-6 ${playbackSpeed !== 1 ? "text-[#FE2C55]" : ""}`} />
              <span className="text-[10px] font-semibold">
                {playbackSpeed === 1 ? "Speed" : `${playbackSpeed}x`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterBarOpen((v) => !v);
                setSpeedStripOpen(false);
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
              aria-label="Beauty Filters"
            >
              <Sparkles className={`w-6 h-6 ${selectedFilter !== "natural" ? "text-[#FFD700]" : ""}`} />
              <span className="text-[10px] font-semibold">Filters</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setTimerSeconds((t) => (t === 0 ? 3 : t === 3 ? 10 : 0))
              }
              className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
              aria-label="Countdown Timer"
            >
              <Timer className={`w-6 h-6 ${timerSeconds > 0 ? "text-[#00F2EA]" : ""}`} />
              <span className="text-[10px] font-semibold">
                {timerSeconds > 0 ? `${timerSeconds}s` : "Timer"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setGridEnabled((g) => !g)}
              className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
              aria-label="Grid Layout Overlay"
            >
              <Grid3x3 className={`w-6 h-6 ${gridEnabled ? "text-[#00F2EA]" : ""}`} />
              <span className="text-[10px] font-semibold">Grid</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFlash}
              className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
              aria-label="Toggle Flash"
            >
              {flashEnabled ? (
                <Zap className="w-6 h-6 text-[#FFD700] fill-[#FFD700]" />
              ) : (
                <ZapOff className="w-6 h-6" />
              )}
              <span className="text-[10px] font-semibold">Flash</span>
            </button>
          </div>

          {/* Floating Speed Selector Bar */}
          {speedStripOpen && (
            <div className="relative z-20 mx-auto px-2 py-1 rounded-xl bg-black/75 backdrop-blur-md border border-white/15 flex items-center gap-1">
              {[0.5, 1, 1.5, 2].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setPlaybackSpeed(spd)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    playbackSpeed === spd ? "bg-white text-black" : "text-zinc-300"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          )}

          {/* Bottom Capture Controls Stack */}
          <div className="relative z-20 pb-3 pt-2 px-4 space-y-3">
            {/* Circular Live Beauty / Glow Filter Bubbles */}
            <div className="flex items-center justify-center gap-2.5 overflow-x-auto no-scrollbar py-1">
              {BEAUTY_FILTER_PRESETS.map((preset) => {
                const active = selectedFilter === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedFilter(preset.id)}
                    className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span
                      className={`w-10 h-10 rounded-full bg-gradient-to-br ${preset.swatch} flex items-center justify-center border-2 transition-transform ${
                        active ? "border-white scale-110 shadow-lg" : "border-white/30 opacity-80"
                      }`}
                    >
                      {active && <Check className="w-4 h-4 text-white drop-shadow" />}
                    </span>
                    {(filterBarOpen || active) && (
                      <span className="text-[10px] font-semibold text-white drop-shadow">
                        {preset.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Duration & Mode Selector Above Shutter: 10m | 60s | 15s | PHOTO | TEXT */}
            <div className="flex items-center justify-center gap-4 text-xs font-bold overflow-x-auto no-scrollbar">
              {DURATION_OPTIONS.map((opt) => {
                const active = captureMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCaptureMode(opt.id)}
                    className={`px-2.5 py-1 rounded-full whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? "bg-white text-black font-extrabold"
                        : "text-white/75 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Bottom Shutter Row: Gallery Upload (Bottom-Left) + Central Shutter + Quick Next */}
            <div className="flex items-center justify-between max-w-sm mx-auto px-2">
              {/* Square Gallery Upload Thumbnail */}
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex flex-col items-center gap-1 cursor-pointer min-w-[52px]"
                aria-label="Upload video or photo from gallery"
              >
                <div className="w-10 h-10 rounded-lg border-2 border-white/80 overflow-hidden bg-zinc-900 flex items-center justify-center">
                  <ImagePlus className="w-5 h-5 text-white" />
                </div>
                <span className="text-[10px] font-semibold text-white">Upload</span>
              </button>

              {/* Central TikTok White / Crimson Shutter Button */}
              <button
                type="button"
                onClick={handleShutterPress}
                className="relative w-20 h-20 rounded-full border-4 border-white flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-2xl"
                aria-label={
                  captureMode === "PHOTO"
                    ? "Take Photo"
                    : captureMode === "TEXT"
                    ? "Create Text Post"
                    : isRecordingClip
                    ? "Stop Recording"
                    : "Start Recording"
                }
              >
                {isRecordingClip ? (
                  <>
                    <span className="w-8 h-8 rounded-md bg-[#FE2C55]" />
                    <span className="absolute -bottom-5 text-[10px] font-mono-num text-[#FE2C55] font-bold">
                      {recordSeconds}/{maxRecSecs}s
                    </span>
                  </>
                ) : captureMode === "PHOTO" ? (
                  <span className="w-16 h-16 rounded-full bg-white" />
                ) : captureMode === "TEXT" ? (
                  <span className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center">
                    <Type className="w-6 h-6" />
                  </span>
                ) : (
                  <span className="w-16 h-16 rounded-full bg-[#FE2C55]" />
                )}
              </button>

              {/* Right Quick Switch to Publish / Templates */}
              <button
                type="button"
                onClick={() => {
                  const snap = captureCanvasPosterFromVideo(liveCameraVideoRef.current);
                  if (snap) setCapturedPosterUrl(snap);
                  stopCameraStream();
                  setStudioStage("post");
                  setBottomMode("CREATE");
                }}
                className="flex flex-col items-center gap-1 cursor-pointer min-w-[52px]"
              >
                <div className="w-10 h-10 rounded-lg bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                  <Film className="w-5 h-5 text-white" />
                </div>
                <span className="text-[10px] font-semibold text-white">Templates</span>
              </button>
            </div>

            {/* Bottom Mode Switcher: LIVE | CAMERA | CREATE */}
            <div className="flex items-center justify-center gap-6 pt-1 text-xs font-extrabold tracking-wide">
              {(["LIVE", "CAMERA", "CREATE"] as const).map((mode) => {
                const active = bottomMode === mode;
                const isLiveLocked = mode === "LIVE" && !canGoLive;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (mode === "LIVE") {
                        if (!canGoLive) {
                          setLiveLockNoticeOpen(true);
                          return;
                        }
                        setBottomMode(mode);
                        stopCameraStream();
                        stopMusicSynth();
                        onClose();
                        onOpenLive?.();
                      } else if (mode === "CREATE") {
                        setBottomMode(mode);
                        const snap = captureCanvasPosterFromVideo(liveCameraVideoRef.current);
                        if (snap) setCapturedPosterUrl(snap);
                        stopCameraStream();
                        setStudioStage("post");
                      } else {
                        setBottomMode(mode);
                        setStudioStage("camera");
                      }
                    }}
                    className={`py-1 cursor-pointer transition-colors inline-flex flex-col items-center ${
                      active ? "text-white" : "text-white/55 hover:text-white/85"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {isLiveLocked && <Lock className="w-3 h-3 text-amber-300" />}
                      <span>{mode}</span>
                    </span>
                    {active && <span className="block w-1.5 h-1.5 rounded-full bg-white mx-auto mt-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1,000-Follower LIVE Unlock Notice */}
          {liveLockNoticeOpen && (
            <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
              <div className="w-full max-w-sm rounded-3xl bg-zinc-950 border border-[#800020] shadow-2xl p-6 space-y-4 text-center">
                <div
                  className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border border-amber-400/50 shadow-lg"
                  style={{
                    background: "linear-gradient(135deg, #4A0012 0%, #800020 55%, #B91C1C 100%)",
                  }}
                >
                  <Lock className="w-7 h-7 text-amber-300" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-extrabold text-white">
                    Go LIVE Unlock Requirement
                  </h3>
                  <p className="text-xs text-zinc-300">
                    Reach <strong className="text-amber-300">1,000 followers</strong> to unlock
                    LIVE streaming on TAVIS VIP Stage. Founder &amp; Admin accounts unlock
                    automatically.
                  </p>
                </div>
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center justify-between text-[11px] font-bold text-zinc-300">
                    <span>Reach 1,000 followers to unlock LIVE</span>
                    <span className="font-mono-num text-amber-300">
                      {followersCount.toLocaleString()} / 1,000
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden border border-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${followerProgressPct}%`,
                        background:
                          "linear-gradient(90deg, #800020 0%, #B91C1C 60%, #FFD700 100%)",
                      }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setLiveLockNoticeOpen(false)}
                    className="flex-1 min-h-[42px] rounded-xl bg-white text-black text-xs font-extrabold cursor-pointer"
                  >
                    Keep Creating Reels
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLiveLockNoticeOpen(false);
                      stopCameraStream();
                      stopMusicSynth();
                      onClose();
                      onOpenLive?.();
                    }}
                    className="min-h-[42px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    Watch LIVE
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Add Sound Drawer */}
          {soundDrawerOpen && (
            <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-end justify-center">
              <div className="w-full max-w-lg bg-zinc-950 border-t border-white/15 rounded-t-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-extrabold flex items-center gap-2">
                    <Music className="w-4 h-4 text-[#FE2C55]" />
                    <span>Sounds &amp; Trending Beats</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSoundDrawerOpen(false)}
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {TRENDING_TRACKS.map((t) => {
                    const active = selectedTrack === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          playTrackPreview(t.id);
                          setSoundDrawerOpen(false);
                        }}
                        className={`w-full px-3.5 py-3 rounded-xl flex items-center justify-between text-left cursor-pointer ${
                          active
                            ? "bg-[#FE2C55]/20 border border-[#FE2C55]"
                            : "bg-zinc-900 border border-white/10"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-white">{t.label}</p>
                          <p className="text-[11px] text-zinc-400">
                            {t.bpm > 0 ? `${t.bpm} BPM · Studio Beat` : "Natural microphone audio"}
                          </p>
                        </div>
                        {active && <Check className="w-4 h-4 text-[#FE2C55]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* POST & PUBLISH SCREEN (Preserves Viral Templates, Worker Skill Reels, Hire Now, Buy Now, Price) */
        <div className="flex-1 flex flex-col bg-zinc-950 overflow-y-auto">
          <div className="px-4 py-3 bg-black border-b border-white/10 flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                setStudioStage("camera");
                setBottomMode("CAMERA");
              }}
              className="min-h-[40px] px-2 flex items-center gap-1.5 text-sm font-bold text-white cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Camera</span>
            </button>
            <h2 className="font-display text-sm font-extrabold">Post</h2>
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                stopMusicSynth();
                onClose();
              }}
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={handlePublish}
            className="max-w-2xl w-full mx-auto p-4 sm:p-6 space-y-5 flex-1"
          >
            {/* Preview Card + Caption */}
            <div className="flex gap-4 items-start">
              <div className="relative w-28 aspect-[9/16] rounded-xl overflow-hidden bg-black border border-white/15 shrink-0">
                {!isPhotoOnly && selectedVideoUrl ? (
                  <video
                    ref={previewVideoRef}
                    src={selectedVideoUrl}
                    autoPlay
                    loop
                    muted={previewMuted}
                    playsInline
                    className="w-full h-full object-cover"
                    style={{ filter: activeFilterObj.cssFilter }}
                  />
                ) : (
                  <img
                    src={capturedPosterUrl}
                    alt="Post cover preview"
                    className="w-full h-full object-cover"
                    style={{ filter: activeFilterObj.cssFilter }}
                  />
                )}
                {!isPhotoOnly && selectedVideoUrl && (
                  <button
                    type="button"
                    onClick={() => setPreviewMuted((m) => !m)}
                    className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 flex items-center justify-center cursor-pointer"
                    aria-label="Mute or unmute preview"
                  >
                    {previewMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              <div className="flex-1 space-y-2.5">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Headline / Product or Skill Title..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-sm text-white focus:border-white/40 focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Describe your video, #hashtags, or marketplace details..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-xs text-white focus:border-white/40 focus:outline-none"
                />
              </div>
            </div>

            {/* Marketplace Tagging & Viral Templates (Preserved!) */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold text-zinc-300 flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-[#FE2C55]" />
                <span>Marketplace Tag &amp; Action Button</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {VIRAL_TEMPLATES.map((tpl) => {
                  const active = selectedTemplate === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl.id)}
                      className={`px-3 py-2.5 rounded-xl text-left text-xs font-bold border cursor-pointer transition-colors ${
                        active
                          ? "bg-[#FE2C55]/15 border-[#FE2C55] text-white"
                          : "bg-black border-white/15 text-zinc-300"
                      }`}
                    >
                      <span className="block">{tpl.label}</span>
                      <span className="text-[10px] text-[#FFD700]">Button: {tpl.ctaType}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                  Price / Daily Rate (USD)
                </label>
                <input
                  type="number"
                  min={1}
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-xs font-mono-num text-[#FFD700]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                  Sound Track
                </label>
                <select
                  value={selectedTrack}
                  onChange={(e) => playTrackPreview(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-black border border-white/15 text-xs text-white"
                >
                  {TRENDING_TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Privacy (Public vs Private 🔒) & Comments On/Off Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-2xl bg-black border border-white/15 space-y-2">
                <span className="text-[11px] font-bold text-zinc-400 block">Who can view this video</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPostVisibility("public")}
                    className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
                      postVisibility === "public"
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                        : "bg-zinc-900 border-white/10 text-zinc-400"
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Public</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostVisibility("private")}
                    className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
                      postVisibility === "private"
                        ? "bg-amber-500/20 border-amber-400 text-amber-200"
                        : "bg-zinc-900 border-white/10 text-zinc-400"
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Private</span>
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-black border border-white/15 space-y-2">
                <span className="text-[11px] font-bold text-zinc-400 block">Video comments</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCommentsDisabled(false)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
                      !commentsDisabled
                        ? "bg-sky-500/20 border-sky-400 text-sky-200"
                        : "bg-zinc-900 border-white/10 text-zinc-400"
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Comments On</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommentsDisabled(true)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
                      commentsDisabled
                        ? "bg-rose-500/20 border-rose-400 text-rose-200"
                        : "bg-zinc-900 border-white/10 text-zinc-400"
                    }`}
                  >
                    <MessageCircleOff className="w-3.5 h-3.5" />
                    <span>Comments Off</span>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FF0000] hover:bg-red-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xl"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>{postVisibility === "private" ? "Save as Private (Only Me 🔒)" : "Post to Feed"}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
