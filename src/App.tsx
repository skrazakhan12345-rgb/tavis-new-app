import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  BookOpen,
  Compass,
  Megaphone,
  MessageSquare,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Store,
  UserCircle2,
  CheckCircle2,
  Crown,
  WifiOff,
} from "lucide-react";
import {
  auth,
  db,
  FOUNDER_OWNER_EMAIL,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  testFirestoreConnection,
  uploadMediaToFirebaseStorage,
} from "./firebase";
import { detectDefaultCurrency, formatMoney } from "./data/currencies";
import {
  BoostTierOption,
  CoinEconomyConfig,
  CoinPack,
  computeGiftSplit,
  DEFAULT_COIN_ECONOMY,
  LuxuryGift,
} from "./data/tavisCoins";
import {
  EscrowTransaction,
  FactoryListing,
  HubCategory,
  INITIAL_AD_CAMPAIGNS,
  INITIAL_FACTORIES,
  INITIAL_TRANSACTIONS,
  INITIAL_VIDEO_POSTS,
  INITIAL_VIP_STORES,
  INITIAL_WORKERS,
  LiveStreamItem,
  VideoPost,
  WorkerProfile,
} from "./data/tavisData";
import {
  AdCampaign,
  ConnectedPaymentMethod,
  DeliveryRequestItem,
  ExpressRiderProfile,
  FounderPayoutConfig,
  MapLandmarkItem,
  SafetySosAlertItem,
  UserProfile,
  UserRole,
  VipStorefront,
} from "./types/user";
import { GLOBAL_QUICK_CITIES, SEEDED_GLOBAL_LANDMARKS } from "./data/mapGuidanceData";
import { AiSearchResult, MainTab, TopBarAndSearch } from "./components/TopBarAndSearch";
import { FeedScopeTab, WatchAndExplore } from "./components/WatchAndExplore";
import type { CommunityFocusSection } from "./components/CommunitySuperHub";
import { TavisLiveView, type GiftRecipientTarget } from "./components/TavisLiveView";
import { TradeWorkHub } from "./components/TradeWorkHub";
import { EscrowCheckoutModal, EscrowTargetItem } from "./components/EscrowCheckoutModal";
import { BottomMobileNav, BottomNavKey } from "./components/BottomMobileNav";
import { CallingModal } from "./components/CallingModal";
import type { FounderLiveStats } from "./components/FounderPortalModal";
import type { ComplianceSection } from "./components/LegalComplianceModal";

import { INITIAL_LIBRARY_BOOKS, LibraryBook } from "./data/tavisLibrary";
import { DEFAULT_TAVIS_MODULES, TavisModuleSpec } from "./data/tavisModules";
import {
  getAllOfflineBooks,
  removeOfflineBook,
  saveBookOffline,
  useOnlineStatus,
} from "./utils/offlineLibrary";
import { detectUserGeoLocale, inferBudgetTier } from "./utils/geoMatching";
import {
  buildAllKnownCreators,
  CreatorPublicProfile,
  INITIAL_WALLET_HISTORY,
  normalizeHandle,
  resolveCreatorProfile,
  WalletEarningsBreakdown,
  WalletHistoryEntry,
} from "./data/creatorDirectory";
import type { EditableOwnProfile } from "./components/ProfileGalleryModal";
import type { EmailAuthPayload } from "./components/AuthRoleModal";
import type { AdminWithdrawalRecord } from "./components/FounderAdminInlinePanel";
import type { UserListTab } from "./components/UserListDiscoveryModal";
import type { WithdrawMethodId } from "./components/WithdrawEarningsModal";
import { getHtmlLangCode, isRtlLanguage } from "./data/i18n";

const FounderPortalModal = lazy(() =>
  import("./components/FounderPortalModal").then((m) => ({ default: m.FounderPortalModal }))
);
const VipStoreLauncherModal = lazy(() =>
  import("./components/VipStoreLauncherModal").then((m) => ({
    default: m.VipStoreLauncherModal,
  }))
);
const TavisAdsManagerModal = lazy(() =>
  import("./components/TavisAdsManagerModal").then((m) => ({
    default: m.TavisAdsManagerModal,
  }))
);
const WalletEscrowModal = lazy(() =>
  import("./components/WalletEscrowModal").then((m) => ({ default: m.WalletEscrowModal }))
);
const AuthRoleModal = lazy(() =>
  import("./components/AuthRoleModal").then((m) => ({ default: m.AuthRoleModal }))
);
const TavisCoinsModal = lazy(() =>
  import("./components/TavisCoinsModal").then((m) => ({ default: m.TavisCoinsModal }))
);
const AuraNegotiatorModal = lazy(() =>
  import("./components/AuraNegotiatorModal").then((m) => ({ default: m.AuraNegotiatorModal }))
);
const LegalComplianceModal = lazy(() =>
  import("./components/LegalComplianceModal").then((m) => ({ default: m.LegalComplianceModal }))
);
const GlobalLibraryModal = lazy(() =>
  import("./components/GlobalLibraryModal").then((m) => ({ default: m.GlobalLibraryModal }))
);
const ProfileGalleryModal = lazy(() =>
  import("./components/ProfileGalleryModal").then((m) => ({ default: m.ProfileGalleryModal }))
);
const DirectInboxCallsModal = lazy(() =>
  import("./components/DirectInboxCallsModal").then((m) => ({ default: m.DirectInboxCallsModal }))
);
const VipPartnerMembershipModal = lazy(() =>
  import("./components/VipPartnerMembershipModal").then((m) => ({
    default: m.VipPartnerMembershipModal,
  }))
);
const CreatorStudioModal = lazy(() =>
  import("./components/CreatorStudioModal").then((m) => ({
    default: m.CreatorStudioModal,
  }))
);
const PublicCreatorProfileModal = lazy(() =>
  import("./components/PublicCreatorProfileModal").then((m) => ({
    default: m.PublicCreatorProfileModal,
  }))
);
const UserListDiscoveryModal = lazy(() =>
  import("./components/UserListDiscoveryModal").then((m) => ({
    default: m.UserListDiscoveryModal,
  }))
);

import type {
  VerificationResultPayload,
  VerificationTierMode,
} from "./components/TwoTierVerificationModal";

const TwoTierVerificationModal = lazy(() =>
  import("./components/TwoTierVerificationModal").then((m) => ({
    default: m.TwoTierVerificationModal,
  }))
);
const VoiceAssistantModal = lazy(() =>
  import("./components/VoiceAssistantModal").then((m) => ({
    default: m.VoiceAssistantModal,
  }))
);
const ExpressRidersModal = lazy(() =>
  import("./components/ExpressRidersModal").then((m) => ({
    default: m.ExpressRidersModal,
  }))
);
const VipTalkingMapModal = lazy(() =>
  import("./components/VipTalkingMapModal").then((m) => ({
    default: m.VipTalkingMapModal,
  }))
);
import type { VoiceAssistantCommandResult } from "./components/VoiceAssistantModal";
import type { VipMapDestinationTarget } from "./components/VipTalkingMapModal";

const OWN_PROFILE_STORAGE_KEY = "tavis_own_profile_v1";
const VERIFICATION_STORAGE_KEY = "tavis_verification_v1";
const FOLLOWED_HANDLES_STORAGE_KEY = "tavis_followed_handles_v1";
const WALLET_BREAKDOWN_STORAGE_KEY = "tavis_wallet_breakdown_v1";
const WALLET_HISTORY_STORAGE_KEY = "tavis_wallet_history_v1";
const LOCAL_USER_STORAGE_KEY = "tavis_local_user_v1";
const SAVED_VIDEOS_STORAGE_KEY = "tavis_saved_videos_v1";
const LIKED_VIDEOS_STORAGE_KEY = "tavis_liked_videos_v1";
const RIDER_PROFILE_STORAGE_KEY = "tavis_rider_profile_v1";
const DELIVERY_REQUESTS_STORAGE_KEY = "tavis_delivery_requests_v1";
const MAP_LANDMARKS_STORAGE_KEY = "tavis_map_landmarks_v1";
const SOS_ALERTS_STORAGE_KEY = "tavis_sos_alerts_v1";

const INITIAL_DELIVERY_REQUESTS: DeliveryRequestItem[] = [
  {
    id: "del_najaf_1",
    storeName: "Al-Noor Najaf Electronics",
    productTitle: "SunVolt 20000mAh Solar Power Kit",
    city: "Najaf",
    pickupArea: "Al-Sadr Market, Najaf",
    dropoffArea: "Al-Amir District, Najaf",
    feeUsd: 4.5,
    status: "open",
    createdAtLabel: "2 mins ago",
  },
  {
    id: "del_baghdad_1",
    storeName: "Tigris Artisan Trade",
    productTitle: "Aura Premium Saffron 3-Tin Gift Box",
    city: "Baghdad",
    pickupArea: "Karrada Inside, Baghdad",
    dropoffArea: "Mansour 14th Street, Baghdad",
    feeUsd: 5.0,
    status: "open",
    createdAtLabel: "5 mins ago",
  },
  {
    id: "del_lahore_1",
    storeName: "Anarkali Leather Direct",
    productTitle: "Export Moto Leather Jacket",
    city: "Lahore",
    pickupArea: "Liberty Market, Gulberg III",
    dropoffArea: "DHA Phase 5, Lahore",
    feeUsd: 4.0,
    status: "open",
    createdAtLabel: "Just now",
  },
  {
    id: "del_karachi_1",
    storeName: "Karachi Solar & Tech Hub",
    productTitle: "Hybrid Home Inverter Kit",
    city: "Karachi",
    pickupArea: "Saddar Regal Electronics",
    dropoffArea: "Clifton Block 4, Karachi",
    feeUsd: 6.0,
    status: "open",
    createdAtLabel: "8 mins ago",
  },
];

function loadJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getOrCreateOwnProfile(): EditableOwnProfile {
  const defaultCode = `TAVIS${Math.floor(1000 + Math.random() * 9000)}`;
  const fallback: EditableOwnProfile = {
    handle: "@tavis_vip",
    displayName: "TAVIS VIP Member",
    bio: "Verified Global Creator & VIP Trade Partner on TAVIS. Open for brand drops & direct deals.",
    avatarUrl: "",
    referralCode: defaultCode,
  };
  const loaded = loadJsonStorage<Partial<EditableOwnProfile>>(OWN_PROFILE_STORAGE_KEY, {});
  return {
    handle: loaded.handle ? normalizeHandle(loaded.handle) : fallback.handle,
    displayName: loaded.displayName || fallback.displayName,
    bio: loaded.bio !== undefined ? loaded.bio : fallback.bio,
    avatarUrl: loaded.avatarUrl || "",
    referralCode: loaded.referralCode || defaultCode,
  };
}

