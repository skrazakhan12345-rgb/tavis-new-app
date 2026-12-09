import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Check,
  Grid3x3,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  Pin,
  Play,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  UserCheck,
  UserPlus,
  Video,
  X,
} from "lucide-react";
import { FactoryListing, VideoPost } from "../data/tavisData";
import {
  copyTextMobileSafe,
  CreatorPublicProfile,
  formatCompactNumber,
  normalizeHandle,
} from "../data/creatorDirectory";
import { formatMoney } from "../data/currencies";
import { VipStorefront } from "../types/user";
import { EscrowTargetItem } from "./EscrowCheckoutModal";
import { ProfileVideoPlayerModal } from "./ProfileVideoPlayerModal";

interface PublicCreatorProfileModalProps {
  isOpen: boolean;
  creator: CreatorPublicProfile | null;
  allPosts: VideoPost[];
  vipStores?: VipStorefront[];
  factories?: FactoryListing[];
  savedVideoIds?: Record<string, boolean>;
  likedVideoIds?: Record<string, boolean>;
  currencyCode: string;
  isFollowed: boolean;
  onClose: () => void;
  onToggleFollow: (handle: string) => void;
  onMessageCreator: (creator: CreatorPublicProfile) => void;
  onStartCall?: (isVideo: boolean, peerName: string) => void;
  onJumpToFeedPost: (postId: string) => void;
  onOpenUserList: (tab: "followers" | "following", subjectName: string) => void;
  onOpenEscrow?: (item: EscrowTargetItem) => void;
  onToggleLikeVideo?: (postId: string) => void;
  onToggleSaveVideo?: (postId: string) => void;
}

const FALLBACK_CREATOR_POSTER = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 700"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#09090b"/><stop offset="100%" stop-color="#18181b"/></linearGradient></defs><rect width="400" height="700" fill="url(#g)"/></svg>`
)}`;

