import React, { useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine,
  BadgeCheck,
  Bookmark,
  Bike,
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  Copy,
  Crown,
  Edit3,
  Globe,
  Gift,
  Grid3x3,
  Heart,
  Languages,
  Lock,
  LogIn,
  MessageCircle,
  MessageCircleOff,
  Mic,
  MoreHorizontal,
  Pencil,
  Phone,
  Pin,
  Play,
  Plus,
  Rocket,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  UserPlus,
  Users,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { CONTINENTS, FactoryListing, GLOBAL_LANGUAGES, HubCategory, VideoPost } from "../data/tavisData";
import { UserProfile, USER_ROLE_LABELS, VipStorefront } from "../types/user";
import { WORLD_CURRENCIES, formatMoney } from "../data/currencies";
import type { CommunityFocusSection } from "./CommunitySuperHub";
import type { EscrowTargetItem } from "./EscrowCheckoutModal";
import {
  copyTextMobileSafe,
  formatCompactNumber,
  normalizeHandle,
  WalletEarningsBreakdown,
  WalletHistoryEntry,
} from "../data/creatorDirectory";
import { WithdrawEarningsModal, WithdrawMethodId } from "./WithdrawEarningsModal";
import { PWAInstallBanner } from "./PWAInstallBanner";
import {
  getUiStrings,
  isRtlLanguage,
  QUICK_CURRENCY_OPTIONS,
  QUICK_LANGUAGE_OPTIONS,
} from "../data/i18n";
import {
  AdminWithdrawalRecord,
  FounderAdminInlinePanel,
} from "./FounderAdminInlinePanel";
import { LOCAL_ASSETS } from "../assets/localAssets";
import { ProfileVideoPlayerModal } from "./ProfileVideoPlayerModal";

export interface EditableOwnProfile {
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  referralCode: string;
}

interface ProfileGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  ownProfile: EditableOwnProfile;
  onSaveOwnProfile: (updated: EditableOwnProfile) => void;
  posts: VideoPost[];
  currencyCode: string;
  targetLanguage: string;
  escrowBalanceUsd?: number;
  coinBalance?: number;
  totalEarnedUsd?: number;
  earningsBreakdown: WalletEarningsBreakdown;
  walletHistory: WalletHistoryEntry[];
  followersCount: number;
  followingCount: number;
  onChangeLanguage?: (lang: string) => void;
  onChangeCurrency?: (code: string) => void;
  activeBroadcast?: string | null;
  onBroadcastAnnouncement?: (msg: string) => void;
  onWithdrawalDecisionSynced?: (
    request: AdminWithdrawalRecord,
    decision: "approve" | "reject"
  ) => void;
  onOpenFounderPortal?: () => void;
  onPublishMedia: (post: VideoPost) => void;
  onBoostPost: (post: VideoPost) => void;
  onJumpToFeedPost: (postId: string) => void;
  onOpenVipMembership?: () => void;
  onOpenAuth?: () => void;
  onOpenCoinsVault?: () => void;
  onStartCall?: (isVideo: boolean, peerName: string) => void;
  onOpenCommunitySection?: (section: CommunityFocusSection) => void;
  onOpenWallet?: () => void;
  onOpenExpressRiders?: () => void;
  onOpenVipMap?: () => void;
  onOpenUserList?: (tab: "followers" | "following") => void;
  savedVideoIds?: Record<string, boolean>;
  likedVideoIds?: Record<string, boolean>;
  vipStores?: VipStorefront[];
  factories?: FactoryListing[];
  onOpenEscrow?: (item: EscrowTargetItem) => void;
  onUpdatePost?: (postId: string, patch: Partial<VideoPost>) => void;
  onToggleLikeVideo?: (postId: string) => void;
  onToggleSaveVideo?: (postId: string) => void;
  onWithdrawEarnings: (payload: {
    method: WithdrawMethodId;
    amountUsd: number;
    accountDetails: string;
    recipientName: string;
  }) => void;
}

