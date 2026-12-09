import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Bookmark,
  Check,
  Forward,
  Heart,
  MessageCircle,
  MessageCircleOff,
  Music,
  Pause,
  Play,
  Plus,
  Search,
  Tv,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  FactoryListing,
  HubCategory,
  VideoPost,
  WorkerProfile,
} from "../data/tavisData";
import { AdCampaign, UserProfile, VipStorefront } from "../types/user";
import type { LibraryBook } from "../data/tavisLibrary";
import type { TavisModuleSpec } from "../data/tavisModules";
import { EscrowTargetItem } from "./EscrowCheckoutModal";
import { CommunityFocusSection, CommunitySuperHub } from "./CommunitySuperHub";
import { getBeautyFilterCss, getBeautyGlowOverlay } from "./CreatorStudioModal";
import {
  DetectedGeoLocale,
  MarketBudgetTier,
  detectUserGeoLocale,
  rankVideoPostsForUser,
} from "../utils/geoMatching";
import {
  generateInfiniteVideoBatch,
  searchCatalogVideos,
} from "../data/infiniteVideos";
import { getUiStrings } from "../data/i18n";
import { VideoShareSheet } from "./VideoShareSheet";
import { TikTokSearchModal } from "./TikTokSearchModal";
import { VideoCommentsModal } from "./VideoCommentsModal";
import { buildAllKnownCreators, CreatorPublicProfile } from "../data/creatorDirectory";
import { formatMoney } from "../data/currencies";
import {
  pauseAndSilenceVideo,
  playVideoSmoothly,
  unlockVipAudioContext,
} from "../utils/vipAudioNormalizer";

const DEFAULT_VIDEO_POSTER = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 1280"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#09090b"/><stop offset="50%" stop-color="#141418"/><stop offset="100%" stop-color="#180a10"/></linearGradient></defs><rect width="720" height="1280" fill="url(#bg)"/></svg>`
)}`;

const FAST_HD_MP4_FALLBACKS = [
  "https://videos.pexels.com/video-files/4625518/4625518-hd_1080_1920_30fps.mp4",
  "https://videos.pexels.com/video-files/3195394/3195394-hd_1920_1080_25fps.mp4",
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  "https://media.w3.org/2010/05/video/movie_300.mp4",
  "https://videos.pexels.com/video-files/4434150/4434150-hd_1080_1920_30fps.mp4",
];

export type FeedScopeTab = "hub" | "following" | "for_you" | "community";

interface WatchAndExploreProps {
  posts: VideoPost[];
  adCampaigns: AdCampaign[];
  workers: WorkerProfile[];
  factories: FactoryListing[];
  vipStores: VipStorefront[];
  libraryBooks: LibraryBook[];
  offlineBookCount: number;
  customModules: TavisModuleSpec[];
  targetLanguage: string;
  onChangeLanguage: (lang: string) => void;
  currencyCode: string;
  escrowBalanceUsd: number;
  commissionPct: number;
  lowDataMode: boolean;
  searchQuery: string;
  feedScope?: FeedScopeTab;
  communityFocus?: CommunityFocusSection;
  onChangeFeedScope?: (scope: FeedScopeTab) => void;
  userProfile: UserProfile | null;
  onLikePost: (postId: string) => void;
  onAddPost: (newPost: VideoPost) => void;
  onOpenEscrow: (item: EscrowTargetItem) => void;
  onOpenAuraNegotiator: (opts: {
    title: string;
    sellerName: string;
    priceUsd: number;
  }) => void;
  onOpenAdsManager: (mode?: "organic" | "boost" | "paid_ad", targetTitle?: string) => void;
  onOpenStoreLauncher: () => void;
  onBoostStore: (store: VipStorefront) => void;
  onOpenInboxCalls?: () => void;
  onStartCall?: (isVideo: boolean, peerName: string) => void;
  onOpenLive?: () => void;
  onOpenTradeHub?: () => void;
  onOpenWallet?: () => void;
  onOpenCoins?: () => void;
  onOpenLibrary?: () => void;
  onOpenFounderPortal?: () => void;
  onOpenVipMembership?: () => void;
  onSearchQueryChange?: (q: string) => void;
  geoLocale?: DetectedGeoLocale;
  marketTier?: MarketBudgetTier;
  followedHandles?: Record<string, boolean>;
  onToggleFollow?: (handle: string) => void;
  onOpenCreatorProfile?: (handleOrName: string, sourcePost?: VideoPost) => void;
  savedVideoIds?: Record<string, boolean>;
  onToggleSaveVideo?: (postId: string) => void;
  likedVideoIds?: Record<string, boolean>;
  onToggleLikeVideo?: (postId: string) => void;
  onSendVideoToFriend?: (friend: CreatorPublicProfile, post: VideoPost) => void;
  ownUid?: string;
  ownDisplayName?: string;
  ownHandle?: string;
  isFounderSignedIn?: boolean;
}

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

// Gentle tactile haptic feedback & audio pop on touch
function triggerTactileFeedback() {
  if (typeof window === "undefined") return;
  try {
    if (navigator.vibrate) {
      navigator.vibrate(18);
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(580, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.04);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    }
  } catch {
    // Ignore audio/vibrate permission restriction
  }
}

interface VerticalVideoSlideProps {
  post: VideoPost;
  activeScope: FeedScopeTab;
  currencyCode: string;
  isActive: boolean;
  shouldMountMedia: boolean;
  lowDataMode: boolean;
  isMuted: boolean;
  isFollowed: boolean;
  isLiked: boolean;
  isBookmarked: boolean;
  isCommentsOpen?: boolean;
  shareCount: number;
  commentCount: number;
  onToggleMute: () => void;
  onToggleFollow: (handle: string) => void;
  onOpenCreator?: (handleOrName: string, sourcePost?: VideoPost) => void;
  onLike: (id: string) => void;
  onOpenComments: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onOpenShareMenu: (post: VideoPost) => void;
  onOpenEscrow: (item: EscrowTargetItem) => void;
  onDiscTap: (post: VideoPost) => void;
  slideRef: (el: HTMLDivElement | null) => void;
}