const DEFAULT_FOUNDER_PAYOUT: FounderPayoutConfig = {
  founderName: "Shakeel Raza",
  payoutBankName: "TAVIS Sovereign Global Settlement Bank",
  payoutIbanMasked: "IBAN •••• •••• 7750",
  payoutCurrency: "USD",
  payoutRoutingMethod: "SWIFT International Wire",
};

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>("explore");
  const [feedScope, setFeedScope] = useState<FeedScopeTab>("for_you");
  const [communityFocus, setCommunityFocus] = useState<CommunityFocusSection>("all");
  const [tradeInitialCategory, setTradeInitialCategory] = useState<
    HubCategory | "vip_stores" | undefined
  >(undefined);
  const geoLocale = useMemo(() => detectUserGeoLocale(), []);
  const [targetLanguage, setTargetLanguage] = useState<string>(() => {
    const saved = loadJsonStorage<string>("tavis_ui_language_v1", "");
    return saved || geoLocale.language;
  });
  const [currencyCode, setCurrencyCode] = useState<string>(() => {
    const saved = loadJsonStorage<string>("tavis_ui_currency_v1", "");
    return saved || detectDefaultCurrency();
  });
  const [lowDataMode, setLowDataMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Firebase Auth & Cloud + Public Local State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() =>
    loadJsonStorage<UserProfile | null>(LOCAL_USER_STORAGE_KEY, null)
  );
  const [ownProfile, setOwnProfile] = useState<EditableOwnProfile>(() => getOrCreateOwnProfile());
  const [followedHandles, setFollowedHandles] = useState<Record<string, boolean>>(() =>
    loadJsonStorage<Record<string, boolean>>(FOLLOWED_HANDLES_STORAGE_KEY, {
      "@alnoortex_pk": true,
      "@akira_futuretech": true,
      "@alpine_nomad": true,
      "@milano_runway": true,
      "@samarkand_silk": true,
    })
  );
  const [savedVideoIds, setSavedVideoIds] = useState<Record<string, boolean>>(() =>
    loadJsonStorage<Record<string, boolean>>(SAVED_VIDEOS_STORAGE_KEY, {})
  );
  const [likedVideoIds, setLikedVideoIds] = useState<Record<string, boolean>>(() =>
    loadJsonStorage<Record<string, boolean>>(LIKED_VIDEOS_STORAGE_KEY, {})
  );
  const [earningsBreakdown, setEarningsBreakdown] = useState<WalletEarningsBreakdown>(() =>
    loadJsonStorage<WalletEarningsBreakdown>(WALLET_BREAKDOWN_STORAGE_KEY, {
      videoViewsUsd: 420.4,
      videoViewsCount: 2480000,
      liveGiftsUsd: 342.6,
      tradeCommissionsUsd: 398.0,
      referralsUsd: 119.0,
      referralsCount: 12,
    })
  );
  const [walletHistory, setWalletHistory] = useState<WalletHistoryEntry[]>(() =>
    loadJsonStorage<WalletHistoryEntry[]>(WALLET_HISTORY_STORAGE_KEY, INITIAL_WALLET_HISTORY)
  );
  const [dynamicSourcePosts, setDynamicSourcePosts] = useState<VideoPost[]>([]);

  // Core Marketplace & Commerce State
  const [videoPosts, setVideoPosts] = useState<VideoPost[]>(INITIAL_VIDEO_POSTS);

  // Load real user video posts from Firestore on mount (public posts first)
  useEffect(() => {
    let cancelled = false;
    async function fetchVideoPostsFromFirestore() {
      if (!isFirebaseConfigured) return;
      try {
        const snap = await getDocs(
          query(collection(db, "video_posts"), where("visibility", "==", "public"), limit(50))
        );
        if (!cancelled && !snap.empty) {
          const loaded = snap.docs.map((d) => d.data() as VideoPost);
          if (loaded.length > 0) {
            setVideoPosts(loaded);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, "video_posts");
      }
    }
    void fetchVideoPostsFromFirestore();
    return () => {
      cancelled = true;
    };
  }, []);
  const [workers] = useState<WorkerProfile[]>(INITIAL_WORKERS);
  const [factories, setFactories] = useState<FactoryListing[]>(INITIAL_FACTORIES);
  const [vipStores, setVipStores] = useState<VipStorefront[]>(INITIAL_VIP_STORES);
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>(INITIAL_AD_CAMPAIGNS);
  const [transactions, setTransactions] = useState<EscrowTransaction[]>(INITIAL_TRANSACTIONS);
  const [paymentMethods, setPaymentMethods] = useState<ConnectedPaymentMethod[]>([
    {
      id: "pm_default",
      provider: "Apple Pay / Google Pay",
      labelMasked: "Biometric 1-Tap Enabled",
      currency: "USD",
      addedAt: "Active",
    },
  ]);

  // Wallet & Coins Vault State
  const [escrowBalanceUsd, setEscrowBalanceUsd] = useState(420);
  const [totalEarnedUsd, setTotalEarnedUsd] = useState(1280);
  const [coinBalance, setCoinBalance] = useState(1850);
  const [spinTickets, setSpinTickets] = useState(3);
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);

  // Founder Config & Master Live Stats
  const [activeBroadcast, setActiveBroadcast] = useState<string | null>(
    "TAVIS 2050 Super-App Active Across 7 Continents: 5% Safe Escrow, Auto-Cash VIP Stores & 3-in-1 Ads Live."
  );
  const [founderPayout, setFounderPayout] = useState<FounderPayoutConfig>(DEFAULT_FOUNDER_PAYOUT);
  const [coinEconomy, setCoinEconomy] = useState<CoinEconomyConfig>(DEFAULT_COIN_ECONOMY);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [founderLiveStats, setFounderLiveStats] = useState<FounderLiveStats>({
    usersCount: 1420,
    txCount: 2,
    escrowVolumeUsd: 395,
    commissionRevenueUsd: 19.75,
    founderCoinRevenueUsd: 28.5,
    coinTxCount: 4,
    founderAdRevenueUsd: 78,
    adTxCount: 2,
    founderVipRevenueUsd: 59.97,
    vipMembersCount: 3,
    loading: false,
  });

  // Next-Generation Perpetual State: Global Library, Offline Vault & Modular Engine
  const [libraryBooks, setLibraryBooks] = useState<LibraryBook[]>(INITIAL_LIBRARY_BOOKS);
  const [offlineBooks, setOfflineBooks] = useState<LibraryBook[]>([]);
  const [modules, setModules] = useState<TavisModuleSpec[]>(DEFAULT_TAVIS_MODULES);
  const isOnline = useOnlineStatus();

  // Modals State
  const [escrowTarget, setEscrowTarget] = useState<EscrowTargetItem | null>(null);
  const [auraTarget, setAuraTarget] = useState<{
    title: string;
    sellerName: string;
    priceUsd: number;
  } | null>(null);
  const [founderPortalOpen, setFounderPortalOpen] = useState(false);
  const [storeLauncherOpen, setStoreLauncherOpen] = useState(false);
  const [vipPartnerModalOpen, setVipPartnerModalOpen] = useState(false);
  const [adsManagerState, setAdsManagerState] = useState<{
    open: boolean;
    mode: "organic" | "boost" | "paid_ad";
    targetTitle?: string;
  }>({ open: false, mode: "boost" });
  const [walletOpen, setWalletOpen] = useState(false);
  const [coinsOpen, setCoinsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [profileGalleryOpen, setProfileGalleryOpen] = useState(false);
  const [creatorStudioOpen, setCreatorStudioOpen] = useState(false);
  const [inboxCallsOpen, setInboxCallsOpen] = useState(false);
  const [inboxUnreadCount, setInboxUnreadCount] = useState(3);
  const [activeCreatorModal, setActiveCreatorModal] = useState<CreatorPublicProfile | null>(null);
  const [userListModal, setUserListModal] = useState<{
    open: boolean;
    tab: UserListTab;
    subjectName?: string;
  }>({ open: false, tab: "friends" });
  const [inboxTarget, setInboxTarget] = useState<{
    roomId?: string;
    partner?: { name: string; handle: string; role: string; language: string } | null;
  }>({});
  const marketTier = useMemo(
    () => inferBudgetTier(userProfile?.role, userProfile?.isVipPartner),
    [userProfile?.role, userProfile?.isVipPartner]
  );
  const [callingState, setCallingState] = useState<{
    open: boolean;
    isVideo: boolean;
    peerName: string;
  }>({ open: false, isVideo: false, peerName: "TAVIS VIP Partner" });
  const [legalState, setLegalState] = useState<{ open: boolean; section: ComplianceSection }>({
    open: false,
    section: "privacy",
  });
  const [verificationState, setVerificationState] = useState<{
    part1Verified: boolean;
    part2Verified: boolean;
    legalFullName?: string;
    shopCompanyName?: string;
  }>(() =>
    loadJsonStorage(VERIFICATION_STORAGE_KEY, {
      part1Verified: false,
      part2Verified: false,
    })
  );
  const [verificationModal, setVerificationModal] = useState<{
    open: boolean;
    tier: VerificationTierMode;
    reasonLabel?: string;
    onSuccess?: (() => void) | null;
  }>({ open: false, tier: "part1_social", onSuccess: null });
  const [voiceAssistantOpen, setVoiceAssistantOpen] = useState(false);
  const [expressRidersOpen, setExpressRidersOpen] = useState(false);
  const [vipMapOpen, setVipMapOpen] = useState(false);
  const [vipMapDestination, setVipMapDestination] = useState<VipMapDestinationTarget | null>(null);
  const [mapQuotaBanner, setMapQuotaBanner] = useState(false);
  const [mapLandmarks, setMapLandmarks] = useState<MapLandmarkItem[]>(() =>
    loadJsonStorage<MapLandmarkItem[]>(MAP_LANDMARKS_STORAGE_KEY, SEEDED_GLOBAL_LANDMARKS)
  );
  const [, setSosAlerts] = useState<SafetySosAlertItem[]>(() =>
    loadJsonStorage<SafetySosAlertItem[]>(SOS_ALERTS_STORAGE_KEY, [])
  );
  const [riderProfile, setRiderProfile] = useState<ExpressRiderProfile | null>(() =>
    loadJsonStorage<ExpressRiderProfile | null>(RIDER_PROFILE_STORAGE_KEY, null)
  );
  const [deliveryRequests, setDeliveryRequests] = useState<DeliveryRequestItem[]>(() =>
    loadJsonStorage<DeliveryRequestItem[]>(DELIVERY_REQUESTS_STORAGE_KEY, INITIAL_DELIVERY_REQUESTS)
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 4200);
  }, []);

  const openInboxModal = useCallback(() => {
    setInboxUnreadCount(0);
    setInboxCallsOpen(true);
  }, []);

  const openCallingScreen = useCallback((isVideo: boolean, peerName: string) => {
    setCallingState({
      open: true,
      isVideo,
      peerName: peerName || "TAVIS VIP Partner",
    });
  }, []);

  const isFounderSignedIn = Boolean(
    authUser?.emailVerified && authUser.email === FOUNDER_OWNER_EMAIL
  );
  const effectivePart1Verified = isFounderSignedIn || verificationState.part1Verified || Boolean(userProfile?.part1Verified);
  const effectivePart2Verified = isFounderSignedIn || verificationState.part2Verified || Boolean(userProfile?.part2Verified);

  const openVerificationFlow = useCallback(
    (tier: VerificationTierMode, reasonLabel?: string, onSuccess?: () => void) => {
      if (tier === "part1_social" && effectivePart1Verified) {
        onSuccess?.();
        return;
      }
      if (tier === "part2_business" && effectivePart2Verified) {
        onSuccess?.();
        return;
      }
      setVerificationModal({
        open: true,
        tier,
        reasonLabel,
        onSuccess: onSuccess || null,
      });
    },
    [effectivePart1Verified, effectivePart2Verified]
  );

  const handleOpenEscrowGuarded = useCallback(
    (item: EscrowTargetItem) => {
      const qty = Math.max(1, item.defaultQty || 1);
      const totalVal = item.unitPriceUsd * qty;
      const isHireOrBulk =
        /hire/i.test(item.ctaLabel || "") ||
        /hire/i.test(item.title) ||
        qty >= 10 ||
        totalVal >= 500;
      if (isHireOrBulk && !effectivePart2Verified) {
        openVerificationFlow(
          "part2_business",
          "Part 2 Legal Verification required for hiring workers or bulk factory container orders",
          () => setEscrowTarget(item)
        );
        return;
      }
      // Regular ad/product buyers get 5-second zero-friction checkout with zero login/ID gate
      setEscrowTarget(item);
    },
    [effectivePart2Verified, openVerificationFlow]
  );

  const ownFollowersCount = isFounderSignedIn
    ? 14280
    : userProfile?.isVipPartner
    ? 1240
    : 420;
  const isAccountFrozen = userProfile?.accountStatus === "frozen";
  const isAccountBanned = userProfile?.accountStatus === "banned";

  // Remove branded #tavis-splash overlay cleanly after React mounts
  useEffect(() => {
    const splash = document.getElementById("tavis-splash");
    if (!splash) return;
    splash.classList.add("tavis-splash-hide");
    const t = window.setTimeout(() => splash.remove(), 380);
    return () => window.clearTimeout(t);
  }, []);

  // Apply RTL/LTR layout direction and persist language + currency selection
  useEffect(() => {
    const rtl = isRtlLanguage(targetLanguage);
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.documentElement.lang = getHtmlLangCode(targetLanguage);
    try {
      window.localStorage.setItem("tavis_ui_language_v1", JSON.stringify(targetLanguage));
    } catch {
      // ignore
    }
  }, [targetLanguage]);

  useEffect(() => {
    try {
      window.localStorage.setItem("tavis_ui_currency_v1", JSON.stringify(currencyCode));
    } catch {
      // ignore
    }
  }, [currencyCode]);

  // Startup Firestore Connection Validation + Offline Books Vault Hydration + Public Bootstrap + Referral Tracking
  useEffect(() => {
    void testFirestoreConnection();
    void getAllOfflineBooks().then((saved) => {
      if (saved.length > 0) setOfflineBooks(saved);
    });
    void fetch("/api/public/bootstrap")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { announcement?: string; registeredUsersCount?: number } | null) => {
        if (!data) return;
        if (typeof data.announcement === "string" && data.announcement.trim()) {
          setActiveBroadcast(data.announcement.trim());
        }
        if (typeof data.registeredUsersCount === "number") {
          setFounderLiveStats((prev) => ({ ...prev, usersCount: data.registeredUsersCount! }));
        }
      })
      .catch(() => {
        // Offline-safe
      });

    const onQuotaExceeded = () => setMapQuotaBanner(true);
    window.addEventListener("gmp-quota-exceeded", onQuotaExceeded);

    if (typeof window !== "undefined") {
      const refCode = new URLSearchParams(window.location.search).get("ref")?.trim();
      if (refCode) {
        try {
          window.localStorage.setItem("tavis_referred_by", refCode);
        } catch {
          // ignore
        }
        showToast(`Welcome to TAVIS via VIP Referral (${refCode})!`);
      }
    }
    return () => {
      window.removeEventListener("gmp-quota-exceeded", onQuotaExceeded);
    };
  }, [showToast]);

  useEffect(() => {
    try {
      window.localStorage.setItem(OWN_PROFILE_STORAGE_KEY, JSON.stringify(ownProfile));
    } catch {
      // ignore
    }
  }, [ownProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FOLLOWED_HANDLES_STORAGE_KEY, JSON.stringify(followedHandles));
    } catch {
      // ignore
    }
  }, [followedHandles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WALLET_BREAKDOWN_STORAGE_KEY, JSON.stringify(earningsBreakdown));
    } catch {
      // ignore
    }
  }, [earningsBreakdown]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WALLET_HISTORY_STORAGE_KEY, JSON.stringify(walletHistory));
    } catch {
      // ignore
    }
  }, [walletHistory]);

  // Load public coin economy & module registry + live VIP stores/ads/libraries when signed in
  const loadPublicAndCloudCollections = useCallback(async (uid?: string) => {
    if (!isFirebaseConfigured) return;
    try {
      const [econSnap, modSnap, annSnap] = await Promise.all([
        getDoc(doc(db, "founderConfig", "coinEconomy")),
        getDoc(doc(db, "founderConfig", "moduleRegistry")),
        getDoc(doc(db, "founderConfig", "publicAnnouncement")),
      ]);
      if (econSnap.exists()) {
        const d = econSnap.data();
        setCoinEconomy({
          coinPriceUsd: Number(d.coinPriceUsd) || 0.01,
          extraBonusBoostPct: Number(d.extraBonusBoostPct) || 0,
          creatorSplitPct: Number(d.creatorSplitPct) || 60,
          founderSplitPct: Number(d.founderSplitPct) || 40,
          escrowCommissionPct: Number(d.escrowCommissionPct) || 5,
        });
      }
      if (modSnap.exists()) {
        const md = modSnap.data();
        if (Array.isArray(md.modules) && md.modules.length > 0) {
          setModules(md.modules as TavisModuleSpec[]);
        }
      }
      if (annSnap.exists()) {
        const ad = annSnap.data();
        if (typeof ad.announcement === "string" && ad.announcement.trim()) {
          setActiveBroadcast(ad.announcement.trim());
        }
      }

      if (!uid) return;

      const [storesSnap, adsSnap, txSnap, libSnap] = await Promise.all([
        getDocs(query(collection(db, "vipStores"), limit(30))),
        getDocs(query(collection(db, "adCampaigns"), limit(30))),
        getDocs(query(collection(db, "transactions"), where("buyerId", "==", uid), limit(30))),
        getDocs(query(collection(db, "libraries"), limit(30))),
      ]);

      if (!storesSnap.empty) {
        const cloudStores = storesSnap.docs.map((docItem) => docItem.data() as VipStorefront);
        const mergedMap = new Map<string, VipStorefront>();
        for (const s of [...cloudStores, ...INITIAL_VIP_STORES]) {
          mergedMap.set(s.id, s);
        }
        setVipStores(Array.from(mergedMap.values()));
      }

      if (!adsSnap.empty) {
        const cloudAds = adsSnap.docs.map((docItem) => docItem.data() as AdCampaign);
        const mergedAds = new Map<string, AdCampaign>();
        for (const a of [...cloudAds, ...INITIAL_AD_CAMPAIGNS]) {
          mergedAds.set(a.id, a);
        }
        setAdCampaigns(Array.from(mergedAds.values()));
      }

      if (!txSnap.empty) {
        const cloudTxs = txSnap.docs.map((docItem) => docItem.data() as EscrowTransaction);
        setTransactions(cloudTxs);
      }

      if (!libSnap.empty) {
        const cloudBooks = libSnap.docs.map((docItem) => docItem.data() as LibraryBook);
        const mergedBooks = new Map<string, LibraryBook>();
        for (const b of [...cloudBooks, ...INITIAL_LIBRARY_BOOKS]) {
          mergedBooks.set(b.id, b);
        }
        setLibraryBooks(Array.from(mergedBooks.values()));
      }

      try {
        const landmarksSnap = await getDocs(
          query(collection(db, "mapLandmarks"), where("visibility", "==", "public"), limit(40))
        );
        if (!landmarksSnap.empty) {
          const cloudPins = landmarksSnap.docs.map((docItem) => docItem.data() as MapLandmarkItem);
          const mergedPins = new Map<string, MapLandmarkItem>();
          for (const pin of [...cloudPins, ...SEEDED_GLOBAL_LANDMARKS]) {
            mergedPins.set(pin.id, pin);
          }
          setMapLandmarks(Array.from(mergedPins.values()));
        }
      } catch {
        // Keep seeded + local pins
      }
    } catch {
      // Keep graceful state when not yet provisioned
    }
  }, []);

  // Load Founder-only global master stats & user directory
  const loadFounderMasterData = useCallback(async () => {
    if (!isFirebaseConfigured || !isFounderSignedIn) return;
    setFounderLiveStats((prev) => ({ ...prev, loading: true }));
    try {
      const [usersSnap, allTxSnap, payoutSnap] = await Promise.all([
        getDocs(query(collection(db, "users"), limit(100))),
        getDocs(query(collection(db, "transactions"), limit(100))),
        getDoc(doc(db, "founderConfig", "payoutAccount")),
      ]);

      if (!usersSnap.empty) {
        setRegisteredUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
      }

      if (payoutSnap.exists()) {
        const p = payoutSnap.data();
        setFounderPayout({
          founderName: "Shakeel Raza",
          payoutBankName: String(p.payoutBankName || DEFAULT_FOUNDER_PAYOUT.payoutBankName),
          payoutIbanMasked: String(p.payoutIbanMasked || DEFAULT_FOUNDER_PAYOUT.payoutIbanMasked),
          payoutCurrency: String(p.payoutCurrency || "USD"),
          payoutRoutingMethod: String(
            p.payoutRoutingMethod || DEFAULT_FOUNDER_PAYOUT.payoutRoutingMethod
          ),
        });
      }

      let escrowVolumeUsd = 0;
      let commissionRevenueUsd = 0;
      let founderCoinRevenueUsd = 0;
      let coinTxCount = 0;
      let founderAdRevenueUsd = 0;
      let adTxCount = 0;
      let tradeTxCount = 0;

      allTxSnap.forEach((docSnap) => {
        const t = docSnap.data() as EscrowTransaction;
        const amt = Number(t.amountUsd) || 0;
        const fee = Number(t.platformFeeUsd) || 0;
        if (t.txCategory === "ad_boost" || t.txCategory === "paid_ad") {
          founderAdRevenueUsd += amt;
          adTxCount += 1;
        } else if (t.txCategory === "live_gift") {
          founderCoinRevenueUsd += fee;
          coinTxCount += 1;
        } else {
          escrowVolumeUsd += amt;
          commissionRevenueUsd += fee;
          tradeTxCount += 1;
        }
      });

      setFounderLiveStats({
        usersCount: Math.max(usersSnap.size, 1),
        txCount: tradeTxCount || transactions.length,
        escrowVolumeUsd: Number(escrowVolumeUsd.toFixed(2)) || 395,
        commissionRevenueUsd: Number(commissionRevenueUsd.toFixed(2)) || 3.95,
        founderCoinRevenueUsd: Number(founderCoinRevenueUsd.toFixed(2)) || 24.5,
        coinTxCount: coinTxCount || 4,
        founderAdRevenueUsd: Number(founderAdRevenueUsd.toFixed(2)) || 78,
        adTxCount: adTxCount || 2,
        loading: false,
      });
    } catch {
      setFounderLiveStats((prev) => ({ ...prev, loading: false }));
    }
  }, [isFounderSignedIn, transactions.length]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        const localSaved = loadJsonStorage<UserProfile | null>(LOCAL_USER_STORAGE_KEY, null);
        setUserProfile(localSaved);
        void loadPublicAndCloudCollections(undefined);
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const prof = userDoc.data() as UserProfile;
          setUserProfile(prof);
          if (prof.preferredCurrency) setCurrencyCode(prof.preferredCurrency);
          if (prof.preferredLanguage) setTargetLanguage(prof.preferredLanguage);
          setBiometricEnabled(prof.biometricEnabled ?? true);
          setTwoFactorEnabled(prof.twoFactorEnabled ?? true);
        }

        const walletDoc = await getDoc(doc(db, "wallets", user.uid));
        if (walletDoc.exists()) {
          const w = walletDoc.data();
          setEscrowBalanceUsd(Number(w.escrowBalanceUsd) || 420);
          setCoinBalance(Number(w.coinBalance) || 1850);
          setTotalEarnedUsd(Number(w.totalEarnedUsd) || 0);
          setSpinTickets(Number(w.spinTickets) || 3);
        }
      } catch {
        // handled cleanly
      }
      void loadPublicAndCloudCollections(user.uid);
    });
    return unsub;
  }, [loadPublicAndCloudCollections]);

  useEffect(() => {
    if (founderPortalOpen && isFounderSignedIn) {
      void loadFounderMasterData();
    }
  }, [founderPortalOpen, isFounderSignedIn, loadFounderMasterData]);

  const syncWalletToCloud = async (
    nextEscrowUsd: number,
    nextCoins: number,
    nextEarnedUsd: number,
    nextSpins: number
  ) => {
    if (!isFirebaseConfigured || !authUser) return;
    try {
      await setDoc(
        doc(db, "wallets", authUser.uid),
        {
          ownerId: authUser.uid,
          escrowBalanceUsd: Number(nextEscrowUsd.toFixed(2)),
          coinBalance: Math.max(0, Math.round(nextCoins)),
          totalEarnedUsd: Number(nextEarnedUsd.toFixed(2)),
          spinTickets: Math.max(0, Math.round(nextSpins)),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `wallets/${authUser.uid}`);
      } catch {
        // Local persistence keeps UI responsive if Firestore write is offline or restricted
      }
    }
  };

  const recordTransaction = async (tx: EscrowTransaction) => {
    setTransactions((prev) => [tx, ...prev]);
    if (!isFirebaseConfigured || !authUser) return;
    try {
      await setDoc(doc(db, "transactions", tx.id), {
        ...tx,
        buyerId: authUser.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `transactions/${tx.id}`);
      } catch {
        // Local transaction list preserves complete audit history without unhandled rejection
      }
    }
  };

  // Account Enforcement Guard
  const checkAccountAllowed = (): boolean => {
    if (isAccountBanned) {
      showToast("Account suspended by platform administration. Contact support.");
      return false;
    }
    if (isAccountFrozen) {
      showToast("Account temporarily frozen for security review. Transactions disabled.");
      return false;
    }
    return true;
  };

  // Auth Actions
  const handleGoogleSignIn = async (roleDetails: {
    displayName: string;
    phone: string;
    role: UserRole;
    continent: string;
    preferredCurrency: string;
  }) => {
    if (!isFirebaseConfigured) {
      showToast("Connect Firebase setup first to enable cloud sign-in.");
      return;
    }
    const cred = await signInWithPopup(auth, googleProvider);
    const uid = cred.user.uid;
    const profilePayload: UserProfile = {
      uid,
      displayName: roleDetails.displayName || cred.user.displayName || "TAVIS Member",
      email: cred.user.email || undefined,
      phone: roleDetails.phone || undefined,
      role: roleDetails.role,
      continent: roleDetails.continent,
      preferredCurrency: roleDetails.preferredCurrency,
      preferredLanguage: targetLanguage,
      biometricEnabled,
      twoFactorEnabled,
      accountStatus: "active",
    };

    try {
      await setDoc(
        doc(db, "users", uid),
        {
          ...profilePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setUserProfile(profilePayload);
      setOwnProfile((prev) => ({
        ...prev,
        displayName: profilePayload.displayName,
        handle:
          prev.handle === "@tavis_vip"
            ? normalizeHandle(profilePayload.displayName)
            : prev.handle,
      }));
      setCurrencyCode(roleDetails.preferredCurrency);
      await syncWalletToCloud(escrowBalanceUsd, coinBalance, totalEarnedUsd, spinTickets);
      void fetch("/api/public/register-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid,
          displayName: profilePayload.displayName,
          handle: normalizeHandle(ownProfile.handle || profilePayload.displayName),
          email: profilePayload.email,
          role: profilePayload.role,
          continent: profilePayload.continent,
          referralCode: ownProfile.referralCode,
        }),
      }).catch(() => {});
      showToast(`Welcome to TAVIS, ${profilePayload.displayName}!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  };

  const handleEmailAuth = async (payload: EmailAuthPayload) => {
    const cleanHandle = normalizeHandle(payload.handle || payload.displayName);
    const cleanName = payload.displayName.trim() || payload.email.split("@")[0] || "TAVIS VIP Member";

    let resolvedUid = userProfile?.uid || `member_${Date.now()}`;
    let syncedCloud = false;

    if (isFirebaseConfigured) {
      try {
        const cred =
          payload.mode === "signup"
            ? await createUserWithEmailAndPassword(auth, payload.email, payload.password)
            : await signInWithEmailAndPassword(auth, payload.email, payload.password);
        resolvedUid = cred.user.uid;
        syncedCloud = true;
      } catch (err) {
        const code = (err as { code?: string })?.code || "";
        if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
          throw new Error("Incorrect email or password. Please check and try again.");
        }
        if (code === "auth/email-already-in-use") {
          throw new Error("This email is already registered. Switch to Log In tab.");
        }
        // Fallback seamlessly when Email/Password provider isn't enabled in Firebase Console or offline
      }
    }

    const profilePayload: UserProfile = {
      uid: resolvedUid,
      displayName: cleanName,
      email: payload.email.trim(),
      phone: payload.phone.trim() || undefined,
      role: payload.role,
      continent: payload.continent,
      preferredCurrency: payload.preferredCurrency,
      preferredLanguage: targetLanguage,
      biometricEnabled,
      twoFactorEnabled,
      accountStatus: "active",
      isVipPartner: userProfile?.isVipPartner,
      vipPartnerExpiresAt: userProfile?.vipPartnerExpiresAt,
    };

    try {
      window.localStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(profilePayload));
    } catch {
      // ignore
    }

    if (syncedCloud && isFirebaseConfigured) {
      try {
        await setDoc(
          doc(db, "users", resolvedUid),
          {
            ...profilePayload,
            handle: cleanHandle,
            bio: ownProfile.bio.slice(0, 300),
            referralCode: ownProfile.referralCode,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        await syncWalletToCloud(escrowBalanceUsd, coinBalance, totalEarnedUsd, spinTickets);
      } catch {
        // Keep local persistence cleanly
      }
    }

    setUserProfile(profilePayload);
    setOwnProfile((prev) => ({
      ...prev,
      displayName: profilePayload.displayName,
      handle: cleanHandle,
    }));
    setCurrencyCode(payload.preferredCurrency);

    void fetch("/api/public/register-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: resolvedUid,
        displayName: profilePayload.displayName,
        handle: cleanHandle,
        email: profilePayload.email,
        role: profilePayload.role,
        continent: profilePayload.continent,
        referralCode: ownProfile.referralCode,
      }),
    }).catch(() => {});

    showToast(
      syncedCloud
        ? `Cloud account active: ${profilePayload.displayName} (${cleanHandle})!`
        : `Account active: ${profilePayload.displayName} (${cleanHandle})!`
    );
  };

  const handleContinueAsGuest = () => {
    const guestId = userProfile?.uid || `guest_${Date.now()}`;
    const guestProfile: UserProfile = {
      uid: guestId,
      displayName: ownProfile.displayName || "TAVIS Guest VIP",
      role: "buyer",
      continent: geoLocale.continent || "Asia",
      preferredCurrency: currencyCode,
      preferredLanguage: targetLanguage,
      biometricEnabled,
      twoFactorEnabled,
      accountStatus: "active",
    };
    try {
      window.localStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(guestProfile));
    } catch {
      // ignore
    }
    setUserProfile(guestProfile);
    showToast(`Exploring TAVIS as Guest (${ownProfile.referralCode})`);
  };

  const handleUpdateRoleProfile = async (roleDetails: {
    displayName: string;
    phone: string;
    role: UserRole;
    continent: string;
    preferredCurrency: string;
  }) => {
    if (!authUser || !isFirebaseConfigured) return;
    const uid = authUser.uid;
    try {
      await updateDoc(doc(db, "users", uid), {
        displayName: roleDetails.displayName,
        phone: roleDetails.phone,
        role: roleDetails.role,
        continent: roleDetails.continent,
        preferredCurrency: roleDetails.preferredCurrency,
        preferredLanguage: targetLanguage,
        updatedAt: serverTimestamp(),
      });
      setUserProfile((prev) =>
        prev
          ? {
              ...prev,
              ...roleDetails,
              preferredLanguage: targetLanguage,
            }
          : null
      );
      setCurrencyCode(roleDetails.preferredCurrency);
      showToast("Profile & role preferences updated.");
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleFounderQuickSignIn = async () => {
    if (!isFirebaseConfigured) {
      showToast("Firebase configuration pending.");
      return;
    }
    const cred = await signInWithPopup(auth, googleProvider);
    if (cred.user.email !== FOUNDER_OWNER_EMAIL) {
      showToast(`Signed in as ${cred.user.email}. Only Shakeel Raza's owner email unlocks Founder Portal.`);
    }
  };

  const handleUpgradeVipPartner = async (opts: {
    paymentMethod: string;
    amountUsd: number;
  }) => {
    if (!checkAccountAllowed()) return;
    if (opts.paymentMethod === "Safe Escrow Wallet") {
      if (escrowBalanceUsd < opts.amountUsd) {
        showToast("Insufficient Safe Escrow Wallet balance for VIP Partner upgrade.");
        return;
      }
      const nextEscrow = Number((escrowBalanceUsd - opts.amountUsd).toFixed(2));
      setEscrowBalanceUsd(nextEscrow);
      await syncWalletToCloud(nextEscrow, coinBalance, totalEarnedUsd, spinTickets);
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    setUserProfile((prev) =>
      prev ? { ...prev, isVipPartner: true, vipPartnerExpiresAt: expiresAt } : prev
    );

    if (isFirebaseConfigured && authUser) {
      try {
        await updateDoc(doc(db, "users", authUser.uid), {
          isVipPartner: true,
          vipPartnerExpiresAt: expiresAt,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if user doc not yet created
      }
    }

    await recordTransaction({
      id: `tx_vip_${Date.now()}`,
      title: "Verified VIP Partner Membership (Monthly)",
      counterparty: "TAVIS Sovereign Platform",
      amountUsd: opts.amountUsd,
      platformFeeUsd: opts.amountUsd,
      netAmountUsd: 0,
      status: "Completed & Released",
      txCategory: "vip_membership",
      paymentMethod: opts.paymentMethod,
      createdAtLabel: "Just now",
    });

    setFounderLiveStats((prev) => ({
      ...prev,
      founderVipRevenueUsd: Number(((prev.founderVipRevenueUsd || 0) + opts.amountUsd).toFixed(2)),
      vipMembersCount: (prev.vipMembersCount || 0) + 1,
    }));
    showToast("Verified VIP Partner Golden Crown activated!");
  };

  // Commerce, VIP Store, Boost & Ad Handlers
  const handleConfirmEscrow = async (payload: {
    item: EscrowTargetItem;
    quantity: number;
    subtotalUsd: number;
    feeUsd: number;
    totalUsd: number;
    paymentMethod: string;
    buyerPhone?: string;
    gpsPinLabel?: string;
    paymentMode?: "cod" | "safe_escrow";
  }) => {
    if (!checkAccountAllowed()) return;
    let nextEscrow = escrowBalanceUsd;
    if (payload.paymentMethod === "Safe Escrow Wallet") {
      if (escrowBalanceUsd < payload.totalUsd) {
        showToast("Insufficient Safe Escrow Wallet balance. Choose another gateway or top up.");
        return;
      }
      nextEscrow = Number((escrowBalanceUsd - payload.totalUsd).toFixed(2));
      setEscrowBalanceUsd(nextEscrow);
      await syncWalletToCloud(nextEscrow, coinBalance, totalEarnedUsd, spinTickets);
    }

    const txId = `tx_${Date.now()}`;
    const isCod = payload.paymentMode === "cod";
    const tx: EscrowTransaction = {
      id: txId,
      title: `${payload.item.title} × ${payload.quantity}`,
      counterparty: payload.item.counterparty,
      amountUsd: payload.subtotalUsd,
      platformFeeUsd: payload.feeUsd,
      netAmountUsd: payload.subtotalUsd,
      status: isCod ? "Cash on Delivery (Express)" : "Escrow Held (256-Bit)",
      txCategory: payload.item.id.startsWith("book_") ? "library_book" : "trade",
      paymentMethod: payload.paymentMethod,
      buyerPhone: payload.buyerPhone,
      gpsPinLabel: payload.gpsPinLabel,
      autoReleaseAtMs: Date.now() + 72 * 3600 * 1000,
      createdAtLabel: "Just now",
    };

    void fetch("/api/orders/fast", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: txId,
        title: tx.title,
        counterparty: tx.counterparty,
        buyerPhone: payload.buyerPhone || "N/A",
        gpsPinLabel: payload.gpsPinLabel || "Express Street Delivery",
        paymentMode: payload.paymentMode || "safe_escrow",
        amountUsd: payload.totalUsd,
      }),
    }).catch(() => {});

    await recordTransaction(tx);
    if (isCod) {
      const cityHint = geoLocale.country.includes("Iraq")
        ? "Baghdad"
        : geoLocale.country.includes("Pakistan")
        ? "Lahore"
        : "Najaf";
      const riderJob: DeliveryRequestItem = {
        id: `del_${Date.now()}`,
        storeName: payload.item.counterparty,
        productTitle: `${payload.item.title} × ${payload.quantity}`,
        city: cityHint,
        pickupArea: `${payload.item.counterparty} Pickup Hub`,
        dropoffArea: payload.gpsPinLabel || "Customer Express GPS Pin",
        feeUsd: 4.5,
        status: "open",
        createdAtLabel: "Just now",
      };
      setDeliveryRequests((prev) => {
        const next = [riderJob, ...prev];
        try {
          window.localStorage.setItem(DELIVERY_REQUESTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (isFirebaseConfigured && authUser) {
        void setDoc(doc(db, "deliveryRequests", riderJob.id), {
          ...riderJob,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
    setFounderLiveStats((prev) => ({
      ...prev,
      txCount: prev.txCount + 1,
      escrowVolumeUsd: Number((prev.escrowVolumeUsd + payload.subtotalUsd).toFixed(2)),
      commissionRevenueUsd: Number((prev.commissionRevenueUsd + payload.feeUsd).toFixed(2)),
    }));
    showToast(
      isCod
        ? `5-Second COD Express Order confirmed! Rider dispatched to ${payload.gpsPinLabel || "your GPS pin"}.`
        : `5% Safe Escrow order confirmed! ${formatMoney(payload.totalUsd, currencyCode)} protected.`
    );
  };

  const handleLaunchVipStore = async (store: VipStorefront, addGoldenBanner: boolean) => {
    if (!checkAccountAllowed()) return;
    const ownerUid = authUser?.uid || store.ownerId || "guest_merchant";
    const finalStore: VipStorefront = { ...store, ownerId: ownerUid };
    setVipStores((prev) => [finalStore, ...prev]);

    if (isFirebaseConfigured && authUser) {
      try {
        await setDoc(doc(db, "vipStores", finalStore.id), {
          ...finalStore,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `vipStores/${finalStore.id}`);
      }
    }

    if (addGoldenBanner) {
      const bannerAd: AdCampaign = {
        id: `ad_golden_${Date.now()}`,
        ownerId: ownerUid,
        businessName: finalStore.storeName,
        placement: "golden_banner",
        headline: `${finalStore.productTitle} — ${finalStore.tagline}`,
        targetContinent: "All 7 Continents",
        targetHub: finalStore.category,
        ctaLabel: "Shop VIP Direct",
        priceUsd: finalStore.priceUsd,
        budgetUsd: 49,
        coinsSpent: 0,
        active: true,
        liveCameraVerified: Boolean(finalStore.liveCameraVerified),
        liveCameraProofUrl: finalStore.liveCameraProofUrl,
      };
      await handleLaunchPaidAd(bannerAd, "Visa / Mastercard");
    }

    setActiveTab("trade");
    setTradeInitialCategory("vip_stores");
    showToast(`Auto-Cash VIP Store "${finalStore.storeName}" launched worldwide!`);
  };

  const handleBoostWithCoins = async (opts: {
    targetTitle: string;
    tier: BoostTierOption;
    payWith: "coins" | "gateway";
    gatewayLabel?: string;
  }): Promise<boolean> => {
    if (!checkAccountAllowed()) return false;
    const usdValue = Number((opts.tier.coinsCost * coinEconomy.coinPriceUsd).toFixed(2));

    if (opts.payWith === "coins") {
      if (coinBalance < opts.tier.coinsCost) {
        showToast("Not enough TAVIS Coins. Top up in TAVIS Coins Vault or use a gateway.");
        return false;
      }
      const nextCoins = coinBalance - opts.tier.coinsCost;
      setCoinBalance(nextCoins);
      await syncWalletToCloud(escrowBalanceUsd, nextCoins, totalEarnedUsd, spinTickets);
    } else if (opts.gatewayLabel === "Safe Escrow Wallet") {
      if (escrowBalanceUsd < usdValue) {
        showToast("Insufficient Safe Escrow Wallet balance for this boost.");
        return false;
      }
      const nextEscrow = Number((escrowBalanceUsd - usdValue).toFixed(2));
      setEscrowBalanceUsd(nextEscrow);
      await syncWalletToCloud(nextEscrow, coinBalance, totalEarnedUsd, spinTickets);
    }

    setVideoPosts((prev) =>
      prev.map((p) =>
        p.title === opts.targetTitle
          ? {
              ...p,
              boostTier: opts.tier.name,
              boostReachMultiplier: (p.boostReachMultiplier || 1) + opts.tier.reachMultiplier,
            }
          : p
      )
    );
    setVipStores((prev) =>
      prev.map((s) =>
        `${s.storeName} · ${s.productTitle}` === opts.targetTitle
          ? { ...s, boostCoinsSpent: (s.boostCoinsSpent || 0) + opts.tier.coinsCost }
          : s
      )
    );

    const tx: EscrowTransaction = {
      id: `tx_boost_${Date.now()}`,
      title: `Coin Boost: ${opts.tier.name} (${opts.targetTitle})`,
      counterparty: "TAVIS Sovereign Ad & Boost Engine (100% Founder)",
      amountUsd: usdValue,
      platformFeeUsd: usdValue,
      netAmountUsd: 0,
      status: "Completed & Released",
      txCategory: "ad_boost",
      paymentMethod: opts.gatewayLabel || "TAVIS Coins",
      createdAtLabel: "Just now",
    };
    await recordTransaction(tx);

    setFounderLiveStats((prev) => ({
      ...prev,
      founderAdRevenueUsd: Number((prev.founderAdRevenueUsd + usdValue).toFixed(2)),
      adTxCount: prev.adTxCount + 1,
    }));
    showToast(`${opts.tier.name} active! Pushing to ${opts.tier.estimatedReach}.`);
    return true;
  };

  const handleLaunchPaidAd = async (
    campaign: AdCampaign,
    gatewayLabel: string
  ): Promise<boolean> => {
    if (!checkAccountAllowed()) return false;
    const ownerUid = authUser?.uid || campaign.ownerId || "guest_advertiser";
    const finalAd: AdCampaign = { ...campaign, ownerId: ownerUid };

    if (gatewayLabel === "Safe Escrow Wallet") {
      if (escrowBalanceUsd < finalAd.budgetUsd) {
        showToast("Insufficient Safe Escrow Wallet balance for this ad package.");
        return false;
      }
      const nextEscrow = Number((escrowBalanceUsd - finalAd.budgetUsd).toFixed(2));
      setEscrowBalanceUsd(nextEscrow);
      await syncWalletToCloud(nextEscrow, coinBalance, totalEarnedUsd, spinTickets);
    }

    setAdCampaigns((prev) => [finalAd, ...prev]);
    if (isFirebaseConfigured && authUser) {
      try {
        await setDoc(doc(db, "adCampaigns", finalAd.id), {
          ...finalAd,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `adCampaigns/${finalAd.id}`);
      }
    }

    const tx: EscrowTransaction = {
      id: `tx_ad_${Date.now()}`,
      title: `Paid Ad: ${finalAd.businessName} (${finalAd.placement})`,
      counterparty: "TAVIS Paid Ads Center (100% Founder)",
      amountUsd: finalAd.budgetUsd,
      platformFeeUsd: finalAd.budgetUsd,
      netAmountUsd: 0,
      status: "Completed & Released",
      txCategory: "paid_ad",
      paymentMethod: gatewayLabel,
      createdAtLabel: "Just now",
    };
    await recordTransaction(tx);

    setFounderLiveStats((prev) => ({
      ...prev,
      founderAdRevenueUsd: Number((prev.founderAdRevenueUsd + finalAd.budgetUsd).toFixed(2)),
      adTxCount: prev.adTxCount + 1,
    }));
    showToast(`VIP Ad "${finalAd.businessName}" is now live across ${finalAd.targetContinent}!`);
    return true;
  };

  // Coins Purchase, Live Gifting & Spin Rewards
  const handlePurchaseCoinPack = async (pack: CoinPack, gateway: string) => {
    if (!checkAccountAllowed()) return;
    const nextCoins = coinBalance + pack.totalCoins;
    const nextSpins = spinTickets + 1;
    setCoinBalance(nextCoins);
    setSpinTickets(nextSpins);
    await syncWalletToCloud(escrowBalanceUsd, nextCoins, totalEarnedUsd, nextSpins);

    await recordTransaction({
      id: `tx_coins_${Date.now()}`,
      title: `${pack.name} (${pack.totalCoins.toLocaleString()} Coins)`,
      counterparty: "TAVIS Coins Vault",
      amountUsd: pack.priceUsd,
      platformFeeUsd: 0,
      netAmountUsd: pack.priceUsd,
      status: "Completed & Released",
      txCategory: "coin_pack",
      paymentMethod: gateway,
      createdAtLabel: "Just now",
    });
  };

  const handleSendLuxuryGift = async (
    stream: LiveStreamItem,
    gift: LuxuryGift,
    recipient?: GiftRecipientTarget
  ): Promise<boolean> => {
    if (!checkAccountAllowed()) return false;
    if (coinBalance < gift.coins) {
      showToast("Need more TAVIS Coins to send this luxury gift. Opening Coins Vault...");
      setCoinsOpen(true);
      return false;
    }

    const split = computeGiftSplit(gift.coins, coinEconomy);
    const nextCoins = coinBalance - gift.coins;
    const recipientName = recipient?.name || stream.hostName;
    const nextTotalEarned = recipient?.isSelf
      ? Number((totalEarnedUsd + split.creatorUsd).toFixed(2))
      : totalEarnedUsd;

    setCoinBalance(nextCoins);
    if (recipient?.isSelf) {
      setTotalEarnedUsd(nextTotalEarned);
      setEarningsBreakdown((prev) => ({
        ...prev,
        liveGiftsUsd: Number((prev.liveGiftsUsd + split.creatorUsd).toFixed(2)),
      }));
      setWalletHistory((prev) => [
        {
          id: `wh_gift_${Date.now()}`,
          type: "earning",
          title: `Live Gift Received (${gift.emoji} ${gift.name} · ${coinEconomy.creatorSplitPct}% Share)`,
          method: "TAVIS VIP Live Wallet",
          amountUsd: split.creatorUsd,
          status: "Credited",
          createdAtLabel: "Just now",
        },
        ...prev,
      ]);
    }
    await syncWalletToCloud(escrowBalanceUsd, nextCoins, nextTotalEarned, spinTickets);

    await recordTransaction({
      id: `tx_gift_${Date.now()}`,
      title: `${gift.emoji} ${gift.name} → ${recipientName}`,
      counterparty: stream.businessName,
      amountUsd: split.totalUsd,
      platformFeeUsd: split.founderUsd,
      netAmountUsd: split.creatorUsd,
      status: "Completed & Released",
      txCategory: "live_gift",
      paymentMethod: "TAVIS Coins",
      createdAtLabel: "Just now",
    });

    setFounderLiveStats((prev) => ({
      ...prev,
      founderCoinRevenueUsd: Number((prev.founderCoinRevenueUsd + split.founderUsd).toFixed(2)),
      coinTxCount: prev.coinTxCount + 1,
    }));
    return true;
  };

  const handleSpinReward = async () => {
    if (spinTickets <= 0) return null;
    const prizes = [
      { rewardLabel: "VIP Starter Drop", coinsWon: 75 },
      { rewardLabel: "Royal Crown Bonus", coinsWon: 150 },
      { rewardLabel: "7-Continent Trade Spin", coinsWon: 300 },
    ];
    const picked = prizes[Math.floor(Math.random() * prizes.length)];
    const nextCoins = coinBalance + picked.coinsWon;
    const nextSpins = spinTickets - 1;
    setCoinBalance(nextCoins);
    setSpinTickets(nextSpins);
    await syncWalletToCloud(escrowBalanceUsd, nextCoins, totalEarnedUsd, nextSpins);
    return picked;
  };

  // Founder Supreme Control Callbacks
  const handleToggleVerifyFactory = (factoryId: string) => {
    setFactories((prev) =>
      prev.map((f) =>
        f.id === factoryId ? { ...f, verifiedByFounder: f.verifiedByFounder === false } : f
      )
    );
  };

  const handleToggleVerifyStore = async (storeId: string) => {
    let nextVal = true;
    setVipStores((prev) =>
      prev.map((s) => {
        if (s.id !== storeId) return s;
        nextVal = !s.verifiedByFounder;
        return { ...s, verifiedByFounder: nextVal };
      })
    );
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await updateDoc(doc(db, "vipStores", storeId), {
          verifiedByFounder: nextVal,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Store might be curated local seed
      }
    }
  };

  const handleUpdateUserAccountStatus = async (
    userId: string,
    status: "active" | "frozen" | "banned"
  ) => {
    setRegisteredUsers((prev) =>
      prev.map((u) => (u.uid === userId ? { ...u, accountStatus: status } : u))
    );
    if (userProfile?.uid === userId) {
      setUserProfile((prev) => (prev ? { ...prev, accountStatus: status } : null));
    }
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await updateDoc(doc(db, "users", userId), {
          accountStatus: status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
      }
    }
  };

  const handleSaveFounderPayout = async (config: FounderPayoutConfig) => {
    setFounderPayout(config);
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await setDoc(
          doc(db, "founderConfig", "payoutAccount"),
          { ...config, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "founderConfig/payoutAccount");
      }
    }
  };

  const handleSaveCoinEconomy = async (config: CoinEconomyConfig) => {
    setCoinEconomy(config);
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await setDoc(
          doc(db, "founderConfig", "coinEconomy"),
          { ...config, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "founderConfig/coinEconomy");
      }
    }
  };

  // Global Library, Offline Reading & Modular Engine Handlers
  const handlePublishBook = async (book: LibraryBook) => {
    if (!checkAccountAllowed()) return;
    const ownerUid = authUser?.uid || book.ownerId || "tavis_author";
    const finalBook: LibraryBook = { ...book, ownerId: ownerUid };
    setLibraryBooks((prev) => [finalBook, ...prev]);

    if (isFirebaseConfigured && authUser) {
      try {
        await setDoc(doc(db, "libraries", finalBook.id), {
          ...finalBook,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `libraries/${finalBook.id}`);
      }
    }
    showToast(`"${finalBook.title}" published to TAVIS Global Library!`);
  };

  const handleSaveBookOffline = async (book: LibraryBook) => {
    await saveBookOffline(book);
    const updated = await getAllOfflineBooks();
    setOfflineBooks(updated);
    showToast(`Saved "${book.title}" for 100% offline reading.`);
  };

  const handleRemoveBookOffline = async (bookId: string) => {
    await removeOfflineBook(bookId);
    const updated = await getAllOfflineBooks();
    setOfflineBooks(updated);
    showToast("Removed book from local device storage.");
  };

  const handleToggleVerifyBook = async (bookId: string) => {
    let nextVal = true;
    setLibraryBooks((prev) =>
      prev.map((b) => {
        if (b.id !== bookId) return b;
        nextVal = !b.verifiedByFounder;
        return { ...b, verifiedByFounder: nextVal };
      })
    );
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await updateDoc(doc(db, "libraries", bookId), {
          verifiedByFounder: nextVal,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Book may be local curated seed
      }
    }
  };

  const handleSaveModules = async (nextModules: TavisModuleSpec[]) => {
    setModules(nextModules);
    if (isFirebaseConfigured && isFounderSignedIn) {
      try {
        await setDoc(
          doc(db, "founderConfig", "moduleRegistry"),
          { modules: nextModules, updatedAt: serverTimestamp() },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "founderConfig/moduleRegistry");
      }
    }
  };

  const handleDeleteAccount = async () => {
    if (isFirebaseConfigured && authUser) {
      const uid = authUser.uid;
      try {
        await deleteDoc(doc(db, "wallets", uid));
        await deleteDoc(doc(db, "users", uid));
        await signOut(auth);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
      }
    }
    setUserProfile(null);
    setTransactions(INITIAL_TRANSACTIONS);
  };

  const allCombinedPosts = useMemo(() => {
    const map = new Map<string, VideoPost>();
    for (const p of [...videoPosts, ...dynamicSourcePosts]) {
      if (p.visibility !== "private") {
        map.set(p.id, p);
      }
    }
    return Array.from(map.values());
  }, [videoPosts, dynamicSourcePosts]);

  const allKnownCreators = useMemo(
    () => buildAllKnownCreators(allCombinedPosts),
    [allCombinedPosts]
  );

  const handleToggleFollowHandle = useCallback(
    (rawHandle: string) => {
      const norm = normalizeHandle(rawHandle);
      setFollowedHandles((prev) => {
        const current = Boolean(prev[rawHandle] || prev[norm]);
        const nextVal = !current;
        const updated = { ...prev, [norm]: nextVal };
        if (rawHandle !== norm) {
          updated[rawHandle] = nextVal;
        }
        return updated;
      });
    },
    []
  );

  const handleOpenCreatorProfile = useCallback(
    (handleOrName: string, sourcePost?: VideoPost) => {
      const merged = sourcePost
        ? [sourcePost, ...allCombinedPosts.filter((p) => p.id !== sourcePost.id)]
        : allCombinedPosts;
      if (sourcePost) {
        setDynamicSourcePosts((prev) =>
          prev.some((p) => p.id === sourcePost.id) ? prev : [sourcePost, ...prev.slice(0, 40)]
        );
      }
      const normIncoming = normalizeHandle(handleOrName);
      if (normIncoming === normalizeHandle(ownProfile.handle)) {
        setProfileGalleryOpen(true);
        return;
      }
      const resolved = resolveCreatorProfile(handleOrName, merged);
      setActiveCreatorModal(resolved);
    },
    [allCombinedPosts, ownProfile.handle]
  );

  const handleMessageCreator = useCallback(
    (creator: CreatorPublicProfile) => {
      const slug = normalizeHandle(creator.handle)
        .replace(/^@/, "")
        .replace(/[^a-z0-9_-]/g, "-");
      const dmRoomId = `dm-${slug || "creator"}`;
      const creatorPost = allCombinedPosts.find(
        (p) => normalizeHandle(p.creatorHandle) === normalizeHandle(creator.handle)
      );
      setActiveCreatorModal(null);
      setUserListModal((s) => ({ ...s, open: false }));
      setInboxTarget({
        roomId: dmRoomId,
        partner: {
          name: creator.displayName,
          handle: creator.handle,
          role: creator.roleLabel,
          language: creatorPost?.originalLanguage || "English",
        },
      });
      setInboxUnreadCount(0);
      setInboxCallsOpen(true);
    },
    [allCombinedPosts]
  );

  const handleWithdrawEarnings = useCallback(
    (payload: {
      method: WithdrawMethodId;
      amountUsd: number;
      accountDetails: string;
      recipientName: string;
    }) => {
      if (!checkAccountAllowed()) return;
      const amt = Math.min(totalEarnedUsd, Math.max(1, Number(payload.amountUsd) || 0));
      if (amt <= 0) {
        showToast("No available cash balance to withdraw yet.");
        return;
      }
      const methodLabel = payload.method;
      const wdId = `wd_${Date.now()}`;
      const nextEarned = Number(Math.max(0, totalEarnedUsd - amt).toFixed(2));
      setTotalEarnedUsd(nextEarned);
      void syncWalletToCloud(escrowBalanceUsd, coinBalance, nextEarned, spinTickets);

      const newEntry: WalletHistoryEntry = {
        id: wdId,
        type: "withdrawal",
        title: `Payout to ${methodLabel}`,
        amountUsd: amt,
        method: methodLabel,
        accountMasked: payload.accountDetails,
        status: "Pending Review",
        createdAtLabel: "Just now",
      };
      setWalletHistory((prev) => [newEntry, ...prev]);

      // Sync withdrawal request to shared backend admin ledger
      void fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: wdId,
          userId: authUser?.uid || userProfile?.uid || ownProfile.referralCode || "guest_member",
          userName: ownProfile.displayName || userProfile?.displayName || "TAVIS VIP Member",
          userHandle: ownProfile.handle || "@tavis_vip",
          method: methodLabel,
          amountUsd: amt,
          accountDetails: payload.accountDetails,
          recipientName: payload.recipientName,
        }),
      }).catch(() => {});

      // Sync withdrawal request to Firestore when signed in
      if (isFirebaseConfigured && authUser) {
        void setDoc(doc(db, "withdrawalRequests", wdId), {
          id: wdId,
          userId: authUser.uid,
          userName: (ownProfile.displayName || "TAVIS VIP Member").slice(0, 120),
          userHandle: (ownProfile.handle || "@tavis_vip").slice(0, 64),
          method: methodLabel,
          amountUsd: amt,
          accountDetails: payload.accountDetails.slice(0, 200),
          recipientName: payload.recipientName.slice(0, 120),
          status: "Pending Review",
          createdAtLabel: "Just now",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      void recordTransaction({
        id: `tx_wd_${Date.now()}`,
        title: `VIP Cash Withdrawal (${methodLabel})`,
        counterparty: `${payload.recipientName} · ${payload.accountDetails}`,
        amountUsd: amt,
        platformFeeUsd: 0,
        netAmountUsd: amt,
        status: "Escrow Held (256-Bit)",
        txCategory: "trade",
        paymentMethod: methodLabel,
        createdAtLabel: "Just now",
      });
      showToast(
        `Withdrawal of ${formatMoney(amt, currencyCode)} via ${methodLabel} submitted for approval!`
      );
    },
    [
      totalEarnedUsd,
      escrowBalanceUsd,
      coinBalance,
      spinTickets,
      currencyCode,
      authUser,
      userProfile?.uid,
      userProfile?.displayName,
      ownProfile.referralCode,
      ownProfile.displayName,
      ownProfile.handle,
      showToast,
    ]
  );

  const handleWithdrawalDecisionSynced = useCallback(
    (request: AdminWithdrawalRecord, decision: "approve" | "reject") => {
      const nextStatus =
        decision === "approve" ? "Approved & Paid" : "Rejected (Refunded)";
      setWalletHistory((prev) =>
        prev.map((item) => (item.id === request.id ? { ...item, status: nextStatus } : item))
      );
      if (decision === "reject") {
        const myIds = new Set([
          authUser?.uid,
          userProfile?.uid,
          ownProfile.referralCode,
          "guest_member",
        ]);
        if (myIds.has(request.userId)) {
          setTotalEarnedUsd((prev) => Number((prev + request.amountUsd).toFixed(2)));
        }
      }
      if (isFirebaseConfigured && isFounderSignedIn) {
        void updateDoc(doc(db, "withdrawalRequests", request.id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast(
        decision === "approve"
          ? `Approved payout (${request.method} · ${formatMoney(request.amountUsd, "USD")})`
          : `Rejected payout & refunded ${formatMoney(request.amountUsd, "USD")}`
      );
    },
    [authUser?.uid, userProfile?.uid, ownProfile.referralCode, isFounderSignedIn, showToast]
  );

  const handleGlobalAnnouncement = useCallback(
    (msg: string) => {
      setActiveBroadcast(msg);
      if (isFirebaseConfigured && isFounderSignedIn) {
        void setDoc(
          doc(db, "founderConfig", "publicAnnouncement"),
          { announcement: msg.slice(0, 300), updatedAt: serverTimestamp() },
          { merge: true }
        ).catch(() => {});
      }
      showToast("Global announcement published to all TAVIS users!");
    },
    [isFounderSignedIn, showToast]
  );

  const followingCount = useMemo(() => {
    const unique = new Set<string>();
    for (const [k, v] of Object.entries(followedHandles)) {
      if (v) unique.add(normalizeHandle(k));
    }
    return unique.size;
  }, [followedHandles]);

  const handleToggleSaveVideo = useCallback((postId: string) => {
    setSavedVideoIds((prev) => {
      const next = { ...prev, [postId]: !prev[postId] };
      try {
        window.localStorage.setItem(SAVED_VIDEOS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleToggleLikeVideo = useCallback((postId: string) => {
    setLikedVideoIds((prev) => {
      const next = { ...prev, [postId]: !prev[postId] };
      try {
        window.localStorage.setItem(LIKED_VIDEOS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleUpdatePost = useCallback(
    (postId: string, patch: Partial<VideoPost>) => {
      setVideoPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, ...patch } : p))
      );
      setDynamicSourcePosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, ...patch } : p))
      );
      if (patch.visibility) {
        showToast(
          patch.visibility === "private"
            ? "Video moved to Private (Only Me 🔒)"
            : "Video is now Public 🌐"
        );
      } else if (typeof patch.commentsDisabled === "boolean") {
        showToast(
          patch.commentsDisabled
            ? "Comments turned off for this video"
            : "Comments turned on for this video"
        );
      }
    },
    [showToast]
  );

  const persistVideoPostToCloud = useCallback(
    async (post: VideoPost) => {
      if (!isFirebaseConfigured || !authUser) return;
      const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
      let finalVideoUrl = post.videoUrl || "";
      let finalImageUrl = post.imageUrl || "";

      try {
        if (finalVideoUrl.startsWith("blob:") || finalVideoUrl.startsWith("data:")) {
          const resp = await fetch(finalVideoUrl);
          const blob = await resp.blob();
          finalVideoUrl =
            (await uploadMediaToFirebaseStorage(
              `users/${authUser.uid}/videos/${safeId}.mp4`,
              blob
            )) || "";
        }
      } catch {
        if (finalVideoUrl.startsWith("data:") || finalVideoUrl.startsWith("blob:")) {
          finalVideoUrl = "";
        }
      }

      if (finalImageUrl.startsWith("data:") || finalImageUrl.startsWith("blob:")) {
        try {
          const resp = await fetch(finalImageUrl);
          const blob = await resp.blob();
          finalImageUrl =
            (await uploadMediaToFirebaseStorage(
              `users/${authUser.uid}/covers/${safeId}.jpg`,
              blob
            )) || "";
        } catch {
          finalImageUrl = "";
        }
      }

      try {
        await setDoc(doc(db, "video_posts", safeId), {
          id: safeId,
          ownerId: authUser.uid,
          creatorName: (post.creatorName || ownProfile.displayName || "TAVIS VIP").slice(0, 120),
          creatorHandle: (post.creatorHandle || ownProfile.handle || "@tavis_vip").slice(0, 64),
          roleLabel: (post.roleLabel || "TAVIS Creator").slice(0, 100),
          continent: (post.continent || "Asia").slice(0, 80),
          city: (post.city || "Global").slice(0, 100),
          originalLanguage: (post.originalLanguage || targetLanguage).slice(0, 80),
          title: (post.title || "TAVIS Video").slice(0, 180),
          description: (post.description || "").slice(0, 600),
          imageUrl: finalImageUrl.slice(0, 600),
          videoUrl: finalVideoUrl.slice(0, 600),
          ...(post.youtubeId ? { youtubeId: post.youtubeId.slice(0, 24) } : {}),
          ...(post.topicTag ? { topicTag: post.topicTag.slice(0, 60) } : {}),
          likes: Math.max(0, Number(post.likes) || 0),
          shares: Math.max(0, Number(post.shares) || 0),
          globalViews: (post.globalViews || "1").slice(0, 30),
          ctaType: post.ctaType || "Buy Now",
          priceUsd: Math.max(0, Number(post.priceUsd) || 0),
          category: post.category || "shopkeepers",
          visibility: post.visibility === "private" ? "private" : "public",
          commentsDisabled: Boolean(post.commentsDisabled),
          pinnedByFounder: Boolean(post.pinnedByFounder),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Keep local optimistic state intact
      }
    },
    [authUser, ownProfile.displayName, ownProfile.handle, targetLanguage]
  );

  const handleSendLedgerInbox = useCallback(
    (summaryText: string, recipientName: string) => {
      const targetSlug = recipientName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const targetRoomId = `tavis-dm-${targetSlug || "ledger"}`;
      try {
        const raw = window.localStorage.getItem("tavis_inbox_threads_v1");
        const parsed = raw ? (JSON.parse(raw) as Record<string, unknown[]>) : {};
        const currentList = Array.isArray(parsed[targetRoomId]) ? parsed[targetRoomId] : [];
        const newDm = {
          id: `dm_ledger_${Date.now()}`,
          roomId: targetRoomId,
          senderUid: authUser?.uid || ownProfile.referralCode || "guest_member",
          senderName: ownProfile.displayName || "You (TAVIS Merchant)",
          senderLanguage: targetLanguage,
          originalText: summaryText,
          translatedText: summaryText,
          targetLanguage: "English",
          createdAtMs: Date.now(),
        };
        parsed[targetRoomId] = [...currentList, newDm];
        window.localStorage.setItem("tavis_inbox_threads_v1", JSON.stringify(parsed));
      } catch {
        // ignore storage error
      }
      showToast(`Receipt / reminder queued in TAVIS Inbox for ${recipientName}!`);
    },
    [authUser?.uid, ownProfile.displayName, ownProfile.referralCode, showToast, targetLanguage]
  );

  const handleUploadInspectionVideo = useCallback(
    (txId: string, videoUrl: string) => {
      setTransactions((prev) =>
        prev.map((t) => (t.id === txId ? { ...t, inspectionVideoUrl: videoUrl } : t))
      );
      if (isFirebaseConfigured && authUser) {
        void updateDoc(doc(db, "transactions", txId), {
          inspectionVideoUrl: videoUrl.slice(0, 600),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast("Inspection video proof attached to 5% Safe Escrow!");
    },
    [authUser, showToast]
  );

  const handleUploadPackingVideo = useCallback(
    (txId: string, packingVideoUrl: string) => {
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === txId
            ? { ...t, packingVideoUrl, inspectionVideoUrl: packingVideoUrl }
            : t
        )
      );
      if (isFirebaseConfigured && authUser) {
        void updateDoc(doc(db, "transactions", txId), {
          packingVideoUrl: packingVideoUrl.slice(0, 600),
          inspectionVideoUrl: packingVideoUrl.slice(0, 600),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast("5-second live packing video locked! Ready to ship & release Safe Escrow.");
    },
    [authUser, showToast]
  );

  const handleRegisterRider = useCallback(
    (profile: ExpressRiderProfile) => {
      const uid = authUser?.uid || profile.riderId;
      const stamped: ExpressRiderProfile = { ...profile, riderId: uid };
      setRiderProfile(stamped);
      try {
        window.localStorage.setItem(RIDER_PROFILE_STORAGE_KEY, JSON.stringify(stamped));
      } catch {
        // ignore
      }
      if (isFirebaseConfigured && authUser) {
        void setDoc(
          doc(db, "deliveryRiders", uid),
          {
            ...stamped,
            updatedAt: serverTimestamp(),
            createdAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => {});
      }
      showToast(
        stamped.isAvailable
          ? `TAVIS Express Rider active in ${stamped.city} (${stamped.vehicleType.toUpperCase()})!`
          : "Rider status set to Offline."
      );
    },
    [authUser, showToast]
  );

  const handleAcceptDelivery = useCallback(
    (reqId: string) => {
      if (!riderProfile?.idVerified) {
        showToast("Complete Rider ID check first.");
        return;
      }
      setDeliveryRequests((prev) => {
        const next = prev.map((r) =>
          r.id === reqId
            ? {
                ...r,
                status: "accepted" as const,
                assignedRiderId: riderProfile.riderId,
                assignedRiderName: riderProfile.displayName,
              }
            : r
        );
        try {
          window.localStorage.setItem(DELIVERY_REQUESTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (isFirebaseConfigured && authUser) {
        void updateDoc(doc(db, "deliveryRequests", reqId), {
          status: "accepted",
          assignedRiderId: riderProfile.riderId,
          assignedRiderName: riderProfile.displayName.slice(0, 80),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast("Delivery accepted! Pick up from store and mark delivered to earn fee.");
    },
    [authUser, riderProfile, showToast]
  );

  const handleCompleteDelivery = useCallback(
    (reqId: string) => {
      const target = deliveryRequests.find((r) => r.id === reqId);
      if (!target || target.status === "delivered") return;
      const feeUsd = target.feeUsd || 4.5;

      setDeliveryRequests((prev) => {
        const next = prev.map((r) =>
          r.id === reqId ? { ...r, status: "delivered" as const } : r
        );
        try {
          window.localStorage.setItem(DELIVERY_REQUESTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      if (riderProfile) {
        const nextRider: ExpressRiderProfile = {
          ...riderProfile,
          completedDeliveries: (riderProfile.completedDeliveries || 0) + 1,
        };
        setRiderProfile(nextRider);
        try {
          window.localStorage.setItem(RIDER_PROFILE_STORAGE_KEY, JSON.stringify(nextRider));
        } catch {
          // ignore
        }
      }

      const nextEarned = Number((totalEarnedUsd + feeUsd).toFixed(2));
      setTotalEarnedUsd(nextEarned);
      setEarningsBreakdown((prev) => ({
        ...prev,
        tradeCommissionsUsd: Number((prev.tradeCommissionsUsd + feeUsd).toFixed(2)),
      }));
      setWalletHistory((prev) => [
        {
          id: `wh_ride_${Date.now()}`,
          type: "earning",
          title: `Express Delivery (${target.city} · ${target.storeName})`,
          method: "TAVIS Express Riders",
          amountUsd: feeUsd,
          status: "Credited",
          createdAtLabel: "Just now",
        },
        ...prev,
      ]);
      void syncWalletToCloud(escrowBalanceUsd, coinBalance, nextEarned, spinTickets);

      if (isFirebaseConfigured && authUser) {
        void updateDoc(doc(db, "deliveryRequests", reqId), {
          status: "delivered",
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast(`Delivered! +${formatMoney(feeUsd, currencyCode)} credited to your wallet.`);
    },
    [
      authUser,
      coinBalance,
      currencyCode,
      deliveryRequests,
      escrowBalanceUsd,
      riderProfile,
      showToast,
      spinTickets,
      syncWalletToCloud,
      totalEarnedUsd,
    ]
  );

  const handleSaveMapLandmark = useCallback(
    (landmark: MapLandmarkItem) => {
      setMapLandmarks((prev) => {
        const next = [landmark, ...prev.filter((p) => p.id !== landmark.id)];
        try {
          window.localStorage.setItem(MAP_LANDMARKS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (isFirebaseConfigured && authUser) {
        void setDoc(doc(db, "mapLandmarks", landmark.id), {
          id: landmark.id,
          ownerId: authUser.uid,
          ownerName: landmark.ownerName.slice(0, 80),
          name: landmark.name.slice(0, 100),
          category: landmark.category,
          city: landmark.city.slice(0, 80),
          continent: landmark.continent.slice(0, 60),
          lat: landmark.lat,
          lng: landmark.lng,
          alleyNote: landmark.alleyNote.slice(0, 240),
          photoUrl: landmark.photoUrl.slice(0, 600),
          visibility: landmark.visibility,
          createdAtMs: landmark.createdAtMs,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast(`Pinned "${landmark.name}" to Global VIP Map!`);
    },
    [authUser, showToast]
  );

  const handleTriggerSosAlert = useCallback(
    (alert: SafetySosAlertItem) => {
      setSosAlerts((prev) => {
        const next = [alert, ...prev];
        try {
          window.localStorage.setItem(SOS_ALERTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (isFirebaseConfigured && authUser) {
        void setDoc(doc(db, "safetySosAlerts", alert.id), {
          id: alert.id,
          ownerId: authUser.uid,
          driverName: alert.driverName.slice(0, 80),
          triggerType: alert.triggerType,
          lat: alert.lat,
          lng: alert.lng,
          locationLabel: alert.locationLabel.slice(0, 160),
          emergencyContact: alert.emergencyContact.slice(0, 80),
          status: alert.status,
          createdAtMs: alert.createdAtMs,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast(`Emergency SOS sent to ${alert.emergencyContact}`);
    },
    [authUser, showToast]
  );

  const handleExecuteVoiceIntent = useCallback(
    (res: VoiceAssistantCommandResult) => {
      if (res.intent === "search_jobs") {
        setSearchQuery(res.searchQuery || "");
        setTradeInitialCategory("workers");
        setActiveTab("trade");
        setVoiceAssistantOpen(false);
        return;
      }
      if (res.intent === "search_market") {
        setSearchQuery(res.searchQuery || "");
        setTradeInitialCategory("vip_stores");
        setActiveTab("trade");
        setVoiceAssistantOpen(false);
        return;
      }
      if (res.intent === "list_product") {
        setVoiceAssistantOpen(false);
        openVerificationFlow(
          "part2_business",
          "Part 2 Legal Verification required before opening a Verified Shop",
          () => setStoreLauncherOpen(true)
        );
        return;
      }
      if (res.intent === "check_wallet") {
        setVoiceAssistantOpen(false);
        setWalletOpen(true);
        return;
      }
      if (res.intent === "open_riders") {
        setVoiceAssistantOpen(false);
        setExpressRidersOpen(true);
        return;
      }
      if (res.intent === "open_map") {
        setVoiceAssistantOpen(false);
        setVipMapOpen(true);
      }
    },
    [openVerificationFlow]
  );

  const handleTriggerFraudFreeze = useCallback(
    (txId: string) => {
      setTransactions((prev) =>
        prev.map((t) =>
          t.id === txId
            ? { ...t, status: "Dispute Guard", fraudFreezeTriggered: true }
            : t
        )
      );
      if (isFirebaseConfigured && authUser) {
        void updateDoc(doc(db, "transactions", txId), {
          status: "Dispute Guard",
          fraudFreezeTriggered: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast("FRAUD GUARD TRIGGERED: Escrow frozen & seller payout locked immediately.");
    },
    [authUser, showToast]
  );

  const handleSendVideoToFriend = useCallback(
    (friend: CreatorPublicProfile, post: VideoPost) => {
      const targetSlug = friend.handle.replace(/^@/, "");
      const targetRoomId = `tavis-dm-${targetSlug}`;
      try {
        const raw = window.localStorage.getItem("tavis_inbox_threads_v1");
        const parsed = raw ? (JSON.parse(raw) as Record<string, unknown[]>) : {};
        const currentList = Array.isArray(parsed[targetRoomId]) ? parsed[targetRoomId] : [];
        const newDm = {
          id: `dm_share_${Date.now()}`,
          roomId: targetRoomId,
          senderUid: authUser?.uid || ownProfile.referralCode || "guest_member",
          senderName: ownProfile.displayName || "You (TAVIS VIP)",
          senderLanguage: targetLanguage,
          originalText: `Shared video "${post.title}" (${window.location.origin}/?v=${post.id})`,
          translatedText: `Shared video "${post.title}" (${window.location.origin}/?v=${post.id})`,
          targetLanguage: "English",
          createdAtMs: Date.now(),
        };
        parsed[targetRoomId] = [...currentList, newDm];
        window.localStorage.setItem("tavis_inbox_threads_v1", JSON.stringify(parsed));
      } catch {
        // ignore storage failure
      }
      showToast(`Sent video to ${friend.displayName} (${friend.handle})`);
    },
    [authUser?.uid, ownProfile.referralCode, ownProfile.displayName, targetLanguage, showToast]
  );

  const activeTopSearchAd =
    adCampaigns.find((ad) => ad.active && ad.placement === "top_search") || null;

  const isFullScreenFeed = activeTab === "explore";
  const activeBottomNav: BottomNavKey = inboxCallsOpen
    ? "inbox"
    : profileGalleryOpen
    ? "profile"
    : userListModal.open || (activeTab === "explore" && feedScope === "following")
    ? "friends"
    : "home";

  return (
    <div
      className={`min-h-screen flex flex-col pb-14 ${
        isFullScreenFeed ? "bg-black text-white" : "bg-slate-50 text-slate-950"
      }`}
    >
      {/* Google Maps Free Quota Exceeded Amber Advisory Banner */}
      {mapQuotaBanner && (
        <div className="sticky top-0 z-50 bg-amber-400 text-slate-950 px-4 py-2 text-xs font-extrabold flex flex-wrap items-center justify-center gap-2 shadow-md border-b border-amber-500">
          <span>
            Google Maps demo key quota limit reached — switch to your own Cloud project key if tiles stop loading.
          </span>
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-black"
          >
            Fix Quota &amp; API Key
          </a>
          <button
            type="button"
            onClick={() => setMapQuotaBanner(false)}
            className="px-2 py-0.5 rounded bg-slate-950 text-amber-300 text-[10px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Global Founder Executive Broadcast Bar (hidden on pure-black full-screen video feed) */}
      {!isFullScreenFeed && activeBroadcast && (
        <div
          style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
          className="px-4 py-1.5 text-xs flex items-center justify-center gap-2 border-b border-white/15"
        >
          <Crown className="w-3.5 h-3.5 text-white shrink-0" />
          <span className="truncate font-medium">{activeBroadcast}</span>
        </div>
      )}

      {/* Account Enforcement Notice if Frozen or Banned */}
      {(isAccountFrozen || isAccountBanned) && (
        <div className="bg-rose-700 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            {isAccountBanned
              ? "Your account has been banned by Shakeel Raza's Founder Security Command."
              : "Your account is temporarily frozen pending verification. Payments & store actions are paused."}
          </span>
        </div>
      )}

      {/* Top Navigation & Search Deck (shown on Live & Trade Hub views) */}
      {!isFullScreenFeed && (
        <TopBarAndSearch
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          targetLanguage={targetLanguage}
          onChangeLanguage={setTargetLanguage}
          currencyCode={currencyCode}
          onChangeCurrency={setCurrencyCode}
          lowDataMode={lowDataMode}
          onToggleLowDataMode={() => setLowDataMode((v) => !v)}
          coinBalance={coinBalance}
          escrowBalanceUsd={escrowBalanceUsd}
          userProfile={userProfile}
          topSearchAd={activeTopSearchAd}
          onOpenCoinsVault={() => setCoinsOpen(true)}
          onOpenWallet={() => setWalletOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenFounderPortal={() => setFounderPortalOpen(true)}
          onOpenVipMembership={() => setVipPartnerModalOpen(true)}
          onSearchApplied={(q, aiRes: AiSearchResult | null) => {
            setSearchQuery(q);
            if (aiRes) {
              setTradeInitialCategory(aiRes.recommendedCategory);
            }
          }}
          onSelectAdEscrow={(ad) =>
            setEscrowTarget({
              id: ad.id,
              title: ad.headline,
              counterparty: ad.businessName,
              unitPriceUsd: ad.priceUsd,
              ctaLabel: ad.ctaLabel,
            })
          }
          onOpenInbox={openInboxModal}
        />
      )}

      {/* Offline Ready Banner when Internet Drops */}
      {!isFullScreenFeed && !isOnline && (
        <div
          style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
          className="border-b border-white/15 px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            Offline Mode Active · {offlineBooks.length} saved books ready to read anytime
          </span>
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="underline font-bold cursor-pointer"
          >
            Open Offline Shelf
          </button>
        </div>
      )}

      {/* Workspace Action & Mode Strip (shown on Live & Trade Hub views) */}
      {!isFullScreenFeed && (
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab("explore")}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer text-slate-600 hover:text-slate-950"
              >
                1. Watch &amp; Explore
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("live")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  activeTab === "live" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
                }`}
              >
                2. TAVIS Live
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("trade")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  activeTab === "trade" ? "bg-white text-slate-950 shadow-sm" : "text-slate-600"
                }`}
              >
                3. Trade, Stores &amp; Work Hub
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {modules.find((m) => m.id === "mod_global_library")?.enabled !== false && (
                <button
                  type="button"
                  onClick={() => setLibraryOpen(true)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Library ({offlineBooks.length} Offline)</span>
                </button>
              )}
              {modules.find((m) => m.id === "mod_direct_calls_inbox")?.enabled !== false && (
                <button
                  type="button"
                  onClick={openInboxModal}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                  <span>Inbox &amp; Messages</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setProfileGalleryOpen(true)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <UserCircle2 className="w-3.5 h-3.5 text-slate-700" />
                <span>My Profile</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  openVerificationFlow(
                    "part2_business",
                    "Part 2 Legal Verification required before opening a Verified Shop",
                    () => setStoreLauncherOpen(true)
                  )
                }
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Launch VIP Store (10s)</span>
              </button>
              <button
                type="button"
                onClick={() => setAdsManagerState({ open: true, mode: "boost" })}
                style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl hover:opacity-90 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5 text-white" />
                <span>VIP Ads Manager</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 right-4 z-50 max-w-sm bg-slate-950 text-white border border-emerald-400/50 rounded-2xl px-4 py-3 shadow-2xl text-xs font-semibold flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="flex-1">
        {activeTab === "explore" && (
          <WatchAndExplore
            posts={videoPosts}
            adCampaigns={adCampaigns}
            workers={workers}
            factories={factories}
            vipStores={vipStores}
            libraryBooks={libraryBooks}
            offlineBookCount={offlineBooks.length}
            customModules={modules.filter((m) => !m.isCore && m.enabled)}
            targetLanguage={targetLanguage}
            onChangeLanguage={setTargetLanguage}
            currencyCode={currencyCode}
            escrowBalanceUsd={escrowBalanceUsd}
            commissionPct={coinEconomy.escrowCommissionPct ?? 1}
            lowDataMode={lowDataMode}
            searchQuery={searchQuery}
            feedScope={feedScope}
            communityFocus={communityFocus}
            onChangeFeedScope={(scope) => {
              setFeedScope(scope);
              if (scope !== "community" && scope !== "hub") setCommunityFocus("all");
            }}
            userProfile={userProfile}
            onLikePost={(id) =>
              setVideoPosts((prev) =>
                prev.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p))
              )
            }
            onAddPost={(newPost) => {
              const stamped: VideoPost = {
                ...newPost,
                ownerId: authUser?.uid || "guest_creator",
                creatorHandle: ownProfile.handle,
                creatorName: ownProfile.displayName || newPost.creatorName,
              };
              openVerificationFlow(
                "part1_social",
                "Complete 5-second Part 1 Selfie & OTP Check to publish videos",
                () => {
                  setVideoPosts((prev) => [stamped, ...prev]);
                  void persistVideoPostToCloud(stamped);
                  showToast("Published to Video Feed · Playing Now!");
                }
              );
            }}
            onOpenEscrow={handleOpenEscrowGuarded}
            onOpenAuraNegotiator={(target) => setAuraTarget(target)}
            onOpenAdsManager={(mode = "boost", targetTitle) =>
              setAdsManagerState({ open: true, mode, targetTitle })
            }
            onOpenStoreLauncher={() =>
              openVerificationFlow(
                "part2_business",
                "Part 2 Legal Verification required before opening a Verified Shop",
                () => setStoreLauncherOpen(true)
              )
            }
            onBoostStore={(store) =>
              setAdsManagerState({
                open: true,
                mode: "boost",
                targetTitle: `${store.storeName} · ${store.productTitle}`,
              })
            }
            onOpenInboxCalls={() => {
              setInboxTarget({});
              openInboxModal();
            }}
            onStartCall={openCallingScreen}
            onOpenLive={() => setActiveTab("live")}
            onOpenTradeHub={() => setActiveTab("trade")}
            onOpenWallet={() => setWalletOpen(true)}
            onOpenCoins={() => setCoinsOpen(true)}
            onOpenLibrary={() => setLibraryOpen(true)}
            onOpenFounderPortal={() => setFounderPortalOpen(true)}
            onOpenVipMembership={() => setVipPartnerModalOpen(true)}
            onSearchQueryChange={setSearchQuery}
            geoLocale={geoLocale}
            marketTier={marketTier}
            followedHandles={followedHandles}
            onToggleFollow={handleToggleFollowHandle}
            onOpenCreatorProfile={handleOpenCreatorProfile}
            savedVideoIds={savedVideoIds}
            onToggleSaveVideo={handleToggleSaveVideo}
            likedVideoIds={likedVideoIds}
            onToggleLikeVideo={handleToggleLikeVideo}
            onSendVideoToFriend={handleSendVideoToFriend}
            ownUid={authUser?.uid || userProfile?.uid}
            ownDisplayName={ownProfile.displayName || userProfile?.displayName}
            ownHandle={ownProfile.handle}
            isFounderSignedIn={isFounderSignedIn}
          />
        )}

        {activeTab === "live" && (
          <TavisLiveView
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            coinBalance={coinBalance}
            coinEconomy={coinEconomy}
            lowDataMode={lowDataMode}
            userProfile={userProfile}
            ownProfile={ownProfile}
            followersCount={ownFollowersCount}
            isFounderSignedIn={isFounderSignedIn}
            onSendLuxuryGift={handleSendLuxuryGift}
            onOpenCoinsVault={() => setCoinsOpen(true)}
            onOpenEscrow={handleOpenEscrowGuarded}
            vipStores={vipStores}
          />
        )}

        {activeTab === "trade" && (
          <TradeWorkHub
            workers={workers}
            factories={factories}
            vipStores={vipStores}
            adCampaigns={adCampaigns}
            libraryBooks={libraryBooks}
            offlineBookCount={offlineBooks.length}
            customModules={modules.filter((m) => !m.isCore && m.enabled)}
            currencyCode={currencyCode}
            searchQuery={searchQuery}
            initialCategory={tradeInitialCategory}
            onOpenEscrow={handleOpenEscrowGuarded}
            onOpenAuraNegotiator={(target) => setAuraTarget(target)}
            onOpenStoreLauncher={() =>
              openVerificationFlow(
                "part2_business",
                "Part 2 Legal Verification required before opening a Verified Shop",
                () => setStoreLauncherOpen(true)
              )
            }
            onOpenAdsManager={(mode = "boost", targetTitle) =>
              setAdsManagerState({ open: true, mode, targetTitle })
            }
            onBoostStore={(store) =>
              setAdsManagerState({
                open: true,
                mode: "boost",
                targetTitle: `${store.storeName} · ${store.productTitle}`,
              })
            }
            onOpenLibrary={() => setLibraryOpen(true)}
            onOpenInboxCalls={openInboxModal}
            onStartCall={openCallingScreen}
            onOpenVipMembership={() => setVipPartnerModalOpen(true)}
            geoLocale={geoLocale}
            marketTier={marketTier}
            targetLanguage={targetLanguage}
            onSendLedgerInbox={handleSendLedgerInbox}
            onOpenExpressRiders={() => setExpressRidersOpen(true)}
            onOpenVipMap={() => setVipMapOpen(true)}
          />
        )}
      </main>

      {/* Subtle Compact VIP Talking Map Button + Existing Voice-Control Assistant Button */}
      <button
        type="button"
        onClick={() => setVipMapOpen(true)}
        style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
        className={`fixed z-40 rounded-xl border border-white/25 shadow-[0_0_14px_rgba(90,0,22,0.75)] flex items-center gap-1.5 text-xs font-extrabold hover:scale-105 transition-transform cursor-pointer ${
          isFullScreenFeed
            ? "top-24 left-3 min-h-[32px] px-2.5 py-1.5"
            : "bottom-28 right-3 sm:right-5 min-h-[40px] px-3.5 py-2"
        }`}
        aria-label="Open TAVIS Global VIP Talking Map"
        title="VIP Talking Map & Driver Safety Co-Pilot"
      >
        <Compass className="w-4 h-4 text-white" />
        <span className={isFullScreenFeed ? "text-[11px] text-white font-black" : "hidden sm:inline text-white font-black"}>
          {isFullScreenFeed ? "Map" : "VIP Map"}
        </span>
      </button>

      {/* Prominent Floating Voice-Control Assistant Button (Arabic, Urdu, Persian, English) */}
      <button
        type="button"
        onClick={() => setVoiceAssistantOpen(true)}
        style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
        className={`fixed z-40 rounded-xl border border-white/25 shadow-[0_0_14px_rgba(90,0,22,0.75)] flex items-center gap-1.5 text-xs font-extrabold hover:scale-105 transition-transform cursor-pointer ${
          isFullScreenFeed
            ? "top-14 left-3 min-h-[32px] px-2.5 py-1.5"
            : "bottom-16 right-3 sm:right-5 min-h-[44px] px-3.5 py-2"
        }`}
        aria-label="Open TAVIS Voice Assistant"
        title="Speak in Arabic, Urdu, Persian or English"
      >
        <Mic className="w-4 h-4 text-white" />
        <span className={isFullScreenFeed ? "text-[11px] text-white font-black" : "hidden sm:inline text-white font-black"}>
          {isFullScreenFeed ? "Voice" : "Voice Assistant"}
        </span>
      </button>

      {/* Clean Compliance & Bank-Grade Security Footer (shown on Live & Trade views) */}
      {!isFullScreenFeed && (
        <footer className="bg-white border-t border-slate-200 mt-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                TAVIS Global Super App · 256-Bit Encrypted &amp; Bank-Grade Protected · Founder:
                Shakeel Raza
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-semibold">
              <button
                type="button"
                onClick={() => setLegalState({ open: true, section: "privacy" })}
                className="hover:text-slate-950 cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalState({ open: true, section: "terms" })}
                className="hover:text-slate-950 cursor-pointer"
              >
                Terms of Service
              </button>
              <button
                type="button"
                onClick={() => setLegalState({ open: true, section: "escrow" })}
                className="hover:text-slate-950 cursor-pointer"
              >
                Safe Escrow Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalState({ open: true, section: "delete" })}
                className="text-rose-700 hover:underline cursor-pointer"
              >
                Data &amp; Account Deletion
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* Pure-Black 5-Tab Bottom Navigation Bar (Home, Friends, + Upload, Inbox, Profile) */}
      <BottomMobileNav
        activeNav={activeBottomNav}
        inboxUnreadCount={inboxUnreadCount}
        targetLanguage={targetLanguage}
        onSelectHome={() => {
          setInboxCallsOpen(false);
          setProfileGalleryOpen(false);
          setUserListModal((s) => ({ ...s, open: false }));
          setFeedScope("for_you");
          setActiveTab("explore");
        }}
        onSelectFriends={() => {
          setInboxCallsOpen(false);
          setProfileGalleryOpen(false);
          setUserListModal({ open: true, tab: "friends", subjectName: ownProfile.displayName });
        }}
        onSelectInbox={() => {
          setInboxTarget({});
          openInboxModal();
        }}
        onSelectProfile={() => {
          setUserListModal((s) => ({ ...s, open: false }));
          setProfileGalleryOpen(true);
        }}
        onOpenCreatorStudio={() =>
          openVerificationFlow(
            "part1_social",
            "Complete quick Part 1 Selfie & OTP Check to post videos or Go LIVE",
            () => setCreatorStudioOpen(true)
          )
        }
        onUploadVideoFile={(file) => {
          const url = URL.createObjectURL(file);
          const newPost: VideoPost = {
            id: `vid_upload_${Date.now()}`,
            ownerId: authUser?.uid || "guest_creator",
            creatorName: ownProfile.displayName || userProfile?.displayName || "You · TAVIS VIP Creator",
            creatorHandle: ownProfile.handle || "@tavis_vip",
            roleLabel: "Phone Gallery Video Upload",
            continent: userProfile?.continent || "Asia",
            city: "Global",
            originalLanguage: targetLanguage,
            title: file.name.replace(/\.[^/.]+$/, "") || "Uploaded Video",
            description: "Uploaded directly from mobile gallery and playing in HD.",
            imageUrl: "",
            videoUrl: url,
            likes: 1,
            shares: 0,
            globalViews: "1",
            ctaType: "Buy Now",
            priceUsd: 45,
            category: "shopkeepers",
            boostReachMultiplier: 2,
          };
          openVerificationFlow(
            "part1_social",
            "Complete quick Part 1 Selfie & OTP Check to publish your gallery video",
            () => {
              setVideoPosts((prev) => [newPost, ...prev]);
              void persistVideoPostToCloud(newPost);
              setFeedScope("for_you");
              setActiveTab("explore");
              showToast("Gallery video uploaded and playing live in feed!");
            }
          );
        }}
      />

      {/* 1-Tap Safe Escrow & 5-Second Express Checkout Modal */}
      <EscrowCheckoutModal
        item={escrowTarget}
        currencyCode={currencyCode}
        targetLanguage={targetLanguage}
        escrowBalanceUsd={escrowBalanceUsd}
        commissionPct={coinEconomy.escrowCommissionPct ?? 5}
        defaultPhone={userProfile?.phone || ""}
        onClose={() => setEscrowTarget(null)}
        onConfirmPayment={handleConfirmEscrow}
      />

      {/* Lazy-Loaded Feature & Executive Modals */}
      <Suspense fallback={null}>
        {founderPortalOpen && (
          <FounderPortalModal
            isOpen={founderPortalOpen}
            onClose={() => setFounderPortalOpen(false)}
            transactions={transactions}
            workers={workers}
            factories={factories}
            vipStores={vipStores}
            videoPosts={videoPosts}
            registeredUsers={registeredUsers}
            libraryBooks={libraryBooks}
            modules={modules}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            activeBroadcast={activeBroadcast}
            founderPayout={founderPayout}
            coinEconomy={coinEconomy}
            isFounderSignedIn={isFounderSignedIn}
            founderLiveStats={founderLiveStats}
            onFounderQuickSignIn={handleFounderQuickSignIn}
            onToggleVerifyFactory={handleToggleVerifyFactory}
            onToggleVerifyStore={handleToggleVerifyStore}
            onToggleVerifyBook={handleToggleVerifyBook}
            onTogglePinVideo={(videoId) =>
              setVideoPosts((prev) =>
                prev.map((p) =>
                  p.id === videoId ? { ...p, pinnedByFounder: !p.pinnedByFounder } : p
                )
              )
            }
            onUpdateUserAccountStatus={handleUpdateUserAccountStatus}
            onBroadcastAnnouncement={handleGlobalAnnouncement}
            onSaveFounderPayout={handleSaveFounderPayout}
            onSaveCoinEconomy={handleSaveCoinEconomy}
            onSaveModules={handleSaveModules}
          />
        )}

        {storeLauncherOpen && (
          <VipStoreLauncherModal
            isOpen={storeLauncherOpen}
            onClose={() => setStoreLauncherOpen(false)}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            commissionPct={coinEconomy.escrowCommissionPct ?? 1}
            ownerId={authUser?.uid || "guest_merchant"}
            defaultContinent={userProfile?.continent || "Asia"}
            onLaunchStore={handleLaunchVipStore}
          />
        )}

        {vipPartnerModalOpen && (
          <VipPartnerMembershipModal
            isOpen={vipPartnerModalOpen}
            onClose={() => setVipPartnerModalOpen(false)}
            userProfile={userProfile}
            currencyCode={currencyCode}
            escrowBalanceUsd={escrowBalanceUsd}
            onUpgradeVipPartner={handleUpgradeVipPartner}
          />
        )}

        {adsManagerState.open && (
          <TavisAdsManagerModal
            isOpen={adsManagerState.open}
            initialMode={adsManagerState.mode}
            initialTargetTitle={adsManagerState.targetTitle}
            onClose={() => setAdsManagerState((s) => ({ ...s, open: false }))}
            coinBalance={coinBalance}
            escrowBalanceUsd={escrowBalanceUsd}
            currencyCode={currencyCode}
            coinEconomy={coinEconomy}
            videoPosts={videoPosts}
            vipStores={vipStores}
            ownerId={authUser?.uid || "guest_advertiser"}
            onBoostWithCoins={handleBoostWithCoins}
            onLaunchPaidAd={handleLaunchPaidAd}
            onOpenCoinsVault={() => setCoinsOpen(true)}
            onJumpToFeed={() => setActiveTab("explore")}
          />
        )}

        {walletOpen && (
          <WalletEscrowModal
            isOpen={walletOpen}
            onClose={() => setWalletOpen(false)}
            escrowBalanceUsd={escrowBalanceUsd}
            totalEarnedUsd={totalEarnedUsd}
            currencyCode={currencyCode}
            targetLanguage={targetLanguage}
            transactions={transactions}
            paymentMethods={paymentMethods}
            biometricEnabled={biometricEnabled}
            twoFactorEnabled={twoFactorEnabled}
            onToggleSecurity={(field) => {
              if (field === "biometricEnabled") setBiometricEnabled((v) => !v);
              else setTwoFactorEnabled((v) => !v);
            }}
            onAddPaymentMethod={(provider, labelMasked) =>
              setPaymentMethods((prev) => [
                ...prev,
                {
                  id: `pm_${Date.now()}`,
                  provider,
                  labelMasked,
                  currency: currencyCode,
                  addedAt: "Just now",
                },
              ])
            }
            onReleaseEscrow={(txId) => {
              setTransactions((prev) =>
                prev.map((t) =>
                  t.id === txId ? { ...t, status: "Completed & Released" } : t
                )
              );
              if (isFirebaseConfigured && authUser) {
                void updateDoc(doc(db, "transactions", txId), {
                  status: "Completed & Released",
                  updatedAt: serverTimestamp(),
                }).catch(() => {});
              }
              showToast("Safe Escrow milestone verified and released to supplier.");
            }}
            onUploadInspectionVideo={handleUploadInspectionVideo}
            onUploadPackingVideo={handleUploadPackingVideo}
            onTriggerFraudFreeze={handleTriggerFraudFreeze}
            onSendLedgerInbox={handleSendLedgerInbox}
            onTopUpWallet={(amountUsd, provider) => {
              const next = Number((escrowBalanceUsd + amountUsd).toFixed(2));
              setEscrowBalanceUsd(next);
              void syncWalletToCloud(next, coinBalance, totalEarnedUsd, spinTickets);
              showToast(
                `Deposited ${formatMoney(amountUsd, currencyCode)} via ${provider} into Safe Escrow.`
              );
            }}
          />
        )}

        {coinsOpen && (
          <TavisCoinsModal
            isOpen={coinsOpen}
            onClose={() => setCoinsOpen(false)}
            coinBalance={coinBalance}
            spinTickets={spinTickets}
            currencyCode={currencyCode}
            coinEconomy={coinEconomy}
            onPurchasePack={handlePurchaseCoinPack}
            onSpinReward={handleSpinReward}
          />
        )}

        {authOpen && (
          <AuthRoleModal
            isOpen={authOpen}
            onClose={() => setAuthOpen(false)}
            userProfile={userProfile}
            currencyCode={currencyCode}
            onGoogleSignIn={handleGoogleSignIn}
            onEmailAuth={handleEmailAuth}
            onContinueAsGuest={handleContinueAsGuest}
            onUpdateRoleProfile={handleUpdateRoleProfile}
            onOpenVipMembership={() => setVipPartnerModalOpen(true)}
            part1Verified={effectivePart1Verified}
            part2Verified={effectivePart2Verified}
            onOpenVerification={(tier) => openVerificationFlow(tier)}
            onSignOut={async () => {
              if (isFirebaseConfigured) await signOut(auth);
              try {
                window.localStorage.removeItem(LOCAL_USER_STORAGE_KEY);
              } catch {
                // ignore
              }
              setUserProfile(null);
            }}
          />
        )}

        {auraTarget && (
          <AuraNegotiatorModal
            target={auraTarget}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            onClose={() => setAuraTarget(null)}
            onAcceptOfferToEscrow={(item) => setEscrowTarget(item)}
          />
        )}

        {legalState.open && (
          <LegalComplianceModal
            isOpen={legalState.open}
            initialSection={legalState.section}
            hasSignedInUser={Boolean(authUser)}
            onClose={() => setLegalState((s) => ({ ...s, open: false }))}
            onDeleteAccount={handleDeleteAccount}
          />
        )}

        {libraryOpen && (
          <GlobalLibraryModal
            isOpen={libraryOpen}
            onClose={() => setLibraryOpen(false)}
            books={libraryBooks}
            offlineBooks={offlineBooks}
            isOnline={isOnline}
            currencyCode={currencyCode}
            targetLanguage={targetLanguage}
            commissionPct={coinEconomy.escrowCommissionPct ?? 1}
            ownerId={authUser?.uid || "tavis_author"}
            authorDefaultName={userProfile?.displayName || "TAVIS Scholar"}
            onPublishBook={handlePublishBook}
            onSaveOffline={handleSaveBookOffline}
            onRemoveOffline={handleRemoveBookOffline}
            onBuyBookEscrow={(book) =>
              setEscrowTarget({
                id: book.id,
                title: `${book.title} (${book.format})`,
                counterparty: `${book.authorName} · ${book.libraryName}`,
                unitPriceUsd: book.priceUsd,
                ctaLabel: "Buy Digital/Physical Edition",
              })
            }
          />
        )}

        {profileGalleryOpen && (
          <ProfileGalleryModal
            isOpen={profileGalleryOpen}
            onClose={() => setProfileGalleryOpen(false)}
            userProfile={userProfile}
            ownProfile={ownProfile}
            onSaveOwnProfile={(updated) => {
              setOwnProfile(updated);
              setUserProfile((prev) =>
                prev ? { ...prev, displayName: updated.displayName } : prev
              );
              if (isFirebaseConfigured && authUser) {
                void updateDoc(doc(db, "users", authUser.uid), {
                  displayName: updated.displayName.slice(0, 120),
                  handle: updated.handle.slice(0, 64),
                  bio: updated.bio.slice(0, 300),
                  referralCode: updated.referralCode.slice(0, 40),
                  updatedAt: serverTimestamp(),
                }).catch(() => {});
              }
              showToast(`Profile saved (${updated.handle})!`);
            }}
            posts={videoPosts}
            currencyCode={currencyCode}
            targetLanguage={targetLanguage}
            escrowBalanceUsd={escrowBalanceUsd}
            coinBalance={coinBalance}
            totalEarnedUsd={totalEarnedUsd}
            earningsBreakdown={earningsBreakdown}
            walletHistory={walletHistory}
            followersCount={ownFollowersCount + (ownProfile.avatarUrl ? 1 : 0)}
            followingCount={followingCount}
            savedVideoIds={savedVideoIds}
            likedVideoIds={likedVideoIds}
            vipStores={vipStores}
            factories={factories}
            onOpenEscrow={(item) => setEscrowTarget(item)}
            onUpdatePost={handleUpdatePost}
            onToggleLikeVideo={handleToggleLikeVideo}
            onToggleSaveVideo={handleToggleSaveVideo}
            onChangeLanguage={setTargetLanguage}
            onChangeCurrency={setCurrencyCode}
            activeBroadcast={activeBroadcast}
            onBroadcastAnnouncement={handleGlobalAnnouncement}
            onWithdrawalDecisionSynced={handleWithdrawalDecisionSynced}
            onOpenFounderPortal={() => {
              setProfileGalleryOpen(false);
              setFounderPortalOpen(true);
            }}
            onPublishMedia={(newPost) => {
              const stamped: VideoPost = {
                ...newPost,
                ownerId: authUser?.uid || "guest_creator",
                creatorHandle: ownProfile.handle,
                creatorName: ownProfile.displayName || newPost.creatorName,
              };
              setVideoPosts((prev) => [stamped, ...prev]);
              void persistVideoPostToCloud(stamped);
              showToast("Published to your Personal Viral Profile & Feed!");
            }}
            onBoostPost={(post) => {
              setProfileGalleryOpen(false);
              setAdsManagerState({ open: true, mode: "boost", targetTitle: post.title });
            }}
            onJumpToFeedPost={(postId) => {
              setSearchQuery("");
              setFeedScope("for_you");
              setActiveTab("explore");
              setVideoPosts((prev) => {
                const target = prev.find((p) => p.id === postId);
                if (!target) return prev;
                return [target, ...prev.filter((p) => p.id !== postId)];
              });
            }}
            onOpenVipMembership={() => setVipPartnerModalOpen(true)}
            onOpenAuth={() => setAuthOpen(true)}
            onOpenCoinsVault={() => setCoinsOpen(true)}
            onStartCall={openCallingScreen}
            onOpenCommunitySection={(section) => {
              setCommunityFocus(section);
              setFeedScope("community");
              setActiveTab("explore");
            }}
            onOpenWallet={() => setWalletOpen(true)}
            onOpenExpressRiders={() => setExpressRidersOpen(true)}
            onOpenVipMap={() => setVipMapOpen(true)}
            onOpenUserList={(tab) => {
              setProfileGalleryOpen(false);
              setUserListModal({ open: true, tab, subjectName: ownProfile.displayName });
            }}
            onWithdrawEarnings={handleWithdrawEarnings}
          />
        )}

        {activeCreatorModal && (
          <PublicCreatorProfileModal
            isOpen={Boolean(activeCreatorModal)}
            creator={activeCreatorModal}
            allPosts={allCombinedPosts}
            vipStores={vipStores}
            factories={factories}
            savedVideoIds={savedVideoIds}
            likedVideoIds={likedVideoIds}
            currencyCode={currencyCode}
            isFollowed={Boolean(
              followedHandles[activeCreatorModal.handle] ||
                followedHandles[normalizeHandle(activeCreatorModal.handle)]
            )}
            onClose={() => setActiveCreatorModal(null)}
            onToggleFollow={handleToggleFollowHandle}
            onMessageCreator={handleMessageCreator}
            onStartCall={openCallingScreen}
            onJumpToFeedPost={(postId) => {
              setActiveCreatorModal(null);
              const target = allCombinedPosts.find((p) => p.id === postId);
              if (target) {
                setVideoPosts((prev) => [target, ...prev.filter((p) => p.id !== postId)]);
              }
              setSearchQuery("");
              setFeedScope("for_you");
              setActiveTab("explore");
            }}
            onOpenUserList={(tab, subjectName) => {
              setActiveCreatorModal(null);
              setUserListModal({ open: true, tab, subjectName });
            }}
            onOpenEscrow={(item) => setEscrowTarget(item)}
            onToggleLikeVideo={handleToggleLikeVideo}
            onToggleSaveVideo={handleToggleSaveVideo}
          />
        )}

        {userListModal.open && (
          <UserListDiscoveryModal
            isOpen={userListModal.open}
            initialTab={userListModal.tab}
            subjectName={userListModal.subjectName}
            creators={allKnownCreators}
            followedHandles={followedHandles}
            onClose={() => setUserListModal((s) => ({ ...s, open: false }))}
            onToggleFollow={handleToggleFollowHandle}
            onOpenCreatorProfile={(creator) => {
              setUserListModal((s) => ({ ...s, open: false }));
              setActiveCreatorModal(creator);
            }}
            onMessageCreator={handleMessageCreator}
            onSwitchToFollowingFeed={() => {
              setUserListModal((s) => ({ ...s, open: false }));
              setFeedScope("following");
              setActiveTab("explore");
            }}
          />
        )}

        {inboxCallsOpen && (
          <DirectInboxCallsModal
            isOpen={inboxCallsOpen}
            onClose={() => setInboxCallsOpen(false)}
            userUid={authUser?.uid || userProfile?.uid || "guest_member"}
            userName={ownProfile.displayName || userProfile?.displayName || "TAVIS Member"}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            initialRoomId={inboxTarget.roomId}
            initialPartner={inboxTarget.partner}
            onOpenEscrow={(item) => setEscrowTarget(item)}
            onStartCall={openCallingScreen}
          />
        )}

        {creatorStudioOpen && (
          <CreatorStudioModal
            isOpen={creatorStudioOpen}
            onClose={() => setCreatorStudioOpen(false)}
            userProfile={userProfile}
            targetLanguage={targetLanguage}
            detectedContinent={geoLocale.continent}
            detectedCity={geoLocale.country}
            followersCount={ownFollowersCount}
            isFounderSignedIn={isFounderSignedIn}
            onOpenLive={() => {
              setCreatorStudioOpen(false);
              setActiveTab("live");
            }}
            onPublishVideo={(newPost) => {
              const stamped: VideoPost = {
                ...newPost,
                ownerId: authUser?.uid || "guest_creator",
                creatorHandle: ownProfile.handle,
                creatorName: ownProfile.displayName || newPost.creatorName,
              };
              setVideoPosts((prev) => [stamped, ...prev]);
              void persistVideoPostToCloud(stamped);
              if (stamped.visibility === "private") {
                setProfileGalleryOpen(true);
                showToast("Saved privately to your Profile 🔒 tab!");
              } else {
                setFeedScope("for_you");
                setActiveTab("explore");
                showToast("Published from Live Camera Studio & playing now!");
              }
            }}
          />
        )}

        {verificationModal.open && (
          <TwoTierVerificationModal
            isOpen={verificationModal.open}
            initialTier={verificationModal.tier}
            reasonLabel={verificationModal.reasonLabel}
            currentDisplayName={ownProfile.displayName || userProfile?.displayName || ""}
            currentAvatarUrl={ownProfile.avatarUrl}
            currentPhone={userProfile?.phone || ""}
            part1AlreadyVerified={effectivePart1Verified}
            part2AlreadyVerified={effectivePart2Verified}
            onClose={() => setVerificationModal((s) => ({ ...s, open: false, onSuccess: null }))}
            onVerified={(result: VerificationResultPayload) => {
              const nextState = {
                ...verificationState,
                part1Verified: result.part1Verified || verificationState.part1Verified,
                part2Verified: result.part2Verified || verificationState.part2Verified,
                legalFullName: result.legalFullName || verificationState.legalFullName,
                shopCompanyName: result.shopCompanyName || verificationState.shopCompanyName,
              };
              setVerificationState(nextState);
              try {
                window.localStorage.setItem(VERIFICATION_STORAGE_KEY, JSON.stringify(nextState));
              } catch {
                // ignore
              }
              if (result.displayName || result.avatarUrl) {
                setOwnProfile((prev) => ({
                  ...prev,
                  displayName: result.displayName || prev.displayName,
                  avatarUrl: result.avatarUrl || prev.avatarUrl,
                }));
              }
              setUserProfile((prev) =>
                prev
                  ? {
                      ...prev,
                      displayName: result.displayName || prev.displayName,
                      avatarUrl: result.avatarUrl || prev.avatarUrl,
                      phone: result.phone || prev.phone,
                      part1Verified: nextState.part1Verified,
                      part2Verified: nextState.part2Verified,
                      legalFullName: nextState.legalFullName,
                      shopCompanyName: nextState.shopCompanyName,
                    }
                  : prev
              );
              showToast(
                result.tier === "part2_business"
                  ? "Part 2 Legal Business & Shop Verification active!"
                  : "Part 1 Social & Live Check verified!"
              );
              const cb = verificationModal.onSuccess;
              setVerificationModal({ open: false, tier: "part1_social", onSuccess: null });
              cb?.();
            }}
          />
        )}

        <CallingModal
          isOpen={callingState.open}
          isVideo={callingState.isVideo}
          peerName={callingState.peerName}
          currencyCode={currencyCode}
          targetLanguage={targetLanguage}
          onClose={() => setCallingState((s) => ({ ...s, open: false }))}
          onOpenEscrow={() => {
            setCallingState((s) => ({ ...s, open: false }));
            handleOpenEscrowGuarded({
              id: `escrow_call_${Date.now()}`,
              title: `Safe Escrow Deal with ${callingState.peerName}`,
              counterparty: callingState.peerName,
              unitPriceUsd: 50,
              ctaLabel: "Safe Escrow Release",
            });
          }}
        />

        {voiceAssistantOpen && (
          <VoiceAssistantModal
            isOpen={voiceAssistantOpen}
            onClose={() => setVoiceAssistantOpen(false)}
            targetLanguage={targetLanguage}
            currencyCode={currencyCode}
            escrowBalanceUsd={escrowBalanceUsd}
            totalEarnedUsd={totalEarnedUsd}
            coinBalance={coinBalance}
            onExecuteVoiceIntent={handleExecuteVoiceIntent}
          />
        )}

        {expressRidersOpen && (
          <ExpressRidersModal
            isOpen={expressRidersOpen}
            onClose={() => setExpressRidersOpen(false)}
            currencyCode={currencyCode}
            riderProfile={riderProfile}
            deliveryRequests={deliveryRequests}
            onRegisterRider={handleRegisterRider}
            onAcceptDelivery={handleAcceptDelivery}
            onCompleteDelivery={handleCompleteDelivery}
            onNavigateOnMap={(req) => {
              const matchedCity = GLOBAL_QUICK_CITIES.find((c) =>
                c.label.toLowerCase().includes(req.city.toLowerCase())
              );
              setVipMapDestination({
                label: `${req.storeName} → ${req.dropoffArea}`,
                city: req.city,
                alleyNote: `Pickup: ${req.pickupArea} · Dropoff: ${req.dropoffArea}`,
                coord: matchedCity ? { lat: matchedCity.lat, lng: matchedCity.lng } : undefined,
              });
              setExpressRidersOpen(false);
              setVipMapOpen(true);
            }}
          />
        )}

        {vipMapOpen && (
          <VipTalkingMapModal
            isOpen={vipMapOpen}
            onClose={() => setVipMapOpen(false)}
            targetLanguage={targetLanguage}
            onChangeLanguage={setTargetLanguage}
            userUid={authUser?.uid || userProfile?.uid || "guest_driver"}
            userName={ownProfile.displayName || userProfile?.displayName || "TAVIS VIP Driver"}
            userContinent={userProfile?.continent || geoLocale.continent || "Asia"}
            landmarks={mapLandmarks}
            onSaveLandmark={handleSaveMapLandmark}
            onTriggerSosAlert={handleTriggerSosAlert}
            deliveryRequests={deliveryRequests}
            videoPosts={videoPosts}
            initialDestination={vipMapDestination}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;