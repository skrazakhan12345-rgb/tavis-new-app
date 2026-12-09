import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Globe,
  Heart,
  Lock,
  MessageCircle,
  MessageCircleOff,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  Rocket,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { VideoPost } from "../data/tavisData";
import { LOCAL_ASSETS } from "../assets/localAssets";
import { VideoCommentsModal } from "./VideoCommentsModal";
import {
  pauseAndSilenceVideo,
  playVideoSmoothly,
  unlockVipAudioContext,
} from "../utils/vipAudioNormalizer";

interface ProfileVideoPlayerModalProps {
  isOpen: boolean;
  videos: VideoPost[];
  initialVideoId: string | null;
  isOwnProfile?: boolean;
  likedVideoIds?: Record<string, boolean>;
  savedVideoIds?: Record<string, boolean>;
  onClose: () => void;
  onToggleLike?: (postId: string) => void;
  onToggleSave?: (postId: string) => void;
  onUpdatePost?: (postId: string, patch: Partial<VideoPost>) => void;
  onBoostPost?: (post: VideoPost) => void;
}

interface SlidePlayerProps {
  post: VideoPost;
  isActive: boolean;
  shouldMount: boolean;
  isMuted: boolean;
  isLiked: boolean;
  isSaved: boolean;
  isOwnProfile: boolean;
  onToggleLike?: (id: string) => void;
  onToggleSave?: (id: string) => void;
  onOpenComments: (post: VideoPost) => void;
  onOpenOptions: (post: VideoPost) => void;
  slideRef: (el: HTMLDivElement | null) => void;
}