export const ProfileGalleryModal: React.FC<ProfileGalleryModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  ownProfile,
  onSaveOwnProfile,
  posts,
  currencyCode,
  targetLanguage,
  escrowBalanceUsd = 420,
  coinBalance = 1850,
  totalEarnedUsd = 1280,
  earningsBreakdown,
  walletHistory,
  followersCount,
  followingCount,
  onChangeLanguage,
  onChangeCurrency,
  activeBroadcast = null,
  onBroadcastAnnouncement,
  onWithdrawalDecisionSynced,
  onOpenFounderPortal,
  onPublishMedia,
  onBoostPost,
  onJumpToFeedPost,
  onOpenVipMembership,
  onOpenAuth,
  onOpenCoinsVault,
  onStartCall,
  onOpenCommunitySection,
  onOpenWallet,
  onOpenExpressRiders,
  onOpenVipMap,
  onOpenUserList,
  savedVideoIds = {},
  likedVideoIds = {},
  vipStores = [],
  factories = [],
  onOpenEscrow,
  onUpdatePost,
  onToggleLikeVideo,
  onToggleSaveVideo,
  onWithdrawEarnings,
}) => {
  const ui = getUiStrings(targetLanguage);
  const [profileSection, setProfileSection] = useState<
    "videos" | "private" | "store" | "saved" | "liked" | "wallet" | "tools" | "settings" | "founder_admin"
  >("videos");
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState(ownProfile.displayName);
  const [editHandle, setEditHandle] = useState(ownProfile.handle);
  const [editBio, setEditBio] = useState(ownProfile.bio);
  const [editAvatar, setEditAvatar] = useState(ownProfile.avatarUrl);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadPriceUsd, setUploadPriceUsd] = useState(18);
  const [uploadCta, setUploadCta] = useState<"Buy Now" | "Hire Now" | "Resell Direct">("Buy Now");
  const [uploadCategory, setUploadCategory] = useState<HubCategory>("shopkeepers");
  const [uploadContinent, setUploadContinent] = useState(userProfile?.continent || "Asia");
  const [uploadVisibility, setUploadVisibility] = useState<"public" | "private">("public");
  const [uploadCommentsDisabled, setUploadCommentsDisabled] = useState(false);
  const [previewMediaUrl, setPreviewMediaUrl] = useState(LOCAL_ASSETS.liveFashionBazaar);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [optionsPostId, setOptionsPostId] = useState<string | null>(null);
  const [playerState, setPlayerState] = useState<{
    open: boolean;
    videoId: string | null;
    list: VideoPost[];
  }>({ open: false, videoId: null, list: [] });

  const fileRef = useRef<HTMLInputElement>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setEditName(ownProfile.displayName);
    setEditHandle(ownProfile.handle);
    setEditBio(ownProfile.bio);
    setEditAvatar(ownProfile.avatarUrl);
  }, [ownProfile]);

  const creatorName = ownProfile.displayName || userProfile?.displayName || "TAVIS VIP Creator";
  const creatorHandle = ownProfile.handle || "@tavis_vip";

  const myPosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          p.creatorName === creatorName ||
          p.creatorHandle.toLowerCase() === creatorHandle.toLowerCase() ||
          p.id.startsWith("user_vid_") ||
          p.id.startsWith("vid_upload_") ||
          p.id.startsWith("studio_")
      ),
    [posts, creatorName, creatorHandle]
  );

  const allOwnedOrShowcase = useMemo(() => {
    const myIds = new Set(myPosts.map((p) => p.id));
    const showcaseFill = posts
      .filter((p) => !myIds.has(p.id) && p.visibility !== "private")
      .slice(0, Math.max(0, 9 - myPosts.length));
    return [...myPosts, ...showcaseFill];
  }, [myPosts, posts]);

  const publicProfileVideos = useMemo(
    () => allOwnedOrShowcase.filter((p) => p.visibility !== "private"),
    [allOwnedOrShowcase]
  );

  const privatePosts = useMemo(
    () => posts.filter((p) => p.visibility === "private"),
    [posts]
  );

  const likedPosts = useMemo(
    () => posts.filter((p) => Boolean(likedVideoIds[p.id])),
    [posts, likedVideoIds]
  );

  const savedPosts = useMemo(
    () => posts.filter((p) => Boolean(savedVideoIds[p.id])),
    [posts, savedVideoIds]
  );

  const storeItems = useMemo(() => {
    const ownedStores = vipStores.filter(
      (s) =>
        (userProfile?.uid && s.ownerId === userProfile.uid) ||
        s.storeName.toLowerCase().includes(creatorName.toLowerCase())
    );
    const activeStores = ownedStores.length > 0 ? ownedStores : vipStores;
    const storeCards = activeStores.map((s) => ({
      id: s.id,
      title: s.productTitle,
      subtitle: `${s.storeName} · ${s.city}`,
      priceUsd: s.priceUsd,
      wholesaleUsd: s.wholesalePriceUsd,
      imageUrl: s.imageUrl,
      ctaLabel: "Buy Safe Escrow",
      counterparty: s.storeName,
      badge: s.isGoldenBanner ? "VIP Flagship" : "Store Item",
    }));
    const commerceReels = myPosts
      .filter((p) => p.priceUsd > 0)
      .map((p) => ({
        id: `hub_${p.id}`,
        title: p.title,
        subtitle: `${p.roleLabel} · ${p.city}`,
        priceUsd: p.priceUsd,
        wholesaleUsd: p.wholesaleUsd,
        imageUrl: p.imageUrl,
        ctaLabel: p.ctaType || "Buy Now",
        counterparty: p.creatorName,
        badge: "Hub Video Drop",
      }));
    const factoryCards = factories.slice(0, 2).map((f) => ({
      id: f.id,
      title: f.specialty,
      subtitle: `${f.companyName} · ${f.city}`,
      priceUsd: f.unitPriceUsd,
      wholesaleUsd: f.unitPriceUsd,
      imageUrl: f.imageUrl,
      ctaLabel: "Factory Direct",
      counterparty: f.companyName,
      badge: "Factory Lot",
    }));
    return [...commerceReels, ...storeCards, ...factoryCards];
  }, [vipStores, factories, myPosts, userProfile?.uid, creatorName]);

  const totalLikes = (myPosts.length > 0 ? myPosts : posts.slice(0, 3)).reduce(
    (acc, p) => acc + p.likes,
    0
  );

  const referralUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://tavis.app";
    return `${origin}/?ref=${encodeURIComponent(ownProfile.referralCode)}`;
  }, [ownProfile.referralCode]);

  if (!isOpen) return null;

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setEditAvatar(reader.result);
        onSaveOwnProfile({
          ...ownProfile,
          avatarUrl: reader.result,
        });
        setShareToast("Profile picture updated!");
        window.setTimeout(() => setShareToast(null), 2400);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveProfileEdits = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: EditableOwnProfile = {
      ...ownProfile,
      displayName: editName.trim() || "TAVIS VIP Creator",
      handle: normalizeHandle(editHandle.trim() || editName.trim() || "tavis_vip"),
      bio:
        editBio.trim() ||
        "Global Creator & Safe Escrow Partner on TAVIS across 7 continents.",
      avatarUrl: editAvatar,
    };
    onSaveOwnProfile(updated);
    setEditingProfile(false);
    setShareToast("Profile & unique @userID saved!");
    window.setTimeout(() => setShareToast(null), 2600);
  };

  const handleCopyReferralLink = async () => {
    const ok = await copyTextMobileSafe(referralUrl);
    if (ok) {
      setLinkCopied(true);
      setShareToast("Link Copied! Share your VIP Referral link anywhere.");
      window.setTimeout(() => {
        setLinkCopied(false);
        setShareToast(null);
      }, 2800);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewMediaUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    const newPost: VideoPost = {
      id: `user_vid_${Date.now()}`,
      creatorName,
      creatorHandle,
      roleLabel: userProfile ? USER_ROLE_LABELS[userProfile.role].label : "Global Creator",
      continent: uploadContinent,
      city: "Verified Hub",
      originalLanguage: targetLanguage,
      title: uploadTitle.trim(),
      description: `Published from ${creatorHandle} Personal Gallery · Ultra-HD Auto-Dubbed worldwide in ${targetLanguage}.`,
      imageUrl: previewMediaUrl,
      category: uploadCategory,
      priceUsd: Math.max(1, Number(uploadPriceUsd) || 1),
      ctaType: uploadCta,
      likes: 1,
      shares: 0,
      globalViews: "1",
      visibility: uploadVisibility,
      commentsDisabled: uploadCommentsDisabled,
    };
    onPublishMedia(newPost);
    setUploadTitle("");
    setUploadVisibility("public");
    setUploadCommentsDisabled(false);
    setUploadOpen(false);
    setProfileSection(uploadVisibility === "private" ? "private" : "videos");
    setShareToast(
      uploadVisibility === "private"
        ? "Saved to Private (Only Me 🔒)!"
        : "Uploaded to All Videos & Global Feed!"
    );
    window.setTimeout(() => setShareToast(null), 2600);
  };

  const renderThumbnailGrid = (items: VideoPost[], emptyTitle: string, emptyHint: string, showUploadBtn = false) => {
    if (items.length === 0) {
      return (
        <div className="py-12 px-4 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center mx-auto text-zinc-400">
            <Video className="w-6 h-6" />
          </div>
          <h4 className="font-display text-sm font-bold text-white">{emptyTitle}</h4>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto">{emptyHint}</p>
          {showUploadBtn && (
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="min-h-[40px] px-5 py-2 rounded-md bg-[#FE2C55] hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Upload Video</span>
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-3 gap-0.5 pb-10">
        {items.map((post, idx) => {
          const isPinned = Boolean(post.pinnedByFounder) || (profileSection === "videos" && idx === 0);
          return (
            <div
              key={post.id}
              className="group relative aspect-[9/16] bg-zinc-900 overflow-hidden"
            >
              <button
                type="button"
                onClick={() =>
                  setPlayerState({
                    open: true,
                    videoId: post.id,
                    list: items,
                  })
                }
                className="w-full h-full block text-left cursor-pointer"
              >
                <img
                  src={post.imageUrl || LOCAL_ASSETS.liveFashionBazaar}
                  alt={post.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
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
                    <span>{post.globalViews || formatCompactNumber(post.likes)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {post.visibility === "private" && (
                      <Lock className="w-3 h-3 text-amber-300" />
                    )}
                    {post.commentsDisabled && (
                      <MessageCircleOff className="w-3 h-3 text-zinc-300" />
                    )}
                  </span>
                </div>
              </button>
              {(profileSection === "videos" || profileSection === "private") && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOptionsPostId(post.id);
                  }}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center border border-white/20 cursor-pointer"
                  title="Video Privacy & Comments Options"
                  aria-label="Video options"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-hidden">
      {/* Clean Top Bar */}
      <div className="h-13 px-3 sm:px-5 bg-black border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[36px] px-2.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#00F2EA]" />
              <span>{userProfile ? "Account" : "Sign In"}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 min-w-0">
          <h2 className="font-display text-base font-extrabold truncate">{creatorName}</h2>
          <BadgeCheck className="w-4 h-4 text-[#20D5EC] shrink-0" />
          {userProfile?.isVipPartner && (
            <Crown className="w-4 h-4 text-[#FFD700] shrink-0" />
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProfileSection("wallet")}
            className={`min-h-[36px] px-2.5 rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
              profileSection === "wallet"
                ? "bg-[#FFD700] text-black"
                : "bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-[#FFD700]"
            }`}
            aria-label="Open VIP Wallet"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Wallet</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Close Profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Scrollable TikTok Profile Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto">
          {shareToast && (
            <div className="m-3 p-3 rounded-xl bg-emerald-950/90 border border-emerald-400/50 text-xs font-semibold text-emerald-100 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{shareToast}</span>
            </div>
          )}

          {/* Centered TikTok Profile Header Section */}
          <div className="px-4 pt-6 pb-4 flex flex-col items-center text-center space-y-3">
            {/* Circular Avatar with Glowing Gold & Deep Royal Maroon VIP Level Ring */}
            <div className="relative flex flex-col items-center">
              <input
                ref={avatarFileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <div
                className="relative p-[3.5px] rounded-full shadow-[0_0_24px_rgba(255,215,0,0.35),0_0_30px_rgba(128,0,32,0.55)]"
                style={{
                  background: "linear-gradient(135deg, #FFD700 0%, #800020 55%, #4A0012 100%)",
                }}
              >
                <div className="p-[2px] rounded-full bg-black">
                  {editAvatar ? (
                    <img
                      src={editAvatar}
                      alt={creatorName}
                      referrerPolicy="no-referrer"
                      className="w-24 h-24 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-zinc-900 text-white flex items-center justify-center font-display text-3xl font-extrabold">
                      {creatorName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                <span
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-[#FFD700] border border-[#FFD700]/60 whitespace-nowrap shadow-lg"
                  style={{
                    background: "linear-gradient(135deg, #4A0012 0%, #800020 100%)",
                  }}
                >
                  VIP Lvl {userProfile?.isVipPartner ? "40" : "28"}
                </span>
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#FFD700] hover:bg-amber-300 text-black flex items-center justify-center border-2 border-black cursor-pointer shadow"
                  aria-label="Upload profile picture"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* @username & Verified Trust Score */}
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-center gap-1">
                <p className="text-sm font-bold text-white">{creatorHandle}</p>
                <BadgeCheck className="w-4 h-4 text-[#20D5EC]" />
              </div>
              <p className="text-[11px] text-zinc-400">
                {userProfile ? USER_ROLE_LABELS[userProfile.role].label : "TAVIS VIP Creator"} ·{" "}
                {currencyCode}
              </p>
              <div className="flex items-center justify-center gap-1.5 pt-0.5">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[11px] font-extrabold text-emerald-300 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{userProfile?.trustScorePct ?? 99}% Trusted</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-[11px] font-extrabold text-[#FFD700] inline-flex items-center gap-1">
                  <Star className="w-3 h-3 fill-[#FFD700]" />
                  <span>{(userProfile?.ratingStars ?? 4.9).toFixed(1)}</span>
                </span>
              </div>
            </div>

            {/* Centered 3-Column Stats: Following | Followers | Likes */}
            <div className="flex items-center justify-center gap-7 pt-1">
              <button
                type="button"
                onClick={() => onOpenUserList?.("following")}
                className="text-center cursor-pointer hover:opacity-80"
              >
                <span className="font-mono-num text-lg font-extrabold text-white block leading-tight">
                  {formatCompactNumber(followingCount)}
                </span>
                <span className="text-xs text-zinc-400">Following</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenUserList?.("followers")}
                className="text-center cursor-pointer hover:opacity-80"
              >
                <span className="font-mono-num text-lg font-extrabold text-white block leading-tight">
                  {formatCompactNumber(followersCount)}
                </span>
                <span className="text-xs text-zinc-400">Followers</span>
              </button>

              <button
                type="button"
                onClick={() => setProfileSection("liked")}
                className="text-center cursor-pointer hover:opacity-80"
              >
                <span className="font-mono-num text-lg font-extrabold text-white block leading-tight">
                  {formatCompactNumber(totalLikes)}
                </span>
                <span className="text-xs text-zinc-400">Likes</span>
              </button>
            </div>

            {/* Clean Action Buttons Row */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingProfile((prev) => !prev)}
                className="min-h-[40px] px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{editingProfile ? "Cancel" : "Edit profile"}</span>
              </button>

              <button
                type="button"
                onClick={() => setProfileSection("wallet")}
                className="min-h-[40px] px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-[#FFD700]/40 text-[#FFD700] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>VIP Wallet ({formatMoney(totalEarnedUsd, "USD")})</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyReferralLink()}
                className="min-h-[40px] px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{linkCopied ? "Copied!" : "Share profile"}</span>
              </button>

              {!userProfile && onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="min-h-[40px] px-4 py-2 rounded-md bg-[#FE2C55] hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Sign Up</span>
                </button>
              )}

              {!userProfile?.isVipPartner && onOpenVipMembership && (
                <button
                  type="button"
                  onClick={onOpenVipMembership}
                  className="min-h-[40px] px-3.5 py-2 rounded-md bg-[#FFD700] hover:bg-amber-300 text-black text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>Go VIP</span>
                </button>
              )}
            </div>

            {/* Centered Short Bio */}
            <p className="text-xs sm:text-sm text-zinc-300 max-w-md leading-relaxed">
              {ownProfile.bio}
            </p>
          </div>

          {/* Inline Edit Profile Drawer */}
          {editingProfile && (
            <form
              onSubmit={handleSaveProfileEdits}
              className="mx-3 mb-4 p-4 rounded-2xl bg-zinc-900 border border-white/15 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4 text-[#00F2EA]" />
                  <span>Edit Profile &amp; Unique @userID</span>
                </h4>
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-black border border-white/15 text-xs font-bold text-[#00F2EA] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Change Photo</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-xs text-white focus:border-white/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">
                    Unique @userID
                  </label>
                  <input
                    type="text"
                    required
                    value={editHandle}
                    onChange={(e) => setEditHandle(e.target.value)}
                    placeholder="@your_unique_id"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-xs text-[#00F2EA] font-mono-num focus:border-white/40 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Tell the world what you create, trade, or offer..."
                  className="w-full px-3.5 py-2 rounded-xl bg-black border border-white/15 text-xs text-white focus:border-white/40 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-4 py-2 rounded-lg bg-black border border-white/15 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#FE2C55] hover:bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
                >
                  Save Profile
                </button>
              </div>
            </form>
          )}

          {/* TikTok-Style Profile Tabs Bar (All Videos | Private 🔒 | Store / Hub | Saved | Liked + VIP Wallet | Tools | Settings | Founder) */}
          <div className="sticky top-0 z-10 bg-black border-y border-white/10 flex items-center overflow-x-auto no-scrollbar">
            {(
              [
                { id: "videos", label: `All Videos (${publicProfileVideos.length})`, icon: Grid3x3 },
                { id: "private", label: `Private (${privatePosts.length})`, icon: Lock },
                { id: "store", label: `Store / Hub (${storeItems.length})`, icon: ShoppingBag },
                { id: "saved", label: `Saved (${savedPosts.length})`, icon: Bookmark },
                { id: "liked", label: `Liked (${likedPosts.length})`, icon: Heart },
                { id: "wallet", label: ui.vipWallet, icon: Wallet },
                { id: "tools", label: ui.vipTools, icon: Sparkles },
                { id: "settings", label: ui.settingsTab, icon: Settings },
                { id: "founder_admin", label: ui.founderAdminTab, icon: Crown },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = profileSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setProfileSection(tab.id)}
                  className={`relative flex-1 min-w-[82px] py-3 px-2 flex flex-col sm:flex-row items-center justify-center gap-1 text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    active ? "text-white" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {active && <span className="absolute bottom-0 inset-x-3 h-0.5 bg-[#FFD700]" />}
                </button>
              );
            })}
          </div>

          {/* SECTION 1: ALL VIDEOS GRID */}
          {profileSection === "videos" && (
            <div className="space-y-3">
              <div className="px-3 pt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-zinc-400">
                  {publicProfileVideos.length} public video{publicProfileVideos.length === 1 ? "" : "s"} · Tap any video to play
                </span>
                <button
                  type="button"
                  onClick={() => setUploadOpen((prev) => !prev)}
                  className="px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#FF0000]" />
                  <span>{uploadOpen ? "Hide Uploader" : "Quick Upload"}</span>
                </button>
              </div>

              {uploadOpen && (
                <form
                  onSubmit={handlePublish}
                  className="mx-3 p-4 rounded-2xl bg-zinc-900 border border-white/15 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#FFD700]" />
                      <span>Upload Photo / Video to Profile &amp; Feed</span>
                    </h4>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-black border border-white/20 text-xs font-semibold text-[#00F2EA] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Select File</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                    <img
                      src={previewMediaUrl}
                      alt="Preview upload"
                      referrerPolicy="no-referrer"
                      className="w-full h-28 object-cover rounded-xl border border-white/15 bg-black"
                    />
                    <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          required
                          value={uploadTitle}
                          onChange={(e) => setUploadTitle(e.target.value)}
                          placeholder="Headline (e.g. Fresh Shipment Arrived · Direct Factory Rate)"
                          className="w-full px-3 py-2 rounded-lg border border-white/15 bg-black text-xs text-white"
                        />
                      </div>
                      <input
                        type="number"
                        min={1}
                        value={uploadPriceUsd}
                        onChange={(e) => setUploadPriceUsd(Number(e.target.value) || 1)}
                        className="px-3 py-2 rounded-lg border border-white/15 bg-black text-xs text-white font-mono-num"
                        aria-label="Price USD"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={uploadCta}
                          onChange={(e) =>
                            setUploadCta(e.target.value as "Buy Now" | "Hire Now" | "Resell Direct")
                          }
                          className="px-2 py-2 rounded-lg border border-white/15 bg-black text-xs font-semibold text-white"
                        >
                          <option value="Buy Now">Buy Now</option>
                          <option value="Hire Now">Hire Now</option>
                          <option value="Resell Direct">Resell Direct</option>
                        </select>
                        <select
                          value={uploadCategory}
                          onChange={(e) => setUploadCategory(e.target.value as HubCategory)}
                          className="px-2 py-2 rounded-lg border border-white/15 bg-black text-xs font-semibold text-white"
                        >
                          <option value="shopkeepers">Shop</option>
                          <option value="factories">Factory</option>
                          <option value="resellers">Reseller</option>
                          <option value="workers">Worker</option>
                        </select>
                      </div>
                      <select
                        value={uploadContinent}
                        onChange={(e) => setUploadContinent(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-white/15 bg-black text-xs font-semibold text-white"
                      >
                        {CONTINENTS.filter((c) => c !== "All 7 Continents").map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setUploadVisibility((v) => (v === "public" ? "private" : "public"))
                        }
                        className={`px-3 py-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          uploadVisibility === "private"
                            ? "border-amber-400/60 bg-amber-950/40 text-amber-200"
                            : "border-emerald-400/50 bg-emerald-950/30 text-emerald-200"
                        }`}
                      >
                        {uploadVisibility === "private" ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Private (Only Me)</span>
                          </>
                        ) : (
                          <>
                            <Globe className="w-3.5 h-3.5" />
                            <span>Public 🌐</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setUploadCommentsDisabled((d) => !d)}
                        className={`px-3 py-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          uploadCommentsDisabled
                            ? "border-rose-400/60 bg-rose-950/40 text-rose-200"
                            : "border-sky-400/50 bg-sky-950/30 text-sky-200"
                        }`}
                      >
                        {uploadCommentsDisabled ? (
                          <>
                            <MessageCircleOff className="w-3.5 h-3.5" />
                            <span>Comments Off</span>
                          </>
                        ) : (
                          <>
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Comments On</span>
                          </>
                        )}
                      </button>

                      <button
                        type="submit"
                        className="sm:col-span-2 min-h-[38px] px-4 py-2 rounded-lg bg-[#FF0000] hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
                      >
                        Publish Now
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {renderThumbnailGrid(
                publicProfileVideos,
                "Share your first video",
                "Record in the '+' Live Camera Studio or upload a video and it will appear right here.",
                true
              )}
            </div>
          )}

          {/* SECTION 1A-2: OWNER-ONLY PRIVATE VIDEOS (ONLY ME 🔒) */}
          {profileSection === "private" && (
            <div className="space-y-3">
              <div className="px-3 pt-3 flex items-center justify-between gap-2 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Only visible to you · Tap ••• to switch back to Public</span>
                </span>
                <span>{privatePosts.length} private</span>
              </div>
              {renderThumbnailGrid(
                privatePosts,
                "No private videos yet",
                "Set any upload to Private (Only Me 🔒) or switch an existing video from the ••• menu."
              )}
            </div>
          )}

          {/* SECTION 1B: STORE / HUB ITEMS GRID */}
          {profileSection === "store" && (
            <div className="p-3 sm:p-4 pb-12 space-y-3">
              {storeItems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <Store className="w-8 h-8 text-zinc-500 mx-auto" />
                  <p className="text-sm font-bold text-white">No active Store / Hub products yet</p>
                  <p className="text-xs text-zinc-400">
                    Launch an Auto-Cash VIP Store or publish a product video to list items here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {storeItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-zinc-950 border border-white/15 overflow-hidden flex gap-3 p-3 items-center"
                    >
                      <img
                        src={item.imageUrl || LOCAL_ASSETS.vipSaffronLuxury}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 rounded-xl object-cover shrink-0 bg-zinc-900"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <span className="text-[10px] font-bold text-[#FFD700] uppercase tracking-wide">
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
                                onClose();
                                onOpenCommunitySection?.("hub");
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
            </div>
          )}

          {/* SECTION 1C: SAVED / BOOKMARKED VIDEOS GRID */}
          {profileSection === "saved" &&
            renderThumbnailGrid(
              savedPosts,
              "No saved videos yet",
              "Tap Bookmark on any video or use Save Video in the Share menu to build your collection."
            )}

          {/* SECTION 1D: LIKED VIDEOS GRID */}
          {profileSection === "liked" &&
            renderThumbnailGrid(
              likedPosts,
              "No liked videos yet",
              "Tap the Heart icon or double-tap any video in the feed to save your favorites here."
            )}

          {/* SECTION 2: COMPLETE VIP EARNING WALLET (Preserved!) */}
          {profileSection === "wallet" && (
            <div className="p-4 space-y-5 pb-12">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div className="p-5 rounded-3xl bg-zinc-950 border border-[#FFD700]/45 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-400">Live VIP Coins</span>
                    <Coins className="w-4 h-4 text-[#FFD700]" />
                  </div>
                  <p className="font-mono-num text-2xl font-extrabold text-[#FFD700]">
                    {coinBalance.toLocaleString()} Coins
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
                    <span>
                      Value: {formatMoney(coinBalance * 0.01, "USD")} (
                      {formatMoney(coinBalance * 0.01, "IQD")})
                    </span>
                    {onOpenCoinsVault && (
                      <button
                        type="button"
                        onClick={onOpenCoinsVault}
                        className="text-[#00E5FF] font-bold hover:underline cursor-pointer"
                      >
                        Top Up
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-2 p-5 rounded-3xl bg-gradient-to-br from-zinc-950 via-black to-zinc-900 border border-[#FFD700]/55 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-zinc-400 block">
                      Available VIP Cash Balance (USD &amp; IQD)
                    </span>
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-mono-num text-3xl font-extrabold text-white">
                        {formatMoney(totalEarnedUsd, "USD")}
                      </span>
                      <span className="font-mono-num text-lg font-extrabold text-[#00E5FF]">
                        {formatMoney(totalEarnedUsd, "IQD")}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-400 font-semibold">
                      Safe Escrow Balance: {formatMoney(escrowBalanceUsd, currencyCode)} · Instant
                      Payouts Active
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setWithdrawModalOpen(true)}
                    className="min-h-[46px] px-5 py-3 rounded-2xl bg-[#FFD700] hover:bg-amber-300 text-black text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-lg"
                  >
                    <ArrowDownToLine className="w-4 h-4" />
                    <span>Withdraw Earnings</span>
                  </button>
                </div>
              </div>

              {/* Creator Tier & VIP Level Shield Progression Strip */}
              <div className="p-4 sm:p-5 rounded-3xl bg-zinc-950 border border-amber-400/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-amber-400" />
                    <div>
                      <span className="text-xs font-bold text-white uppercase tracking-wider block">
                        Equal Global Creator Monetization · Tier Status
                      </span>
                      <span className="text-xs text-zinc-400">
                        Unified CPM &amp; Live Gift payout rates worldwide across 180+ countries
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-400 text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>VIP Level 28 Shield Active (Auto-Ban Immune)</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  {[
                    { tier: "Bronze", level: "Lvl 1-9", active: false, badge: "Starter" },
                    { tier: "Silver", level: "Lvl 10-19", active: false, badge: "Rising" },
                    { tier: "Gold VIP", level: "Lvl 20-29", active: true, badge: "Current Level" },
                    { tier: "Platinum", level: "Lvl 30-39", active: false, badge: "Leader" },
                    { tier: "Diamond VIP", level: "Lvl 40+", active: false, badge: "Supreme" },
                  ].map((t) => (
                    <div
                      key={t.tier}
                      className={`p-2.5 rounded-2xl border text-center transition-all ${
                        t.active
                          ? "bg-gradient-to-b from-amber-400/20 to-amber-600/10 border-amber-400 text-white shadow-md font-bold"
                          : "bg-black/40 border-white/10 text-zinc-400"
                      }`}
                    >
                      <span className="block text-[11px] font-extrabold">{t.tier}</span>
                      <span className="text-[10px] text-zinc-400 block">{t.level}</span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full inline-block mt-1 ${
                          t.active
                            ? "bg-amber-400 text-black"
                            : "bg-white/10 text-zinc-400"
                        }`}
                      >
                        {t.badge}
                      </span>
                    </div>
                  ))}
                </div>

                {/* 1-Hour Viral Rocket Engine Control Strip */}
                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-zinc-300">
                    <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                      <Rocket className="w-3.5 h-3.5 text-amber-400" />
                      <span>1-Hour Viral Rocket Engine</span>
                    </span>
                    <span className="text-zinc-500">·</span>
                    <span className="text-emerald-400 font-semibold">⚡ 500 Instant Initial Push</span>
                    <span className="text-zinc-500">·</span>
                    <span className="text-sky-300 font-semibold">🚀 6.0x Algorithm Multiplier</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (posts.length > 0) onBoostPost(posts[0]);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm text-xs"
                  >
                    <Rocket className="w-3.5 h-3.5 text-slate-950" />
                    <span>Paid Promote / Boost</span>
                  </button>
                </div>
              </div>

              {/* 4 Separate Earnings Counters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Video Views</span>
                    <Play className="w-3.5 h-3.5 text-[#00E5FF]" />
                  </div>
                  <p className="font-mono-num text-xl font-extrabold text-white">
                    {formatMoney(earningsBreakdown.videoViewsUsd, "USD")}
                  </p>
                  <p className="text-[11px] font-mono-num text-zinc-400">
                    {formatCompactNumber(earningsBreakdown.videoViewsCount)} Views ·{" "}
                    {formatMoney(earningsBreakdown.videoViewsUsd, "IQD")}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Live Gifts</span>
                    <Gift className="w-3.5 h-3.5 text-[#FFD700]" />
                  </div>
                  <p className="font-mono-num text-xl font-extrabold text-[#FFD700]">
                    {formatMoney(earningsBreakdown.liveGiftsUsd, "USD")}
                  </p>
                  <p className="text-[11px] font-mono-num text-zinc-400">
                    60% Creator Share · {formatMoney(earningsBreakdown.liveGiftsUsd, "IQD")}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Global Trade Commissions</span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <p className="font-mono-num text-xl font-extrabold text-emerald-400">
                    {formatMoney(earningsBreakdown.tradeCommissionsUsd, "USD")}
                  </p>
                  <p className="text-[11px] font-mono-num text-zinc-400">
                    Reseller &amp; Escrow · {formatMoney(earningsBreakdown.tradeCommissionsUsd, "IQD")}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Referrals</span>
                    <Users className="w-3.5 h-3.5 text-rose-400" />
                  </div>
                  <p className="font-mono-num text-xl font-extrabold text-[#00E5FF]">
                    {formatMoney(earningsBreakdown.referralsUsd, "USD")}
                  </p>
                  <p className="text-[11px] font-mono-num text-zinc-400">
                    {earningsBreakdown.referralsCount} Invited Friends ·{" "}
                    {formatMoney(earningsBreakdown.referralsUsd, "IQD")}
                  </p>
                </div>
              </div>

              {/* Referral Link */}
              <div className="p-5 rounded-3xl bg-zinc-950 border border-[#00E5FF]/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-extrabold text-white flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-[#FFD700]" />
                      <span>Invite Friends &amp; Earn VIP Referral Bonuses</span>
                    </h4>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Share your unique link — earn instant USD &amp; VIP Coins whenever friends join
                      or trade.
                    </p>
                  </div>
                  <span className="text-xs font-mono-num font-extrabold text-[#FFD700]">
                    Code: {ownProfile.referralCode}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={referralUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-xs font-mono-num text-[#00E5FF] select-all focus:outline-none"
                    aria-label="Your Invite Referral Link"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopyReferralLink()}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                      linkCopied ? "bg-emerald-500 text-black" : "bg-[#FFD700] hover:bg-amber-300 text-black"
                    }`}
                  >
                    {linkCopied ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Invite Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Wallet History */}
              <div className="rounded-3xl bg-zinc-950 border border-white/10 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
                  <h4 className="font-display text-sm font-extrabold text-white">
                    Wallet &amp; Withdrawal Transaction History
                  </h4>
                  <span className="text-[11px] text-zinc-400 font-mono-num">
                    {walletHistory.length} Records
                  </span>
                </div>
                <div className="divide-y divide-white/10 max-h-72 overflow-y-auto">
                  {walletHistory.map((entry) => {
                    const isWithdraw = entry.type === "withdrawal";
                    return (
                      <div
                        key={entry.id}
                        className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{entry.title}</p>
                          <p className="text-[11px] text-zinc-400">
                            {entry.method}
                            {entry.accountMasked ? ` · ${entry.accountMasked}` : ""} ·{" "}
                            {entry.createdAtLabel}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className={`font-mono-num font-extrabold ${
                              isWithdraw ? "text-amber-400" : "text-emerald-400"
                            }`}
                          >
                            {isWithdraw ? "-" : "+"}
                            {formatMoney(entry.amountUsd, "USD")}
                          </p>
                          <p className="text-[10px] font-mono-num text-zinc-400">
                            {formatMoney(entry.amountUsd, "IQD")} · {entry.status}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: EXISTING VIP 5-IN-1 SUPER-APP TOOLS */}
          {profileSection === "tools" && (
            <div className="p-4 pb-12">
              <div className="p-4 sm:p-5 rounded-3xl bg-zinc-950 text-white border border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FFD700]" />
                    <h4 className="font-display text-sm font-extrabold">
                      Zero-Friction AI Super-App Systems (1-Tap Access)
                    </h4>
                    <button
                      type="button"
                      onClick={() => onStartCall?.(false, creatorName)}
                      className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Audio Call</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCall?.(true, "Skilled Worker · Live Video Interview")}
                      className="px-2.5 py-1 rounded-xl bg-[#00E5FF] hover:bg-cyan-300 text-black text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Video Interview</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCommunitySection?.("voice_ai");
                    }}
                    className="p-3 rounded-2xl bg-black border border-[#00E5FF]/35 hover:border-[#00E5FF] text-left space-y-1.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-1.5 text-[#00E5FF] text-xs font-extrabold">
                      <Mic className="w-4 h-4" />
                      <Camera className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-bold text-white leading-tight">
                      Voice &amp; Camera AI Deal Maker
                    </p>
                    <p className="text-[10px] text-zinc-400">Zero-typing search &amp; photo match</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCommunitySection?.("hub");
                    }}
                    className="p-3 rounded-2xl bg-black border border-white/15 hover:border-[#FFD700] text-left space-y-1.5 cursor-pointer transition-colors"
                  >
                    <Store className="w-4 h-4 text-[#FFD700]" />
                    <p className="text-xs font-bold text-white leading-tight">
                      Global Market &amp; Labor Hub
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      Factories, resellers, shops &amp; workers
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCommunitySection?.("translate");
                    }}
                    className="p-3 rounded-2xl bg-black border border-white/15 hover:border-[#FFD700] text-left space-y-1.5 cursor-pointer transition-colors"
                  >
                    <Languages className="w-4 h-4 text-[#FFD700]" />
                    <p className="text-xs font-bold text-white leading-tight">
                      Cross-Border Auto-Translation
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      Arabic, Urdu, English, Chinese, Russian
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCommunitySection?.("calculator");
                    }}
                    className="p-3 rounded-2xl bg-black border border-white/15 hover:border-[#00E5FF] text-left space-y-1.5 cursor-pointer transition-colors"
                  >
                    <Calculator className="w-4 h-4 text-[#00E5FF]" />
                    <p className="text-xs font-bold text-white leading-tight">
                      3-Sec Price &amp; Wage Calculator
                    </p>
                    <p className="text-[10px] text-zinc-400">Door-to-door DDP &amp; income math</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWallet?.();
                    }}
                    className="p-3 rounded-2xl bg-black border border-emerald-400/40 hover:border-emerald-400 text-left space-y-1.5 cursor-pointer transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <p className="text-xs font-bold text-white leading-tight">
                      Safe Escrow ({formatMoney(escrowBalanceUsd, currencyCode)})
                    </p>
                    <p className="text-[10px] text-emerald-400">Zero-scam milestone protection</p>
                  </button>

                  {onOpenExpressRiders && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenExpressRiders();
                      }}
                      className="p-3 rounded-2xl bg-black border border-amber-400/40 hover:border-amber-400 text-left space-y-1.5 cursor-pointer transition-colors"
                    >
                      <Bike className="w-4 h-4 text-[#FFD700]" />
                      <p className="text-xs font-bold text-white leading-tight">
                        TAVIS Express Riders
                      </p>
                      <p className="text-[10px] text-amber-300">
                        Najaf · Baghdad · Lahore · Karachi
                      </p>
                    </button>
                  )}

                  {onOpenVipMap && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVipMap();
                      }}
                      className="p-3 rounded-2xl bg-black border border-[#FFD700]/50 hover:border-[#FFD700] text-left space-y-1.5 cursor-pointer transition-colors"
                    >
                      <Compass className="w-4 h-4 text-[#FFD700]" />
                      <p className="text-xs font-bold text-white leading-tight">
                        VIP Talking Map &amp; Safety
                      </p>
                      <p className="text-[10px] text-amber-300">
                        180+ Languages · Streets &amp; SOS Co-Pilot
                      </p>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: LANGUAGE, CURRENCY & PWA INSTALL */}
          {profileSection === "settings" && (
            <div className="p-4 space-y-4 pb-12">
              <PWAInstallBanner variant="card" label={ui.installApp} />

              <div className="p-5 rounded-3xl bg-zinc-950 border border-white/15 space-y-4">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-[#00E5FF]" />
                  <div>
                    <h4 className="font-display text-sm sm:text-base font-extrabold text-white">
                      {ui.languageAndCurrency}
                    </h4>
                    <p className="text-xs text-zinc-400">
                      Active layout:{" "}
                      <strong className="text-[#FFD700]">
                        {isRtlLanguage(targetLanguage)
                          ? "RTL (Right-to-Left)"
                          : "LTR (Left-to-Right)"}
                      </strong>{" "}
                      · {targetLanguage} · {currencyCode}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10 space-y-3">
                    <label className="text-xs font-extrabold text-[#FFD700] block">
                      {ui.selectLanguage}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {QUICK_LANGUAGE_OPTIONS.map((opt) => {
                        const active = targetLanguage.toLowerCase().includes(opt.id.toLowerCase());
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeLanguage?.(opt.id)}
                            className={`min-h-[46px] px-2 py-2 rounded-xl border text-center cursor-pointer transition-colors ${
                              active
                                ? "bg-[#FFD700] text-black border-[#FFD700] font-extrabold"
                                : "bg-black hover:bg-zinc-800 text-white border-white/15 font-bold"
                            }`}
                          >
                            <span className="text-xs block">{opt.nativeLabel}</span>
                            <span className="text-[10px] opacity-75 block uppercase">{opt.dir}</span>
                          </button>
                        );
                      })}
                    </div>

                    <select
                      aria-label="Full Global Languages"
                      value={targetLanguage}
                      onChange={(e) => onChangeLanguage?.(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-black border border-white/20 text-xs text-white focus:border-[#FFD700] focus:outline-none"
                    >
                      {GLOBAL_LANGUAGES.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10 space-y-3">
                    <label className="text-xs font-extrabold text-[#00E5FF] block">
                      {ui.selectCurrency}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {QUICK_CURRENCY_OPTIONS.map((cur) => {
                        const active = currencyCode === cur.code;
                        return (
                          <button
                            key={cur.code}
                            type="button"
                            onClick={() => onChangeCurrency?.(cur.code)}
                            className={`min-h-[46px] px-2 py-2 rounded-xl border text-center cursor-pointer transition-colors ${
                              active
                                ? "bg-[#00E5FF] text-black border-[#00E5FF] font-extrabold"
                                : "bg-black hover:bg-zinc-800 text-white border-white/15 font-bold"
                            }`}
                          >
                            <span className="text-xs font-mono-num block">{cur.label}</span>
                            <span className="text-[10px] opacity-75 block truncate">{cur.hint}</span>
                          </button>
                        );
                      })}
                    </div>

                    <select
                      aria-label="Full Global Currencies"
                      value={currencyCode}
                      onChange={(e) => onChangeCurrency?.(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-black border border-white/20 text-xs font-mono-num text-white focus:border-[#00E5FF] focus:outline-none"
                    >
                      {WORLD_CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} · {c.countryHint}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: FOUNDER ADMIN CONTROL PANEL */}
          {profileSection === "founder_admin" && (
            <div className="p-4 pb-12">
              <FounderAdminInlinePanel
                currencyCode={currencyCode}
                targetLanguage={targetLanguage}
                activeBroadcast={activeBroadcast}
                localVideosCount={posts.length}
                localEscrowBalanceUsd={escrowBalanceUsd}
                onBroadcastAnnouncement={(msg) => onBroadcastAnnouncement?.(msg)}
                onWithdrawalDecisionSynced={onWithdrawalDecisionSynced}
                onOpenFullFounderPortal={onOpenFounderPortal}
              />
            </div>
          )}
        </div>
      </div>

      {/* Withdraw Earnings Modal */}
      <WithdrawEarningsModal
        isOpen={withdrawModalOpen}
        availableUsd={totalEarnedUsd}
        onClose={() => setWithdrawModalOpen(false)}
        onConfirmWithdraw={(payload) => {
          onWithdrawEarnings(payload);
          setShareToast(
            `${formatMoney(payload.amountUsd, "USD")} withdrawal submitted via ${payload.method}!`
          );
          window.setTimeout(() => setShareToast(null), 3200);
        }}
      />

      {/* Full-Screen Swipeable Profile Video Player */}
      <ProfileVideoPlayerModal
        isOpen={playerState.open}
        videos={playerState.list.map((item) => posts.find((p) => p.id === item.id) || item)}
        initialVideoId={playerState.videoId}
        isOwnProfile={true}
        likedVideoIds={likedVideoIds}
        savedVideoIds={savedVideoIds}
        onClose={() => setPlayerState({ open: false, videoId: null, list: [] })}
        onToggleLike={onToggleLikeVideo}
        onToggleSave={onToggleSaveVideo}
        onUpdatePost={onUpdatePost}
        onBoostPost={(post) => {
          onBoostPost(post);
        }}
      />

      {/* Owner Video Options Menu (••• Privacy Public/Private & Comments On/Off) */}
      {(() => {
        const activeOptPost = optionsPostId
          ? posts.find((p) => p.id === optionsPostId) || null
          : null;
        if (!activeOptPost) return null;
        return (
          <div className="fixed inset-0 z-[75] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-zinc-950 border border-white/15 text-white rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <h3 className="font-display text-sm font-extrabold truncate pr-3">
                  Video Options · {activeOptPost.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setOptionsPostId(null)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
                  aria-label="Close video options"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextVis =
                    activeOptPost.visibility === "private" ? "public" : "private";
                  onUpdatePost?.(activeOptPost.id, { visibility: nextVis });
                }}
                className="w-full p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {activeOptPost.visibility === "private" ? (
                    <Lock className="w-4 h-4 text-amber-300" />
                  ) : (
                    <Globe className="w-4 h-4 text-emerald-400" />
                  )}
                  <span>
                    Visibility:{" "}
                    {activeOptPost.visibility === "private"
                      ? "Private (Only Me 🔒)"
                      : "Public 🌐"}
                  </span>
                </span>
                <span className="px-2.5 py-1 rounded bg-white/10 text-[11px]">
                  Make {activeOptPost.visibility === "private" ? "Public" : "Private"}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdatePost?.(activeOptPost.id, {
                    commentsDisabled: !activeOptPost.commentsDisabled,
                  })
                }
                className="w-full p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {activeOptPost.commentsDisabled ? (
                    <MessageCircleOff className="w-4 h-4 text-rose-400" />
                  ) : (
                    <MessageCircle className="w-4 h-4 text-sky-400" />
                  )}
                  <span>
                    Comments:{" "}
                    {activeOptPost.commentsDisabled ? "Turned Off" : "Turned On"}
                  </span>
                </span>
                <span className="px-2.5 py-1 rounded bg-white/10 text-[11px]">
                  Turn {activeOptPost.commentsDisabled ? "On" : "Off"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const list =
                    profileSection === "private" ? privatePosts : publicProfileVideos;
                  setOptionsPostId(null);
                  setPlayerState({
                    open: true,
                    videoId: activeOptPost.id,
                    list: list.length > 0 ? list : [activeOptPost],
                  });
                }}
                className="w-full p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Play className="w-4 h-4 text-white fill-white" />
                  <span>Play Full Screen</span>
                </span>
                <span>Open</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOptionsPostId(null);
                  onBoostPost(activeOptPost);
                }}
                className="w-full p-3.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-[#FFD700]/30 flex items-center justify-between text-xs font-bold text-[#FFD700] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Rocket className="w-4 h-4" />
                  <span>Boost Video Reach</span>
                </span>
                <span>Ads Manager</span>
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