const VerticalVideoSlide: React.FC<VerticalVideoSlideProps> = ({
  post,
  activeScope,
  currencyCode,
  isActive,
  shouldMountMedia,
  lowDataMode,
  isMuted,
  isFollowed,
  isLiked,
  isBookmarked,
  isCommentsOpen = false,
  shareCount,
  commentCount,
  onToggleMute,
  onToggleFollow,
  onOpenCreator,
  onLike,
  onOpenComments,
  onToggleBookmark,
  onOpenShareMenu,
  onOpenEscrow,
  onDiscTap,
  slideRef,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressActiveRef = useRef(false);
  const userPausedRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

  const preferYoutube =
    Boolean(post.preferYoutube && post.youtubeId && !post.videoUrl) ||
    (!post.videoUrl && Boolean(post.youtubeId));

  const [isPlaying, setIsPlaying] = useState(true);
  const [tapFeedbackIcon, setTapFeedbackIcon] = useState<"play" | "pause" | null>(null);
  const [isPortraitVideo, setIsPortraitVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(Boolean(post.videoUrl?.startsWith("blob:")));
  const [posterUrl, setPosterUrl] = useState(post.imageUrl || DEFAULT_VIDEO_POSTER);
  const [activeVideoSrc, setActiveVideoSrc] = useState(
    post.videoUrl || FAST_HD_MP4_FALLBACKS[0]
  );
  const [fallbackAttempt, setFallbackAttempt] = useState(0);
  const [useYoutubeFallback, setUseYoutubeFallback] = useState(preferYoutube);
  const [progress, setProgress] = useState(0);
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const tapFeedbackTimerRef = useRef<number | null>(null);

  const initialMuteRef = useRef<boolean>(isMuted);
  if (!isActive) {
    initialMuteRef.current = isMuted;
  }
  const hasRealYoutubeTimeRef = useRef<boolean>(false);

  useEffect(() => {
    setPosterUrl(post.imageUrl || DEFAULT_VIDEO_POSTER);
    setActiveVideoSrc(post.videoUrl || FAST_HD_MP4_FALLBACKS[0]);
    setFallbackAttempt(0);
    setUseYoutubeFallback(preferYoutube);
    setIsPortraitVideo(false);
    userPausedRef.current = false;
    setIsPlaying(true);
    setTapFeedbackIcon(null);
    setVideoReady(Boolean(post.videoUrl?.startsWith("blob:")));
    hasRealYoutubeTimeRef.current = false;
  }, [post.imageUrl, post.videoUrl, post.id, preferYoutube]);

  const sendYoutubeCommand = useCallback((func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: "command", func, args }), "*");
    } catch {
      // Ignore cross-origin postMessage restrictions
    }
  }, []);

  useEffect(() => {
    if (!isActive || !useYoutubeFallback) return;
    const onMessage = (ev: MessageEvent) => {
      if (typeof ev.origin !== "string" || !ev.origin.includes("youtube")) return;
      try {
        const data = typeof ev.data === "string" ? JSON.parse(ev.data) : ev.data;
        if (data?.id && data.id !== post.id) return;
        const info = data?.info;
        if (
          info &&
          typeof info.currentTime === "number" &&
          typeof info.duration === "number" &&
          info.duration > 0
        ) {
          hasRealYoutubeTimeRef.current = true;
          setProgress(Math.min(100, (info.currentTime / info.duration) * 100));
        }
      } catch {
        // Ignore non-JSON iframe events
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isActive, useYoutubeFallback, post.id]);

  // Anti-Hang Memory Management: unmount & release memory when far away from active slide
  useEffect(() => {
    if (shouldMountMedia) return;
    const vid = videoRef.current;
    if (vid) {
      vid.pause();
      vid.removeAttribute("src");
      vid.load();
    }
    setVideoReady(false);
  }, [shouldMountMedia]);

  useEffect(() => {
    if (!shouldMountMedia) return;
    const vid = videoRef.current;
    if (isActive) {
      userPausedRef.current = false;
      setIsPlaying(true);
      setTapFeedbackIcon(null);
      if (vid && !useYoutubeFallback) {
        vid.defaultMuted = isMuted;
        vid.playbackRate = post.playbackSpeed || 1;
        void playVideoSmoothly(vid, isMuted, 0.88);
      }
      if (useYoutubeFallback) {
        sendYoutubeCommand("playVideo");
        sendYoutubeCommand(isMuted ? "mute" : "unMute");
        if (!isMuted) sendYoutubeCommand("setVolume", [88]);
      }
    } else {
      userPausedRef.current = false;
      pauseAndSilenceVideo(vid);
      if (useYoutubeFallback) {
        sendYoutubeCommand("pauseVideo");
        sendYoutubeCommand("mute");
      }
    }
    return () => {
      pauseAndSilenceVideo(vid);
    };
  }, [isActive, shouldMountMedia, isMuted, useYoutubeFallback, activeVideoSrc, post.playbackSpeed, sendYoutubeCommand]);

  useEffect(() => {
    if (!isActive || !shouldMountMedia) return;
    if (useYoutubeFallback) {
      sendYoutubeCommand(isPlaying ? "playVideo" : "pauseVideo");
      sendYoutubeCommand(isMuted ? "mute" : "unMute");
      if (!isMuted) sendYoutubeCommand("setVolume", [88]);
      return;
    }
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = post.playbackSpeed || 1;
    if (isPlaying) {
      void playVideoSmoothly(vid, isMuted, 0.88);
    } else {
      vid.pause();
    }
  }, [isPlaying, isMuted, isActive, shouldMountMedia, useYoutubeFallback, post.playbackSpeed, sendYoutubeCommand]);

  useEffect(() => {
    if (!isActive || isMuted) return;
    const unlockOnGesture = () => {
      void unlockVipAudioContext();
      if (useYoutubeFallback) {
        sendYoutubeCommand("unMute");
        sendYoutubeCommand("setVolume", [88]);
      } else if (videoRef.current && isPlaying) {
        void playVideoSmoothly(videoRef.current, false, 0.88);
      }
    };
    window.addEventListener("pointerdown", unlockOnGesture, { once: true, passive: true });
    window.addEventListener("touchstart", unlockOnGesture, { once: true, passive: true });
    window.addEventListener("keydown", unlockOnGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("touchstart", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
    };
  }, [isActive, isMuted, isPlaying, useYoutubeFallback, sendYoutubeCommand]);

  useEffect(() => {
    if (!isActive || !useYoutubeFallback || !isPlaying) return;
    const id = window.setInterval(() => {
      if (!hasRealYoutubeTimeRef.current) {
        setProgress((prev) => (prev + 1.2) % 100);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isActive, useYoutubeFallback, isPlaying]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
      if (tapFeedbackTimerRef.current) window.clearTimeout(tapFeedbackTimerRef.current);
    };
  }, []);

  const togglePlayPause = () => {
    triggerTactileFeedback();
    const nextPlaying = !isPlaying;
    userPausedRef.current = !nextPlaying;
    setIsPlaying(nextPlaying);

    if (useYoutubeFallback) {
      sendYoutubeCommand(nextPlaying ? "playVideo" : "pauseVideo");
      if (nextPlaying) {
        sendYoutubeCommand(isMuted ? "mute" : "unMute");
        if (!isMuted) sendYoutubeCommand("setVolume", [88]);
      }
    } else if (videoRef.current) {
      if (nextPlaying) {
        void playVideoSmoothly(videoRef.current, isMuted, 0.88);
      } else {
        videoRef.current.pause();
      }
    }

    if (tapFeedbackTimerRef.current) window.clearTimeout(tapFeedbackTimerRef.current);
    if (nextPlaying) {
      setTapFeedbackIcon("play");
      tapFeedbackTimerRef.current = window.setTimeout(() => setTapFeedbackIcon(null), 450);
    } else {
      setTapFeedbackIcon(null);
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    longPressActiveRef.current = false;
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressActiveRef.current = true;
      userPausedRef.current = true;
      setIsPlaying(false);
      videoRef.current?.pause();
      if (useYoutubeFallback) sendYoutubeCommand("pauseVideo");
    }, 340);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownPosRef.current) return;
    const dx = Math.abs(e.clientX - pointerDownPosRef.current.x);
    const dy = Math.abs(e.clientY - pointerDownPosRef.current.y);
    if (dx > 12 || dy > 12) {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
      pointerDownPosRef.current = null;
    }
  };

  const handleStagePointerUp = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (longPressActiveRef.current) {
      longPressActiveRef.current = false;
      userPausedRef.current = false;
      setIsPlaying(true);
      videoRef.current?.play().catch(() => {});
      if (useYoutubeFallback) sendYoutubeCommand("playVideo");
    } else if (pointerDownPosRef.current) {
      togglePlayPause();
    }
    pointerDownPosRef.current = null;
  };

  const handleStagePointerCancel = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (longPressActiveRef.current) {
      longPressActiveRef.current = false;
      userPausedRef.current = false;
      setIsPlaying(true);
    }
    pointerDownPosRef.current = null;
  };

  const handleDoubleTap = () => {
    triggerTactileFeedback();
    if (!isLiked) onLike(post.id);
    userPausedRef.current = false;
    setIsPlaying(true);
    if (!useYoutubeFallback && videoRef.current?.paused) {
      videoRef.current.play().catch(() => {});
    }
    setHeartBurst(true);
    window.setTimeout(() => setHeartBurst(false), 700);
  };

  const displayedLikes = post.likes + (isLiked ? 1 : 0);
  const displayedBookmarks =
    (post.bookmarks ?? Math.round(post.likes * 0.22)) + (isBookmarked ? 1 : 0);

  const beautyFilterCss = getBeautyFilterCss(post.filterPreset);
  const beautyGlowClass = getBeautyGlowOverlay(post.filterPreset);
  const soundLabel = post.musicTrack
    ? `${post.musicTrack} · ${post.creatorHandle}`
    : `Original Sound - ${post.creatorName || post.creatorHandle}`;

  return (
    <div
      ref={slideRef}
      data-post-id={post.id}
      onDoubleClick={handleDoubleTap}
      className="relative w-full h-[100dvh] min-h-[100dvh] snap-start snap-always shrink-0 bg-black overflow-hidden select-none flex items-center justify-center"
      style={{
        transform: "translate3d(0, 0, 0)",
        willChange: isActive ? "transform" : "auto",
        scrollSnapAlign: "start",
        scrollSnapStop: "always",
        touchAction: "pan-y",
      }}
    >
      {/* Edge-to-Edge Full-Screen Container with GPU Acceleration */}
      <div className="relative w-full sm:max-w-[460px] h-full bg-black overflow-hidden">
        <div
          className="absolute inset-0 w-full h-full overflow-hidden bg-black flex items-center justify-center"
          style={{ zIndex: 1 }}
        >
          {/* Natural Cinema Blurred Backdrop (for square/landscape clips) & Poster Fallback */}
          <img
            src={posterUrl}
            alt={post.title}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => {
              if (posterUrl !== DEFAULT_VIDEO_POSTER) {
                setPosterUrl(DEFAULT_VIDEO_POSTER);
              }
            }}
            className={`absolute inset-0 w-full h-full object-cover ${
              videoReady || useYoutubeFallback ? "blur-2xl scale-110 opacity-45" : ""
            }`}
            style={{ zIndex: 0, filter: beautyFilterCss }}
          />

          {/* Direct Fast-Start HD MP4 Video Player (Zero Iframe Stalls, Instant Auto-Play) */}
          {shouldMountMedia && !useYoutubeFallback && (
            <video
              ref={videoRef}
              src={activeVideoSrc}
              poster={posterUrl}
              autoPlay={isActive}
              loop
              muted={isActive ? isMuted : true}
              playsInline
              preload="auto"
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                if (v.videoWidth > 0 && v.videoHeight > 0) {
                  setIsPortraitVideo(v.videoHeight > v.videoWidth * 1.05);
                }
              }}
              onLoadedData={() => {
                setVideoReady(true);
                if (videoRef.current) {
                  videoRef.current.playbackRate = post.playbackSpeed || 1;
                }
              }}
              onPlay={() => {
                setIsPlaying(true);
                setVideoReady(true);
                setTapFeedbackIcon((cur) => (cur === "pause" ? null : cur));
              }}
              onPause={() => {
                if (isActive && userPausedRef.current) {
                  setIsPlaying(false);
                }
              }}
              onPlaying={() => {
                setIsPlaying(true);
                setVideoReady(true);
                if (isActive && videoRef.current) {
                  videoRef.current.muted = isMuted;
                  videoRef.current.volume = 1;
                }
              }}
              onCanPlay={() => {
                setVideoReady(true);
                if (isActive && !userPausedRef.current && videoRef.current) {
                  videoRef.current.muted = isMuted;
                  videoRef.current.volume = 1;
                  videoRef.current.playbackRate = post.playbackSpeed || 1;
                  videoRef.current.play().catch(() => {
                    if (videoRef.current) {
                      videoRef.current.muted = true;
                      videoRef.current.play().catch(() => {});
                    }
                  });
                }
              }}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration && Number.isFinite(v.duration)) {
                  setProgress((v.currentTime / v.duration) * 100);
                }
              }}
              onError={() => {
                if (fallbackAttempt < FAST_HD_MP4_FALLBACKS.length) {
                  const nextUrl =
                    FAST_HD_MP4_FALLBACKS[fallbackAttempt % FAST_HD_MP4_FALLBACKS.length];
                  setFallbackAttempt((c) => c + 1);
                  if (nextUrl && nextUrl !== activeVideoSrc) {
                    setActiveVideoSrc(nextUrl);
                    return;
                  }
                }
                if (post.youtubeId && !post.videoUrl) {
                  setUseYoutubeFallback(true);
                }
              }}
              className="relative w-full h-full pointer-events-none opacity-100 object-cover"
              style={{
                zIndex: 1,
                transform: "translateZ(0)",
                willChange: "transform",
                filter:
                  beautyFilterCss === "none"
                    ? "contrast(1.08) saturate(1.15) brightness(1.03)"
                    : beautyFilterCss,
              }}
            />
          )}

          {/* Edge-to-Edge Cropped YouTube Shorts Player (Hides external logos & chrome & top title bar) */}
          {shouldMountMedia && useYoutubeFallback && post.youtubeId && isActive && (
            <div
              className="absolute inset-0 overflow-hidden bg-black pointer-events-none"
              style={{ zIndex: 1 }}
            >
              <iframe
                ref={iframeRef}
                key={`yt_${post.id}_${post.youtubeId}`}
                title={post.title}
                src={`https://www.youtube.com/embed/${post.youtubeId}?autoplay=1&mute=${
                  initialMuteRef.current ? 1 : 0
                }&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&loop=1&playlist=${
                  post.youtubeId
                }&enablejsapi=1&showinfo=0`}
                allow="autoplay; encrypted-media; picture-in-picture"
                className="w-full h-full border-0 pointer-events-none"
                style={{
                  transform: "scale(1.14) translateY(-26px)",
                  transformOrigin: "center center",
                  filter: beautyFilterCss,
                }}
              />
            </div>
          )}

          {beautyGlowClass && (
            <div
              className={`absolute inset-0 pointer-events-none ${beautyGlowClass}`}
              style={{ zIndex: 2 }}
            />
          )}
        </div>

        {/* Full-Screen Tap-to-Pause/Play Gesture Layer (No Left/Right Arrows) */}
        <div
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerCancel}
          className="absolute inset-0 cursor-pointer"
          style={{ zIndex: 5, touchAction: "pan-y" }}
          aria-label="Tap anywhere to pause or play video"
        />

        {/* Subtle Bottom Readability Gradient Only (Zero Top Dimming) */}
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none z-10" />

        {/* Double-Tap Heart Burst */}
        {heartBurst && (
          <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
            <Heart
              style={{ color: "#5A0016", fill: "#5A0016" }}
              className="w-24 h-24 animate-bounce drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]"
            />
          </div>
        )}

        {/* Right-Side Action Stack (Standard Medium TikTok Proportions: ~28px-30px solid white icons) */}
        <div className="absolute right-3 bottom-4 z-20 flex flex-col items-center gap-3.5 text-white">
          {/* 1. Creator Avatar + Follow Badge */}
          <div className="relative mb-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerTactileFeedback();
                onOpenCreator?.(post.creatorHandle || post.creatorName, post);
              }}
              className="w-11 h-11 rounded-full bg-zinc-900 border-[1.5px] border-white overflow-hidden flex items-center justify-center font-display text-base font-extrabold text-white shadow-[0_2px_10px_rgba(0,0,0,0.6)] cursor-pointer"
              aria-label={`View profile of ${post.creatorName}`}
            >
              {post.imageUrl ? (
                <img
                  src={post.imageUrl}
                  alt={post.creatorName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                post.creatorName.charAt(0).toUpperCase()
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerTactileFeedback();
                onToggleFollow(post.creatorHandle);
              }}
              style={
                isFollowed
                  ? { backgroundColor: "#FFFFFF", color: "#5A0016" }
                  : { backgroundColor: "#5A0016", color: "#FFFFFF" }
              }
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center shadow-md cursor-pointer transition-transform active:scale-110 border border-white/40"
              aria-label={isFollowed ? "Following creator" : "Follow creator"}
            >
              {isFollowed ? (
                <Check className="w-3 h-3 stroke-[3]" style={{ color: "#5A0016" }} />
              ) : (
                <Plus className="w-3.5 h-3.5 stroke-[3]" style={{ color: "#FFFFFF" }} />
              )}
            </button>
          </div>

          {/* 2. Heart (Like) */}
          <button
            type="button"
            onClick={() => {
              triggerTactileFeedback();
              onLike(post.id);
            }}
            className="flex flex-col items-center gap-0.5 cursor-pointer group min-w-[44px]"
            aria-label="Like video"
          >
            <Heart
              style={
                isLiked
                  ? { color: "#5A0016", fill: "#5A0016" }
                  : undefined
              }
              className={`w-[29px] h-[29px] transition-transform active:scale-125 ${
                isLiked
                  ? "drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]"
                  : "text-white fill-white/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
              }`}
            />
            <span className="font-mono-num text-[11px] font-bold drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              {formatCompactCount(displayedLikes)}
            </span>
          </button>

          {/* 3. Comment */}
          <button
            type="button"
            onClick={() => {
              triggerTactileFeedback();
              onOpenComments(post.id);
            }}
            className="flex flex-col items-center gap-0.5 cursor-pointer group min-w-[44px]"
            aria-label="Open comments"
          >
            {post.commentsDisabled ? (
              <MessageCircleOff className="w-[28px] h-[28px] text-zinc-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform active:scale-110" />
            ) : (
              <MessageCircle
                style={
                  isCommentsOpen
                    ? { color: "#5A0016", fill: "#5A0016" }
                    : undefined
                }
                className={`w-[28px] h-[28px] transition-transform active:scale-110 ${
                  isCommentsOpen
                    ? "drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]"
                    : "text-white fill-white/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                }`}
              />
            )}
            <span className="font-mono-num text-[11px] font-bold drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              {post.commentsDisabled ? "Off" : formatCompactCount(commentCount)}
            </span>
          </button>

          {/* 4. Bookmark (Save) */}
          <button
            type="button"
            onClick={() => {
              triggerTactileFeedback();
              onToggleBookmark(post.id);
            }}
            className="flex flex-col items-center gap-0.5 cursor-pointer group min-w-[44px]"
            aria-label="Save video"
          >
            <Bookmark
              style={
                isBookmarked
                  ? { color: "#5A0016", fill: "#5A0016" }
                  : undefined
              }
              className={`w-[28px] h-[28px] transition-transform active:scale-125 ${
                isBookmarked
                  ? "drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]"
                  : "text-white fill-white/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
              }`}
            />
            <span className="font-mono-num text-[11px] font-bold drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              {formatCompactCount(displayedBookmarks)}
            </span>
          </button>

          {/* 5. Share */}
          <button
            type="button"
            onClick={() => {
              triggerTactileFeedback();
              onOpenShareMenu(post);
            }}
            className="flex flex-col items-center gap-0.5 cursor-pointer group min-w-[44px]"
            aria-label="Open share menu"
          >
            <Forward className="w-[28px] h-[28px] text-white fill-white/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform active:scale-110" />
            <span className="font-mono-num text-[11px] font-bold drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              {formatCompactCount(post.shares + shareCount)}
            </span>
          </button>

          {/* 6. Rotating Music / Audio Disc */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerTactileFeedback();
              onDiscTap(post);
            }}
            className="mt-1 w-10 h-10 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-900 p-2 border border-white/25 shadow-lg flex items-center justify-center cursor-pointer"
            style={{
              animation: isActive && isPlaying ? "spin 4.5s linear infinite" : "none",
            }}
            aria-label={`Active audio: ${soundLabel}`}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-black flex items-center justify-center">
              {post.imageUrl ? (
                <img
                  src={post.imageUrl}
                  alt={post.creatorName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Music className="w-3 h-3 text-white" />
              )}
            </div>
          </button>
        </div>

        {/* Bottom-Left Floating Metadata Overlay */}
        <div className="absolute left-3.5 right-20 bottom-4 z-20 text-white space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerTactileFeedback();
                onOpenCreator?.(post.creatorHandle || post.creatorName, post);
              }}
              className="font-display text-[15px] font-bold tracking-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] text-white hover:opacity-90 cursor-pointer text-left inline-flex items-center gap-1"
            >
              <span>{post.creatorHandle}</span>
              <BadgeCheck className="w-4 h-4 text-[#20D5EC] shrink-0" />
            </button>

            {activeScope === "hub" && post.ctaType && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerTactileFeedback();
                  onOpenEscrow({
                    id: post.id,
                    title: post.title,
                    counterparty: post.creatorName,
                    unitPriceUsd: post.priceUsd || 35,
                    ctaLabel: post.ctaType,
                  });
                }}
                className="px-2 py-0.5 rounded bg-black/45 hover:bg-black/70 backdrop-blur-sm border border-white/20 text-[11px] font-bold text-[#FFD700] cursor-pointer transition-colors"
              >
                {post.ctaType} · {formatMoney(post.priceUsd || 35, currencyCode)}
              </button>
            )}
          </div>

          <div className="text-[13px] text-white/95 leading-snug drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            <p className={captionExpanded ? "" : "line-clamp-1"}>
              <span className="font-semibold mr-1.5">{post.title}</span>
              <span className="text-white/85">{post.description}</span>
            </p>
            {(post.title.length + post.description.length > 42 || captionExpanded) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCaptionExpanded((v) => !v);
                }}
                className="text-xs font-bold text-white/90 hover:text-white mt-0.5 cursor-pointer"
              >
                {captionExpanded ? "less" : "...more"}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-medium text-white/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] overflow-hidden">
            <Music className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {soundLabel}
              {post.city ? ` · ${post.city}` : ""}
            </span>
          </div>
        </div>

        {/* Ultra-Thin Bottom Progress Indicator */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/15 z-30">
          <div
            className="h-full bg-white/90 transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export const WatchAndExplore: React.FC<WatchAndExploreProps> = ({
  posts,
  adCampaigns,
  workers,
  factories,
  vipStores,
  libraryBooks,
  offlineBookCount,
  customModules,
  targetLanguage,
  onChangeLanguage,
  currencyCode,
  escrowBalanceUsd,
  commissionPct,
  lowDataMode,
  searchQuery,
  feedScope = "for_you",
  communityFocus = "all",
  onChangeFeedScope,
  userProfile,
  onLikePost,
  onOpenEscrow,
  onOpenAuraNegotiator,
  onOpenAdsManager,
  onOpenStoreLauncher,
  onBoostStore,
  onOpenInboxCalls,
  onStartCall,
  onOpenLive,
  onOpenTradeHub,
  onOpenWallet,
  onOpenCoins,
  onOpenLibrary,
  onOpenFounderPortal,
  onOpenVipMembership,
  onSearchQueryChange,
  geoLocale,
  marketTier = "small_shopkeeper",
  followedHandles: externalFollowedHandles,
  onToggleFollow: externalToggleFollow,
  onOpenCreatorProfile,
  savedVideoIds: externalSavedIds,
  onToggleSaveVideo,
  likedVideoIds: externalLikedIds,
  onToggleLikeVideo,
  onSendVideoToFriend,
  ownUid = "guest_member",
  ownDisplayName = "You (TAVIS VIP)",
  ownHandle = "@tavis_vip",
  isFounderSignedIn = false,
}) => {
  const ui = getUiStrings(targetLanguage);
  const effectiveGeo = useMemo(() => geoLocale || detectUserGeoLocale(), [geoLocale]);
  const [internalScope, setInternalScope] = useState<FeedScopeTab>(feedScope);
  const activeScope = onChangeFeedScope ? feedScope : internalScope;
  const setActiveScope = useCallback(
    (s: FeedScopeTab) => {
      setInternalScope(s);
      onChangeFeedScope?.(s);
    },
    [onChangeFeedScope]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);

  const [globalInfinitePosts, setGlobalInfinitePosts] = useState<VideoPost[]>([]);
  const [liveSearchPosts, setLiveSearchPosts] = useState<VideoPost[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const globalFallbackBatchRef = useRef(0);
  const feedPageRef = useRef(1);
  const fetchingFeedMoreRef = useRef(false);
  const searchNextTokenRef = useRef<string | null>(null);
  const fetchingSearchMoreRef = useRef(false);

  const [internalLikedIds, setInternalLikedIds] = useState<Record<string, boolean>>({});
  const likedIds = externalLikedIds ?? internalLikedIds;
  const [internalSavedIds, setInternalSavedIds] = useState<Record<string, boolean>>({});
  const savedIds = externalSavedIds ?? internalSavedIds;
  const [hiddenPostIds, setHiddenPostIds] = useState<Record<string, boolean>>({});
  const [shareSheetPost, setShareSheetPost] = useState<VideoPost | null>(null);

  const [internalFollowedHandles, setInternalFollowedHandles] = useState<Record<string, boolean>>({
    "@alnoortex_pk": true,
    "@akira_futuretech": true,
    "@alpine_nomad": true,
    "@samarkand_silk": true,
  });
  const followedHandles = externalFollowedHandles ?? internalFollowedHandles;
  const [extraShares, setExtraShares] = useState<Record<string, number>>({});
  const [feedToast, setFeedToast] = useState<string | null>(null);

  const showFeedToast = useCallback((msg: string) => {
    setFeedToast(msg);
    window.setTimeout(() => {
      setFeedToast((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [commentCountsByPost, setCommentCountsByPost] = useState<Record<string, number>>({});

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const prevTopIdRef = useRef<string | undefined>(posts[0]?.id);

  interface ServerVideoPayload {
    youtubeId: string;
    creatorName: string;
    creatorHandle: string;
    roleLabel: string;
    continent: string;
    city: string;
    originalLanguage: string;
    topicTag: string;
    title: string;
    description: string;
    imageUrl: string;
    globalViews?: string;
    category: HubCategory;
    priceUsd: number;
    preferYoutube?: boolean;
  }

  const mapServerVideoToPost = useCallback(
    (v: ServerVideoPayload, idx: number, prefix: string): VideoPost => ({
      id: `${prefix}_${v.youtubeId}_${idx}`,
      creatorName: v.creatorName || "Global Creator",
      creatorHandle: v.creatorHandle?.startsWith("@")
        ? v.creatorHandle
        : `@${v.creatorHandle || "tavis_global"}`,
      roleLabel: v.roleLabel || `${v.topicTag || "Global"} · Live Stream`,
      continent: v.continent || "All 7 Continents",
      city: v.city || "Worldwide",
      originalLanguage: v.originalLanguage || targetLanguage,
      topicTag: v.topicTag || "Global",
      title: v.title,
      description: v.description,
      imageUrl: v.imageUrl || `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`,
      youtubeId: v.youtubeId,
      preferYoutube: true,
      likes: 14500 + ((idx * 1793) % 85000),
      bookmarks: 2800 + ((idx * 521) % 14000),
      shares: 1900 + ((idx * 347) % 9500),
      globalViews: v.globalViews || `${(1.3 + (idx % 9) * 0.6).toFixed(1)}M`,
      ctaType:
        v.category === "workers"
          ? "Hire Now"
          : v.category === "resellers"
          ? "Resell Direct"
          : "Buy Now",
      priceUsd: Math.max(5, Number(v.priceUsd) || 35),
      category: v.category || "shopkeepers",
      boostReachMultiplier: 6,
    }),
    [targetLanguage]
  );

  useEffect(() => {
    if (searchQuery !== localSearch && searchQuery.trim()) {
      setLocalSearch(searchQuery);
    }
  }, [searchQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const q = (localSearch || searchQuery).trim();
    if (!q) {
      setLiveSearchPosts([]);
      searchNextTokenRef.current = null;
      setIsSearchingLive(false);
      return;
    }

    searchNextTokenRef.current = null;
    if (!searchOpen) {
      setActiveIndex(0);
      scrollContainerRef.current?.scrollTo({ top: 0 });
    }

    let cancelled = false;
    setIsSearchingLive(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/videos/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: q, targetLanguage }),
        });
        if (!res.ok) throw new Error("Search HTTP error");
        const data = (await res.json()) as {
          videos?: ServerVideoPayload[];
          nextPageToken?: string | null;
        };
        if (cancelled) return;
        if (Array.isArray(data.videos) && data.videos.length > 0) {
          searchNextTokenRef.current = data.nextPageToken || null;
          const stamp = Date.now();
          const mapped = data.videos.map((v, idx) =>
            mapServerVideoToPost(v, idx, `vid_yt_search_${stamp}`)
          );
          setLiveSearchPosts(mapped);
          return;
        }
        setLiveSearchPosts(searchCatalogVideos(q, targetLanguage, posts));
      } catch {
        if (!cancelled) {
          setLiveSearchPosts(searchCatalogVideos(q, targetLanguage, posts));
        }
      } finally {
        if (!cancelled) setIsSearchingLive(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [localSearch, searchQuery, targetLanguage, posts, mapServerVideoToPost, searchOpen]);

  // Immediately load real live-action human videos from the YouTube API feed
  useEffect(() => {
    let cancelled = false;
    async function loadYouTubeApiFeed() {
      try {
        const res = await fetch(`/api/videos/feed?language=${encodeURIComponent(targetLanguage)}&region=global&page=0`);
        if (res.ok) {
          const data = (await res.json()) as { videos?: any[]; nextPageToken?: string };
          if (!cancelled && Array.isArray(data.videos) && data.videos.length > 0) {
            const mappedPosts: VideoPost[] = data.videos.map((v, idx) => ({
              id: `yt_live_${v.youtubeId || idx}_${Date.now()}`,
              creatorName: v.creatorName || "YouTube Creator",
              creatorHandle: v.creatorHandle || "@youtube_creator",
              roleLabel: v.roleLabel || "Global Creator · Live YouTube",
              continent: v.continent || "All 7 Continents",
              city: v.city || "Worldwide",
              originalLanguage: v.originalLanguage || targetLanguage,
              title: v.title || "Live Human Video",
              description: v.description || "Real live-action video from YouTube API feed.",
              imageUrl: v.imageUrl || `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`,
              youtubeId: v.youtubeId,
              preferYoutube: true,
              topicTag: v.topicTag || "Global",
              likes: Math.floor(1000 + Math.random() * 50000),
              shares: Math.floor(100 + Math.random() * 5000),
              globalViews: v.globalViews || "1.2M",
              ctaType: "Buy Now",
              priceUsd: v.priceUsd || 35,
              category: v.category || "shopkeepers",
            }));
            setGlobalInfinitePosts(mappedPosts);
            if (data.nextPageToken) {
              searchNextTokenRef.current = data.nextPageToken;
            }
            return;
          }
        }
      } catch {
        // Fallback to local batch if offline
      }
      const existingIds = new Set(posts.map((p) => p.id));
      const batch0 = generateInfiniteVideoBatch(0, targetLanguage, existingIds, undefined, "global");
      batch0.forEach((b) => existingIds.add(b.id));
      const batch1 = generateInfiniteVideoBatch(1, targetLanguage, existingIds, undefined, "global");
      globalFallbackBatchRef.current = 2;
      if (!cancelled) setGlobalInfinitePosts([...batch0, ...batch1]);
    }
    void loadYouTubeApiFeed();
    return () => {
      cancelled = true;
    };
  }, [targetLanguage, posts]);

  const orderedPosts = useMemo(() => {
    const q = (localSearch || searchQuery).trim();
    const filterHidden = (arr: VideoPost[]) =>
      arr.filter((p) => !hiddenPostIds[p.id] && p.visibility !== "private");

    if (q) {
      if (liveSearchPosts.length > 0) {
        return filterHidden(
          Array.from(new Map(liveSearchPosts.map((p) => [p.youtubeId || p.id, p])).values())
        );
      }
      const qLower = q.toLowerCase();
      const baseMatched = [...posts, ...globalInfinitePosts].filter(
        (p) =>
          p.title.toLowerCase().includes(qLower) ||
          p.description.toLowerCase().includes(qLower) ||
          p.city.toLowerCase().includes(qLower) ||
          p.continent.toLowerCase().includes(qLower) ||
          (p.topicTag || "").toLowerCase().includes(qLower)
      );
      if (baseMatched.length > 0) return filterHidden(baseMatched);
      return filterHidden(searchCatalogVideos(q, targetLanguage, posts));
    }

    if (activeScope === "hub") {
      const hubFiltered = posts.filter(
        (p) =>
          p.category === "factories" ||
          p.category === "workers" ||
          p.category === "resellers" ||
          p.category === "shopkeepers" ||
          p.priceUsd > 0
      );
      const combined = Array.from(new Map([...hubFiltered, ...posts].map((p) => [p.id, p])).values());
      return filterHidden(combined);
    }

    if (activeScope === "following") {
      const allKnown = Array.from(
        new Map([...posts, ...globalInfinitePosts].map((p) => [p.id, p])).values()
      );
      const followed = allKnown.filter((p) => followedHandles[p.creatorHandle]);
      return filterHidden(followed.length > 0 ? followed : allKnown);
    }

    // Default 'for_you' feed
    const rankedBase = rankVideoPostsForUser(posts, {
      geo: effectiveGeo,
      preferredLanguage: targetLanguage,
      tier: marketTier,
    });
    const baseIds = new Set(rankedBase.map((p) => p.id));
    const list = [
      ...rankedBase,
      ...globalInfinitePosts.filter((p) => !baseIds.has(p.id)),
    ];
    return filterHidden(list);
  }, [
    posts,
    globalInfinitePosts,
    liveSearchPosts,
    activeScope,
    followedHandles,
    hiddenPostIds,
    localSearch,
    searchQuery,
    effectiveGeo,
    targetLanguage,
    marketTier,
  ]);

  const allCombinedFeedPosts = useMemo(
    () =>
      Array.from(
        new Map([...posts, ...globalInfinitePosts, ...liveSearchPosts].map((p) => [p.id, p])).values()
      ),
    [posts, globalInfinitePosts, liveSearchPosts]
  );

  const searchableCreators = useMemo(
    () => buildAllKnownCreators(allCombinedFeedPosts),
    [allCombinedFeedPosts]
  );

  // Aggressive Poster & Upcoming MP4 Stream Prefetching for Zero-Delay Playback
  useEffect(() => {
    if (orderedPosts.length === 0) return;
    const indicesToPrefetch = [
      activeIndex - 1,
      activeIndex + 1,
      activeIndex + 2,
      activeIndex + 3,
      activeIndex + 4,
    ];
    for (const idx of indicesToPrefetch) {
      const item = orderedPosts[idx];
      if (item?.imageUrl && !item.imageUrl.startsWith("data:")) {
        const img = new Image();
        img.decoding = "async";
        img.src = item.imageUrl;
      }
      if (item?.videoUrl && !item.videoUrl.startsWith("blob:") && idx >= activeIndex + 1 && idx <= activeIndex + 2) {
        const vPrefetch = document.createElement("video");
        vPrefetch.preload = "auto";
        vPrefetch.muted = true;
        vPrefetch.src = item.videoUrl;
      }
    }
  }, [activeIndex, orderedPosts]);

  // Early Infinite Pagination (loads next batch well before reaching end)
  useEffect(() => {
    if (orderedPosts.length === 0) return;
    if (activeIndex < orderedPosts.length - 6) return;

    const q = (localSearch || searchQuery).trim();
    if (q) {
      if (fetchingSearchMoreRef.current || !searchNextTokenRef.current) return;
      fetchingSearchMoreRef.current = true;
      const tokenToUse = searchNextTokenRef.current;
      void fetch("/api/videos/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, targetLanguage, pageToken: tokenToUse }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { videos?: ServerVideoPayload[]; nextPageToken?: string | null } | null) => {
          if (!data || !Array.isArray(data.videos) || data.videos.length === 0) {
            searchNextTokenRef.current = null;
            return;
          }
          searchNextTokenRef.current = data.nextPageToken || null;
          const stamp = Date.now();
          const more = data.videos.map((v, idx) =>
            mapServerVideoToPost(v, idx, `vid_yt_search_more_${stamp}`)
          );
          setLiveSearchPosts((prev) => {
            const seen = new Set(prev.map((p) => p.youtubeId || p.id));
            return [...prev, ...more.filter((m) => !seen.has(m.youtubeId || m.id))];
          });
        })
        .catch(() => {
          searchNextTokenRef.current = null;
        })
        .finally(() => {
          fetchingSearchMoreRef.current = false;
        });
      return;
    }

    // Infinite YouTube Shorts & 7-Continent feed pagination
    if (!fetchingFeedMoreRef.current) {
      fetchingFeedMoreRef.current = true;
      const nextPage = feedPageRef.current++;
      void fetch(
        `/api/videos/feed?language=${encodeURIComponent(targetLanguage)}&region=global&page=${nextPage}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { videos?: ServerVideoPayload[] } | null) => {
          if (data && Array.isArray(data.videos) && data.videos.length > 0) {
            const stamp = Date.now();
            const mapped = data.videos.map((v, idx) =>
              mapServerVideoToPost(v, idx, `yt_feed_p${nextPage}_${stamp}`)
            );
            setGlobalInfinitePosts((prev) => {
              const seen = new Set(prev.map((p) => p.youtubeId || p.id));
              return [...prev, ...mapped.filter((m) => !seen.has(m.youtubeId || m.id))];
            });
          } else {
            const fallbackIdx = globalFallbackBatchRef.current++;
            const existingIds = new Set(orderedPosts.map((p) => p.id));
            const nextBatch = generateInfiniteVideoBatch(
              fallbackIdx,
              targetLanguage,
              existingIds,
              undefined,
              "global"
            );
            if (nextBatch.length > 0) {
              setGlobalInfinitePosts((prev) => {
                const prevIds = new Set(prev.map((p) => p.id));
                return [...prev, ...nextBatch.filter((b) => !prevIds.has(b.id))];
              });
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          fetchingFeedMoreRef.current = false;
        });
    }
  }, [
    activeIndex,
    orderedPosts,
    targetLanguage,
    localSearch,
    searchQuery,
    mapServerVideoToPost,
  ]);

  useEffect(() => {
    const newestId = posts[0]?.id;
    if (newestId && newestId !== prevTopIdRef.current) {
      prevTopIdRef.current = newestId;
      setActiveScope("for_you");
      setActiveIndex(0);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0 });
      }
    }
  }, [posts, setActiveScope]);

  // IntersectionObserver for Active Slide Detection
  useEffect(() => {
    const root = scrollContainerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            const id = entry.target.getAttribute("data-post-id");
            const idx = orderedPosts.findIndex((p) => p.id === id);
            if (idx !== -1) {
              setActiveIndex(idx);
            }
          }
        }
      },
      { root, threshold: 0.5 }
    );

    for (const p of orderedPosts) {
      const el = slideRefs.current[p.id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [orderedPosts]);

  // Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (commentsPostId || searchOpen || shareSheetPost) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIdx = Math.min(orderedPosts.length - 1, activeIndex + 1);
        const target = slideRefs.current[orderedPosts[nextIdx]?.id];
        target?.scrollIntoView({ behavior: "smooth" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIdx = Math.max(0, activeIndex - 1);
        const target = slideRefs.current[orderedPosts[prevIdx]?.id];
        target?.scrollIntoView({ behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, orderedPosts, commentsPostId, searchOpen, shareSheetPost]);

  const handleToggleLike = (postId: string) => {
    if (onToggleLikeVideo) {
      onToggleLikeVideo(postId);
    } else {
      setInternalLikedIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
    }
    onLikePost(postId);
  };

  const handleToggleBookmark = (postId: string) => {
    if (onToggleSaveVideo) {
      onToggleSaveVideo(postId);
    } else {
      setInternalSavedIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
    }
    const nowSaved = !savedIds[postId];
    showFeedToast(nowSaved ? "Saved to Profile!" : "Removed from Saved");
  };

  const handleToggleFollow = (handle: string) => {
    if (externalToggleFollow) {
      externalToggleFollow(handle);
    } else {
      setInternalFollowedHandles((prev) => ({ ...prev, [handle]: !prev[handle] }));
    }
  };

  const handleShareSuccess = (post: VideoPost, detail: string) => {
    setExtraShares((prev) => ({ ...prev, [post.id]: (prev[post.id] || 0) + 1 }));
    showFeedToast(detail);
  };

  const handleNotInterested = (postId: string) => {
    setHiddenPostIds((prev) => ({ ...prev, [postId]: true }));
    showFeedToast("Got it — we'll show fewer videos like this.");
    if (activeIndex < orderedPosts.length - 1) {
      const nextItem = orderedPosts[activeIndex + 1];
      window.setTimeout(() => {
        if (nextItem) slideRefs.current[nextItem.id]?.scrollIntoView({ behavior: "auto" });
      }, 20);
    }
  };

  return (
    <section className="relative w-full h-[calc(100dvh-3.5rem)] bg-black text-white overflow-hidden">
      {/* Sleek Transparent Header with EXACT 3 Tabs: Hub | Following | For You */}
      <header className="absolute top-0 left-0 right-0 z-30 h-14 px-3 sm:px-5 flex items-center justify-between gap-2 pointer-events-none">
        {/* Far Left: Deep Royal Maroon (#5A0016) TV-Style LIVE Badge */}
        <button
          type="button"
          onClick={() => {
            triggerTactileFeedback();
            onOpenLive?.();
          }}
          style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
          className="pointer-events-auto relative px-2.5 h-8 rounded-xl flex items-center justify-center gap-1.5 hover:scale-105 cursor-pointer shrink-0 shadow-[0_0_14px_rgba(90,0,22,0.75)] border border-white/25 transition-transform"
          aria-label="Open TAVIS Live"
          title="Watch Live Streams"
        >
          <Tv className="w-4 h-4 stroke-[2.2]" style={{ color: "#FFFFFF" }} />
          <span className="text-[10px] font-black tracking-wide leading-none" style={{ color: "#FFFFFF" }}>
            LIVE
          </span>
        </button>

        {/* Center: EXACT 3 Clean Navigation Tabs: Hub | Following | For You */}
        <nav
          aria-label="Video Feed Navigation"
          className="pointer-events-auto flex items-center gap-4 sm:gap-6 text-[15px] sm:text-[16px] font-bold overflow-x-auto no-scrollbar px-1"
        >
          {(
            [
              { id: "hub", label: "Hub" },
              { id: "following", label: ui.feedFollowing },
              { id: "for_you", label: ui.feedForYou || "For You" },
            ] as const
          ).map((tab) => {
            const active = activeScope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  triggerTactileFeedback();
                  setActiveScope(tab.id);
                  setActiveIndex(0);
                  scrollContainerRef.current?.scrollTo({ top: 0 });
                }}
                className={`relative py-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] ${
                  active ? "text-white font-extrabold" : "text-white/65 hover:text-white/90"
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-7 h-[2.5px] rounded-full bg-white shadow" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Far Right: Sleek Minimal Speaker Toggle & Crisp White Search Icon */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerTactileFeedback();
              void unlockVipAudioContext();
              setIsMuted((m) => !m);
            }}
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-colors cursor-pointer drop-shadow-[0_1px_5px_rgba(0,0,0,0.85)] ${
              isMuted
                ? "bg-black/45 border-white/20 text-white/80 hover:text-white"
                : "bg-black/35 border-white/25 text-white hover:bg-black/55"
            }`}
            aria-label={isMuted ? "Turn sound on" : "Mute sound"}
            title={isMuted ? "Sound Off — Tap to unmute" : "Sound On — Crystal-Clear VIP Audio"}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 stroke-[2.2]" />
            ) : (
              <Volume2 className="w-4 h-4 stroke-[2.2]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              triggerTactileFeedback();
              setSearchOpen(true);
            }}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-white hover:opacity-80 cursor-pointer drop-shadow-[0_1px_5px_rgba(0,0,0,0.85)]"
            aria-label="Search videos and trade"
          >
            <Search className="w-6 h-6 stroke-[2.2]" />
          </button>
        </div>
      </header>

      {/* Active Search Filter Pill */}
      {localSearch.trim() && !searchOpen && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/20 text-xs">
          <span className="text-zinc-200 max-w-[180px] truncate">
            Results: <strong>{localSearch.trim()}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setLocalSearch("");
              onSearchQueryChange?.("");
            }}
            className="text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Clear search filter"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Action Feedback Toast */}
      {feedToast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-zinc-900/95 border border-white/15 text-xs font-bold text-white shadow-2xl whitespace-nowrap">
          {feedToast}
        </div>
      )}

      {/* Edge-to-Edge Vertical Feed Container with Instant 0ms GPU Scroll-Snap */}
      <div
        ref={scrollContainerRef}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar overscroll-y-contain touch-pan-y bg-black"
        style={{
          scrollBehavior: "auto",
          WebkitOverflowScrolling: "touch",
          scrollSnapType: "y mandatory",
          scrollSnapStop: "always",
          touchAction: "pan-y",
          transform: "translate3d(0, 0, 0)",
          willChange: "transform, scroll-position",
        }}
      >
        {orderedPosts.map((post, idx) => {
          // Zero-delay TikTok-speed preloading: active index + 3 upcoming slides + previous slide
          const preloadLower = Math.max(0, activeIndex - 1);
          const preloadUpper = activeIndex + 3;
          const shouldMount = idx >= preloadLower && idx <= preloadUpper;
          return (
            <VerticalVideoSlide
              key={post.id}
              post={post}
              activeScope={activeScope}
              currencyCode={currencyCode}
              isActive={idx === activeIndex}
              shouldMountMedia={shouldMount}
              lowDataMode={lowDataMode}
              isMuted={isMuted}
              isFollowed={Boolean(followedHandles[post.creatorHandle])}
              isLiked={Boolean(likedIds[post.id])}
              isBookmarked={Boolean(savedIds[post.id])}
              isCommentsOpen={commentsPostId === post.id}
              shareCount={extraShares[post.id] || 0}
              commentCount={commentCountsByPost[post.id] ?? 0}
              onToggleMute={() => setIsMuted((m) => !m)}
              onToggleFollow={handleToggleFollow}
              onOpenCreator={onOpenCreatorProfile}
              onLike={handleToggleLike}
              onOpenComments={(id) => setCommentsPostId(id)}
              onToggleBookmark={handleToggleBookmark}
              onOpenShareMenu={(target) => setShareSheetPost(target)}
              onOpenEscrow={onOpenEscrow}
              onDiscTap={(target) =>
                showFeedToast(
                  target.musicTrack
                    ? `Sound: ${target.musicTrack}`
                    : `Original Sound · ${target.creatorHandle}`
                )
              }
              slideRef={(el) => {
                slideRefs.current[post.id] = el;
              }}
            />
          );
        })}
      </div>

      {/* Full-Screen TikTok Search & Discovery Engine */}
      <TikTokSearchModal
        isOpen={searchOpen}
        initialQuery={localSearch}
        posts={allCombinedFeedPosts}
        liveSearchResults={orderedPosts}
        isSearchingLive={isSearchingLive}
        creators={searchableCreators}
        workers={workers}
        factories={factories}
        vipStores={vipStores}
        currencyCode={currencyCode}
        followedHandles={followedHandles}
        onClose={() => setSearchOpen(false)}
        onQueryChange={(q) => {
          setLocalSearch(q);
          onSearchQueryChange?.(q);
        }}
        onSelectVideo={(selected) => {
          setIsMuted(false);
          setActiveScope("for_you");
          setSearchOpen(false);
          const idx = orderedPosts.findIndex((p) => p.id === selected.id);
          if (idx >= 0) {
            setActiveIndex(idx);
            window.setTimeout(() => {
              slideRefs.current[selected.id]?.scrollIntoView({ behavior: "smooth" });
            }, 50);
          } else {
            setLiveSearchPosts((prev) => [selected, ...prev.filter((p) => p.id !== selected.id)]);
            setActiveIndex(0);
            window.setTimeout(() => {
              scrollContainerRef.current?.scrollTo({ top: 0 });
            }, 50);
          }
        }}
        onOpenCreatorProfile={(handleOrName, sourcePost) => {
          setSearchOpen(false);
          onOpenCreatorProfile?.(handleOrName, sourcePost);
        }}
        onToggleFollow={handleToggleFollow}
        onOpenEscrow={onOpenEscrow}
        onOpenCommunityHub={() => setActiveScope("hub")}
        onOpenTradeHub={() => onOpenTradeHub?.()}
        onOpenWallet={() => onOpenWallet?.()}
        onOpenCoins={() => onOpenCoins?.()}
        onOpenLibrary={() => onOpenLibrary?.()}
        onOpenFounderPortal={() => onOpenFounderPortal?.()}
      />

      {/* TikTok-Style Bottom Share & Action Sheet */}
      <VideoShareSheet
        post={shareSheetPost}
        isOpen={Boolean(shareSheetPost)}
        isSaved={Boolean(shareSheetPost && savedIds[shareSheetPost.id])}
        onClose={() => setShareSheetPost(null)}
        onToggleSave={handleToggleBookmark}
        onShareSuccess={handleShareSuccess}
        onSendToFriend={(friend, post) => {
          onSendVideoToFriend?.(friend, post);
          showFeedToast(`Sent video to ${friend.displayName}!`);
        }}
        onNotInterested={handleNotInterested}
        onReportSubmitted={(_post, reason) => {
          if (reason.includes("Religious") || reason.includes("Blasphemy")) {
            showFeedToast("Zero-Tolerance Clean Shield: Content quarantined for Shakeel Raza Founder review.");
          } else {
            showFeedToast("VIP Level Shield: Account immune to mass-report autobans. Routed to Founder Queue.");
          }
        }}
      />

      {/* Firebase Real-Time TikTok Comments Drawer (Emojis, Stickers, Replies, Likes, Founder PIN Delete) */}
      <VideoCommentsModal
        postId={commentsPostId}
        commentsDisabled={Boolean(
          commentsPostId &&
            allCombinedFeedPosts.find((p) => p.id === commentsPostId)?.commentsDisabled
        )}
        currentUid={userProfile?.uid || ownUid}
        currentUserName={userProfile?.displayName || ownDisplayName}
        currentUserHandle={ownHandle}
        isFounderSignedIn={isFounderSignedIn}
        onClose={() => setCommentsPostId(null)}
        onOpenCreatorProfile={(authorName) => onOpenCreatorProfile?.(authorName)}
        onCommentsCountChange={(pid, count) => {
          setCommentCountsByPost((prev) =>
            prev[pid] === count ? prev : { ...prev, [pid]: count }
          );
        }}
      />
    </section>
  );
};