const ProfileSlidePlayer: React.FC<SlidePlayerProps> = ({
  post,
  isActive,
  shouldMount,
  isMuted,
  isLiked,
  isSaved,
  isOwnProfile,
  onToggleLike,
  onToggleSave,
  onOpenComments,
  onOpenOptions,
  slideRef,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isPortrait, setIsPortrait] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [useYoutube, setUseYoutube] = useState(
    Boolean(post.preferYoutube && post.youtubeId) || (!post.videoUrl && Boolean(post.youtubeId))
  );
  const [tapFeedback, setTapFeedback] = useState<"play" | "pause" | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setUseYoutube(
      Boolean(post.preferYoutube && post.youtubeId) || (!post.videoUrl && Boolean(post.youtubeId))
    );
    setVideoReady(false);
  }, [post.id, post.preferYoutube, post.videoUrl, post.youtubeId]);

  useEffect(() => {
    if (!shouldMount || !videoRef.current || useYoutube) return;
    const vid = videoRef.current;
    if (isActive) {
      setIsPlaying(true);
      void playVideoSmoothly(vid, isMuted, 0.88);
    } else {
      pauseAndSilenceVideo(vid);
    }
    return () => {
      pauseAndSilenceVideo(vid);
    };
  }, [isActive, shouldMount, isMuted, useYoutube]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const handleTapStage = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (videoRef.current && !useYoutube) {
      if (next) {
        void playVideoSmoothly(videoRef.current, isMuted, 0.88);
      } else {
        videoRef.current.pause();
      }
    }
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    setTapFeedback(next ? "play" : "pause");
    if (next) {
      feedbackTimerRef.current = window.setTimeout(() => setTapFeedback(null), 500);
    }
  };

  return (
    <div
      ref={slideRef}
      data-profile-vid-id={post.id}
      className="relative w-full h-[100dvh] min-h-[100dvh] snap-start snap-always shrink-0 bg-black overflow-hidden flex items-center justify-center select-none"
      style={{ transform: "translate3d(0,0,0)" }}
    >
      <div className="relative w-full sm:max-w-[460px] h-full bg-black overflow-hidden flex items-center justify-center">
        {/* Blurred cinema poster backdrop */}
        <img
          src={post.imageUrl || LOCAL_ASSETS.globalSkylinePoster}
          alt={post.title}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover ${
            videoReady || useYoutube ? "blur-2xl scale-110 opacity-45" : ""
          }`}
        />

        {shouldMount && post.videoUrl && !useYoutube && (
          <video
            ref={videoRef}
            src={post.videoUrl}
            poster={post.imageUrl || LOCAL_ASSETS.globalSkylinePoster}
            autoPlay={isActive}
            loop
            muted={isActive ? isMuted : true}
            playsInline
            preload="auto"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth > 0 && v.videoHeight > 0) {
                setIsPortrait(v.videoHeight > v.videoWidth * 1.05);
              }
            }}
            onLoadedData={() => setVideoReady(true)}
            onPlay={() => {
              setIsPlaying(true);
              setVideoReady(true);
              setTapFeedback((cur) => (cur === "pause" ? null : cur));
            }}
            onPause={() => {
              if (isActive) setIsPlaying(false);
            }}
            onCanPlay={() => {
              setVideoReady(true);
              if (isActive && isPlaying && videoRef.current) {
                videoRef.current.play().catch(() => {
                  if (videoRef.current) {
                    videoRef.current.muted = true;
                    videoRef.current.play().catch(() => {});
                  }
                });
              }
            }}
            onError={() => {
              if (post.youtubeId && !post.videoUrl) setUseYoutube(true);
            }}
            className={`relative z-[1] w-full h-full pointer-events-none opacity-100 ${
              isPortrait ? "object-cover" : "object-contain"
            }`}
          />
        )}

        {shouldMount && useYoutube && post.youtubeId && isActive && (
          <div className="absolute inset-0 z-[1] overflow-hidden bg-black pointer-events-none">
            <iframe
              key={`prof_yt_${post.id}_${post.youtubeId}`}
              title={post.title}
              src={`https://www.youtube.com/embed/${post.youtubeId}?autoplay=1&mute=${
                isMuted ? 1 : 0
              }&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&loop=1&playlist=${
                post.youtubeId
              }&enablejsapi=1`}
              allow="autoplay; encrypted-media; picture-in-picture"
              className="w-full h-full border-0 pointer-events-none scale-[1.22]"
            />
          </div>
        )}

        {/* Tap to Pause / Play */}
        <div
          onClick={handleTapStage}
          className="absolute inset-0 z-[5] cursor-pointer"
          aria-label="Tap to pause or play"
        />

        {(!isPlaying || tapFeedback) && (
          <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white shadow-2xl">
              {!isPlaying || tapFeedback === "pause" ? (
                <Play className="w-8 h-8 fill-white ml-0.5" />
              ) : (
                <Pause className="w-8 h-8 fill-white" />
              )}
            </div>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none z-10" />

        {/* Right Side Controls */}
        <div className="absolute right-3 bottom-10 z-20 flex flex-col items-center gap-4 text-white">
          <button
            type="button"
            onClick={() => onToggleLike?.(post.id)}
            className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
            aria-label="Like video"
          >
            <Heart
              style={
                isLiked
                  ? { color: "#5A0016", fill: "#5A0016" }
                  : undefined
              }
              className={`w-7 h-7 ${
                isLiked
                  ? "drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]"
                  : "text-white fill-white/95 drop-shadow"
              }`}
            />
            <span className="font-mono-num text-[11px] font-bold">
              {(post.likes + (isLiked ? 1 : 0)).toLocaleString()}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenComments(post)}
            className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
            aria-label="Open comments"
          >
            {post.commentsDisabled ? (
              <MessageCircleOff className="w-7 h-7 text-zinc-300 drop-shadow" />
            ) : (
              <MessageCircle className="w-7 h-7 text-white fill-white/95 drop-shadow" />
            )}
            <span className="font-mono-num text-[11px] font-bold">
              {post.commentsDisabled ? "Off" : "Chat"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave?.(post.id)}
            className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
            aria-label="Save video"
          >
            <Bookmark
              style={
                isSaved
                  ? { color: "#5A0016", fill: "#5A0016" }
                  : undefined
              }
              className={`w-7 h-7 ${
                isSaved
                  ? "drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]"
                  : "text-white fill-white/95 drop-shadow"
              }`}
            />
            <span className="font-mono-num text-[11px] font-bold">Save</span>
          </button>

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => onOpenOptions(post)}
              className="flex flex-col items-center gap-0.5 cursor-pointer min-w-[44px]"
              aria-label="Video privacy and comment options"
            >
              <span className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md flex items-center justify-center border border-white/20">
                <MoreHorizontal className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-bold">Options</span>
            </button>
          )}
        </div>

        {/* Bottom Left Metadata */}
        <div className="absolute left-4 right-20 bottom-10 z-20 text-white space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display text-sm font-extrabold inline-flex items-center gap-1">
              <span>{post.creatorHandle}</span>
              <BadgeCheck className="w-4 h-4 text-[#20D5EC]" />
            </span>
            {post.visibility === "private" && (
              <span className="px-2 py-0.5 rounded bg-black/75 border border-white/25 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>Private · Only Me</span>
              </span>
            )}
          </div>
          <p className="text-xs font-semibold line-clamp-2 text-white/95">{post.title}</p>
          <div className="flex items-center gap-1.5 text-[11px] text-white/80">
            <Music className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{post.musicTrack || `Original Sound · ${post.creatorName}`}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProfileVideoPlayerModal: React.FC<ProfileVideoPlayerModalProps> = ({
  isOpen,
  videos,
  initialVideoId,
  isOwnProfile = false,
  likedVideoIds = {},
  savedVideoIds = {},
  onClose,
  onToggleLike,
  onToggleSave,
  onUpdatePost,
  onBoostPost,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [commentPost, setCommentPost] = useState<VideoPost | null>(null);
  const [optionsPost, setOptionsPost] = useState<VideoPost | null>(null);

  const initialIdx = useMemo(() => {
    if (!initialVideoId) return 0;
    const found = videos.findIndex((v) => v.id === initialVideoId);
    return found >= 0 ? found : 0;
  }, [videos, initialVideoId]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex(initialIdx);
    const id = videos[initialIdx]?.id;
    window.setTimeout(() => {
      if (id && slideRefs.current[id]) {
        slideRefs.current[id]?.scrollIntoView({ behavior: "auto" });
      }
    }, 20);
  }, [isOpen, initialIdx, videos]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!isOpen || !root) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const vid = entry.target.getAttribute("data-profile-vid-id");
            const idx = videos.findIndex((v) => v.id === vid);
            if (idx >= 0) setActiveIndex(idx);
          }
        }
      },
      { root, threshold: 0.55 }
    );
    for (const v of videos) {
      const el = slideRefs.current[v.id];
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, [isOpen, videos]);

  const setSlideRef = useCallback((id: string) => {
    return (el: HTMLDivElement | null) => {
      slideRefs.current[id] = el;
    };
  }, []);

  if (!isOpen || videos.length === 0) return null;

  const liveCommentPost = commentPost
    ? videos.find((v) => v.id === commentPost.id) || commentPost
    : null;
  const liveOptionsPost = optionsPost
    ? videos.find((v) => v.id === optionsPost.id) || optionsPost
    : null;

  return (
    <div className="fixed inset-0 z-[70] bg-black text-white overflow-hidden">
      {/* Top Floating Controls */}
      <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between pointer-events-none">
        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto min-h-[40px] px-3 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/15 flex items-center gap-1.5 text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Profile ({activeIndex + 1}/{videos.length})</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void unlockVipAudioContext();
              setIsMuted((m) => !m);
            }}
            className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/15 flex items-center justify-center cursor-pointer"
            aria-label={isMuted ? "Turn sound on" : "Mute sound"}
            title={isMuted ? "Sound Off" : "Sound On — Crystal-Clear VIP Audio"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Close Video Player"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Smooth Swipe Up/Down Container */}
      <div
        ref={scrollRef}
        className="w-full h-[100dvh] overflow-y-scroll snap-y snap-mandatory no-scrollbar overscroll-y-contain touch-pan-y"
        style={{
          scrollBehavior: "auto",
          WebkitOverflowScrolling: "touch",
          scrollSnapType: "y mandatory",
          scrollSnapStop: "always",
          touchAction: "pan-y",
          transform: "translate3d(0,0,0)",
          willChange: "transform, scroll-position",
        }}
      >
        {videos.map((post, idx) => {
          const shouldMount = idx >= Math.max(0, activeIndex - 1) && idx <= activeIndex + 2;
          return (
            <ProfileSlidePlayer
              key={post.id}
              post={post}
              isActive={idx === activeIndex}
              shouldMount={shouldMount}
              isMuted={isMuted}
              isLiked={Boolean(likedVideoIds[post.id])}
              isSaved={Boolean(savedVideoIds[post.id])}
              isOwnProfile={isOwnProfile}
              onToggleLike={onToggleLike}
              onToggleSave={onToggleSave}
              onOpenComments={(p) => setCommentPost(p)}
              onOpenOptions={(p) => setOptionsPost(p)}
              slideRef={setSlideRef(post.id)}
            />
          );
        })}
      </div>

      {/* Firebase Real-Time Comments Drawer */}
      <VideoCommentsModal
        postId={liveCommentPost?.id || null}
        commentsDisabled={Boolean(liveCommentPost?.commentsDisabled)}
        currentUid="owner_or_viewer"
        currentUserName="You (TAVIS VIP)"
        onClose={() => setCommentPost(null)}
      />

      {/* Owner Video Privacy & Comments Options Menu */}
      {liveOptionsPost && isOwnProfile && (
        <div className="fixed inset-0 z-[85] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-zinc-950 border border-white/15 text-white rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="font-display text-sm font-extrabold truncate pr-4">
                Video Settings · {liveOptionsPost.title}
              </h3>
              <button
                type="button"
                onClick={() => setOptionsPost(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextVis = liveOptionsPost.visibility === "private" ? "public" : "private";
                onUpdatePost?.(liveOptionsPost.id, { visibility: nextVis });
              }}
              className="w-full p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                {liveOptionsPost.visibility === "private" ? (
                  <Lock className="w-4 h-4 text-amber-300" />
                ) : (
                  <Globe className="w-4 h-4 text-emerald-400" />
                )}
                <span>
                  Privacy: {liveOptionsPost.visibility === "private" ? "Private (Only Me 🔒)" : "Public 🌐"}
                </span>
              </span>
              <span className="px-2.5 py-1 rounded bg-white/10 text-[11px]">
                Switch to {liveOptionsPost.visibility === "private" ? "Public" : "Private"}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdatePost?.(liveOptionsPost.id, {
                  commentsDisabled: !liveOptionsPost.commentsDisabled,
                })
              }
              className="w-full p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                {liveOptionsPost.commentsDisabled ? (
                  <MessageCircleOff className="w-4 h-4 text-rose-400" />
                ) : (
                  <MessageCircle className="w-4 h-4 text-sky-400" />
                )}
                <span>
                  Comments: {liveOptionsPost.commentsDisabled ? "Turned Off" : "Turned On"}
                </span>
              </span>
              <span className="px-2.5 py-1 rounded bg-white/10 text-[11px]">
                Turn {liveOptionsPost.commentsDisabled ? "On" : "Off"}
              </span>
            </button>

            {onBoostPost && (
              <button
                type="button"
                onClick={() => {
                  setOptionsPost(null);
                  onClose();
                  onBoostPost(liveOptionsPost);
                }}
                className="w-full p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-[#FFD700]/30 flex items-center justify-between text-xs font-bold text-[#FFD700] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Rocket className="w-4 h-4" />
                  <span>Boost Video Reach</span>
                </span>
                <span>Open Ads</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