export const PublicCreatorProfileModal: React.FC<PublicCreatorProfileModalProps> = ({
  isOpen,
  creator,
  allPosts,
  vipStores = [],
  factories = [],
  savedVideoIds = {},
  likedVideoIds = {},
  currencyCode,
  isFollowed,
  onClose,
  onToggleFollow,
  onMessageCreator,
  onStartCall,
  onJumpToFeedPost,
  onOpenUserList,
  onOpenEscrow,
  onToggleLikeVideo,
  onToggleSaveVideo,
}) => {
  const [gridTab, setGridTab] = useState<"videos" | "store" | "saved" | "liked">("videos");
  const [profileCopied, setProfileCopied] = useState(false);
  const [playerState, setPlayerState] = useState<{
    open: boolean;
    videoId: string | null;
    list: VideoPost[];
  }>({ open: false, videoId: null, list: [] });

  const publicPosts = useMemo(
    () => allPosts.filter((p) => p.visibility !== "private"),
    [allPosts]
  );

  const creatorVideos = useMemo(() => {
    if (!creator) return [];
    const targetHandle = normalizeHandle(creator.handle);
    const targetName = creator.displayName.toLowerCase();
    const matched = publicPosts.filter(
      (p) =>
        normalizeHandle(p.creatorHandle) === targetHandle ||
        p.creatorHandle.toLowerCase() === creator.handle.toLowerCase() ||
        p.creatorName.toLowerCase() === targetName
    );
    if (matched.length > 0) return matched;
    const regional = publicPosts.filter(
      (p) => p.continent.toLowerCase() === creator.continent.toLowerCase()
    );
    return (regional.length > 0 ? regional : publicPosts).slice(0, 6);
  }, [creator, publicPosts]);

  const creatorStoreItems = useMemo(() => {
    if (!creator) return [];
    const nameKey = creator.displayName.split(" ")[0].toLowerCase();
    const matchingStores = vipStores.filter(
      (s) =>
        s.storeName.toLowerCase().includes(nameKey) ||
        s.city.toLowerCase().includes(creator.city.split(",")[0].toLowerCase())
    );
    const matchingFactories = factories.filter(
      (f) =>
        f.companyName.toLowerCase().includes(nameKey) ||
        f.city.toLowerCase().includes(creator.city.split(",")[0].toLowerCase())
    );
    const videoOffers = creatorVideos
      .filter((v) => v.priceUsd > 0)
      .map((v) => ({
        id: v.id,
        title: v.title,
        subtitle: `${v.roleLabel} · ${v.city}`,
        priceUsd: v.priceUsd,
        imageUrl: v.imageUrl,
        ctaLabel: v.ctaType || "Buy Now",
        counterparty: creator.displayName,
        badge: v.category.toUpperCase(),
      }));
    const storeCards = matchingStores.map((s) => ({
      id: s.id,
      title: s.productTitle,
      subtitle: `${s.storeName} · ${s.city}`,
      priceUsd: s.priceUsd,
      imageUrl: s.imageUrl,
      ctaLabel: "Buy Safe Escrow",
      counterparty: s.storeName,
      badge: s.isGoldenBanner ? "VIP STORE" : "SHOP ITEM",
    }));
    const factoryCards = matchingFactories.map((f) => ({
      id: f.id,
      title: f.specialty,
      subtitle: `${f.companyName} · Min ${f.minOrderQty}u`,
      priceUsd: f.unitPriceUsd,
      imageUrl: f.imageUrl,
      ctaLabel: "Factory Direct",
      counterparty: f.companyName,
      badge: "FACTORY",
    }));
    const combined = [...storeCards, ...factoryCards, ...videoOffers];
    if (combined.length > 0) return combined;
    return vipStores.slice(0, 2).map((s) => ({
      id: s.id,
      title: s.productTitle,
      subtitle: `${s.storeName} · ${s.city}`,
      priceUsd: s.priceUsd,
      imageUrl: s.imageUrl,
      ctaLabel: "Buy Safe Escrow",
      counterparty: s.storeName,
      badge: "HUB PICK",
    }));
  }, [creator, vipStores, factories, creatorVideos]);

  const savedList = useMemo(() => {
    const savedFromCreator = creatorVideos.filter((v) => savedVideoIds[v.id]);
    if (savedFromCreator.length > 0) return savedFromCreator;
    const anySaved = publicPosts.filter((v) => savedVideoIds[v.id]);
    return anySaved.length > 0 ? anySaved : creatorVideos.slice(0, 3);
  }, [creatorVideos, publicPosts, savedVideoIds]);

  const likedList = useMemo(() => {
    const likedFromCreator = creatorVideos.filter((v) => likedVideoIds[v.id]);
    if (likedFromCreator.length > 0) return likedFromCreator;
    return [...creatorVideos].sort((a, b) => b.likes - a.likes);
  }, [creatorVideos, likedVideoIds]);

  if (!isOpen || !creator) return null;

  const liveFollowers = creator.baseFollowers + (isFollowed ? 1 : 0);
  const liveLikes =
    creator.baseLikes + creatorVideos.reduce((acc, p) => acc + p.likes, 0);
  const vipLevel = Math.min(50, Math.max(12, Math.round(creator.baseFollowers / 9000) + 14));

  const handleShareProfile = async () => {
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://tavis.app";
    const ok = await copyTextMobileSafe(`${origin}/?creator=${encodeURIComponent(creator.handle)}`);
    if (ok) {
      setProfileCopied(true);
      window.setTimeout(() => setProfileCopied(false), 2400);
    }
  };

  const renderVideoGrid = (items: VideoPost[]) => {
    if (items.length === 0) {
      return (
        <div className="py-12 px-4 text-center space-y-2">
          <Video className="w-7 h-7 text-zinc-500 mx-auto" />
          <p className="text-xs text-zinc-400">No videos in this collection yet.</p>
        </div>
      );
    }
    return (
      <div className="grid grid-cols-3 gap-0.5 pb-10">
        {items.map((video, idx) => {
          const isPinned = Boolean(video.pinnedByFounder) || (gridTab === "videos" && idx === 0);
          return (
            <button
              key={video.id}
              type="button"
              onClick={() =>
                setPlayerState({
                  open: true,
                  videoId: video.id,
                  list: items,
                })
              }
              className="group relative aspect-[9/16] overflow-hidden bg-zinc-900 text-left cursor-pointer"
            >
              <img
                src={video.imageUrl || FALLBACK_CREATOR_POSTER}
                alt={video.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_CREATOR_POSTER;
                }}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25" />
              {isPinned && (
                <span
                  className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold text-amber-200 border border-[#FFD700]/45 inline-flex items-center gap-0.5 shadow"
                  style={{
                    background: "linear-gradient(135deg, #4A0012 0%, #800020 100%)",
                  }}
                >
                  <Pin className="w-2.5 h-2.5 text-[#FFD700]" />
                  <span>Pinned</span>
                </span>
              )}
              <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[11px] font-bold text-white drop-shadow">
                <span className="inline-flex items-center gap-1">
                  <Play className="w-3 h-3 fill-white" />
                  <span>{video.globalViews || formatCompactNumber(video.likes)}</span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-hidden">
      {/* Top TikTok-Style Profile Navigation Bar */}
      <div className="h-13 px-3 sm:px-5 border-b border-white/10 flex items-center justify-between gap-3 bg-black shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] min-w-[40px] rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <h2 className="font-display text-base font-extrabold truncate">
            {creator.displayName}
          </h2>
          {creator.verifiedVip && (
            <BadgeCheck className="w-4 h-4 text-[#20D5EC] shrink-0" />
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] min-w-[40px] rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
          aria-label="Close Creator Profile"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Centered TikTok Profile Layout */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto">
          {/* Centered Avatar with Glowing Gold & Deep Royal Maroon VIP Level Ring */}
          <div className="px-4 pt-6 pb-5 flex flex-col items-center text-center space-y-3.5">
            <div className="relative flex flex-col items-center">
              <div
                className="relative p-[3.5px] rounded-full shadow-[0_0_24px_rgba(255,215,0,0.35),0_0_30px_rgba(128,0,32,0.55)]"
                style={{
                  background: "linear-gradient(135deg, #FFD700 0%, #800020 55%, #4A0012 100%)",
                }}
              >
                <div className="p-[2px] rounded-full bg-black">
                  {creator.avatarUrl ? (
                    <img
                      src={creator.avatarUrl}
                      alt={creator.displayName}
                      referrerPolicy="no-referrer"
                      className="w-24 h-24 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-zinc-900 text-white flex items-center justify-center font-display text-3xl font-extrabold">
                      {creator.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <span
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-[#FFD700] border border-[#FFD700]/60 whitespace-nowrap shadow-lg"
                  style={{
                    background: "linear-gradient(135deg, #4A0012 0%, #800020 100%)",
                  }}
                >
                  VIP Lvl {vipLevel}
                </span>
              </div>
            </div>

            <div className="space-y-0.5 pt-1">
              <div className="flex items-center justify-center gap-1.5">
                <p className="text-sm font-bold text-white">{creator.handle}</p>
                {creator.verifiedVip && (
                  <BadgeCheck className="w-4 h-4 text-[#20D5EC]" />
                )}
              </div>
              <p className="text-xs text-zinc-400 inline-flex items-center justify-center gap-1">
                <MapPin className="w-3 h-3 text-zinc-400" />
                <span>
                  {creator.roleLabel} · {creator.city}
                </span>
              </p>
              <div className="flex items-center justify-center gap-1.5 pt-1">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[11px] font-extrabold text-emerald-300 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{creator.verifiedVip ? "99% Trusted" : "97% Trusted"}</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-[11px] font-extrabold text-[#FFD700] inline-flex items-center gap-1">
                  <Star className="w-3 h-3 fill-[#FFD700]" />
                  <span>{creator.verifiedVip ? "4.9" : "4.8"}</span>
                </span>
              </div>
            </div>

            {/* Clickable 3-Column Stats Row: Following | Followers | Likes */}
            <div className="flex items-center justify-center gap-7 pt-1">
              <button
                type="button"
                onClick={() => onOpenUserList("following", creator.displayName)}
                className="text-center cursor-pointer hover:opacity-80"
              >
                <span className="font-mono-num text-lg font-extrabold text-white block leading-tight">
                  {formatCompactNumber(creator.baseFollowing)}
                </span>
                <span className="text-xs text-zinc-400">Following</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenUserList("followers", creator.displayName)}
                className="text-center cursor-pointer hover:opacity-80"
              >
                <span className="font-mono-num text-lg font-extrabold text-white block leading-tight">
                  {formatCompactNumber(liveFollowers)}
                </span>
                <span className="text-xs text-zinc-400">Followers</span>
              </button>

              <button
                type="button"
                onClick={() => setGridTab("liked")}
                className="text-center cursor-pointer hover:opacity-80"
              >
                <span className="font-mono-num text-lg font-extrabold text-white block leading-tight">
                  {formatCompactNumber(liveLikes)}
                </span>
                <span className="text-xs text-zinc-400">Likes</span>
              </button>
            </div>

            {/* Instant Action Buttons: Follow | Message Request | Share Profile | Call */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onToggleFollow(creator.handle)}
                className={`min-h-[42px] px-5 py-2 rounded-md text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isFollowed
                    ? "bg-zinc-800 hover:bg-zinc-700 text-white border border-white/15"
                    : "text-white shadow-lg"
                }`}
                style={
                  !isFollowed
                    ? { background: "linear-gradient(135deg, #4A0012 0%, #800020 55%, #B91C1C 100%)" }
                    : undefined
                }
              >
                {isFollowed ? (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Follow</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMessageCreator(creator);
                }}
                className="min-h-[42px] px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message Request</span>
              </button>

              <button
                type="button"
                onClick={() => void handleShareProfile()}
                className="min-h-[42px] px-3.5 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-[#FFD700]/30 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                title="Share Profile"
              >
                {profileCopied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 text-[#FFD700]" />
                    <span>Share Profile</span>
                  </>
                )}
              </button>

              {onStartCall && (
                <button
                  type="button"
                  onClick={() => onStartCall(false, creator.displayName)}
                  className="min-h-[42px] w-[42px] rounded-md bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-white flex items-center justify-center cursor-pointer"
                  aria-label={`Call ${creator.displayName}`}
                  title="Audio Call"
                >
                  <Phone className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Bio */}
            <p className="text-xs sm:text-sm text-zinc-300 max-w-md leading-relaxed">
              {creator.bio}
            </p>
          </div>

          {/* 4-Tab Switcher: Videos | Store / Hub Items | Saved | Liked */}
          <div className="grid grid-cols-4 border-y border-white/10 bg-black sticky top-0 z-10">
            {(
              [
                { id: "videos", label: `All Videos (${creatorVideos.length})`, icon: Grid3x3 },
                { id: "store", label: `Store (${creatorStoreItems.length})`, icon: ShoppingBag },
                { id: "saved", label: "Saved", icon: Bookmark },
                { id: "liked", label: "Liked", icon: Heart },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = gridTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGridTab(tab.id)}
                  className={`relative py-3 px-1 flex items-center justify-center gap-1 text-[11px] sm:text-xs font-bold cursor-pointer ${
                    active ? "text-white" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-3 h-0.5 bg-[#FFD700]" />
                  )}
                </button>
              );
            })}
          </div>

          {gridTab === "videos" && renderVideoGrid(creatorVideos)}

          {gridTab === "store" && (
            <div className="p-3 sm:p-4 pb-12 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {creatorStoreItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-zinc-950 border border-white/15 overflow-hidden flex gap-3 p-3 items-center"
                >
                  <img
                    src={item.imageUrl || FALLBACK_CREATOR_POSTER}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover shrink-0 bg-zinc-900"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="text-[10px] font-bold text-[#FFD700] uppercase">
                      {item.badge}
                    </span>
                    <h4 className="text-xs font-extrabold text-white truncate">{item.title}</h4>
                    <p className="text-[11px] text-zinc-400 truncate">{item.subtitle}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-mono-num text-sm font-extrabold text-[#FFD700]">
                        {formatMoney(item.priceUsd, currencyCode)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenEscrow) {
                            onOpenEscrow({
                              id: item.id,
                              title: item.title,
                              counterparty: item.counterparty,
                              unitPriceUsd: item.priceUsd,
                              ctaLabel: item.ctaLabel,
                            });
                          } else {
                            onJumpToFeedPost(item.id);
                            onClose();
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold text-white cursor-pointer"
                        style={{
                          background: "linear-gradient(135deg, #4A0012 0%, #800020 100%)",
                        }}
                      >
                        {item.ctaLabel}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {gridTab === "saved" && renderVideoGrid(savedList)}
          {gridTab === "liked" && renderVideoGrid(likedList)}
        </div>
      </div>

      {/* Full-Screen Swipeable Creator Video Player */}
      <ProfileVideoPlayerModal
        isOpen={playerState.open}
        videos={playerState.list}
        initialVideoId={playerState.videoId}
        isOwnProfile={false}
        likedVideoIds={likedVideoIds}
        savedVideoIds={savedVideoIds}
        onClose={() => setPlayerState({ open: false, videoId: null, list: [] })}
        onToggleLike={onToggleLikeVideo}
        onToggleSave={onToggleSaveVideo}
      />
    </div>
  );
};

