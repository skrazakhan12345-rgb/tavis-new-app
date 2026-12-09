import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Coins,
  Crown,
  Gift,
  Globe,
  Image as ImageIcon,
  Lock,
  Mic,
  MicOff,
  Plus,
  Radio,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Swords,
  UserPlus,
  Users,
  Video,
  VideoOff,
  X,
} from "lucide-react";
import { INITIAL_VIP_STORES, LIVE_STREAMS, LiveStreamItem } from "../data/tavisData";
import {
  CoinEconomyConfig,
  LUXURY_GIFTS,
  LuxuryGift,
  computeGiftSplit,
} from "../data/tavisCoins";
import { formatMoney } from "../data/currencies";
import { EscrowTargetItem } from "./EscrowCheckoutModal";
import { UserProfile, VipStorefront } from "../types/user";
import { EditableOwnProfile } from "./ProfileGalleryModal";
import { LOCAL_ASSETS } from "../assets/localAssets";
import { collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase";

export interface GiftRecipientTarget {
  name: string;
  isSelf: boolean;
  seatId?: string;
}

interface TavisLiveViewProps {
  targetLanguage: string;
  currencyCode: string;
  coinBalance: number;
  coinEconomy: CoinEconomyConfig;
  lowDataMode: boolean;
  userProfile?: UserProfile | null;
  ownProfile?: EditableOwnProfile;
  followersCount?: number;
  isFounderSignedIn?: boolean;
  onSendLuxuryGift: (
    stream: LiveStreamItem,
    gift: LuxuryGift,
    recipient?: GiftRecipientTarget
  ) => Promise<boolean>;
  onOpenCoinsVault: () => void;
  onOpenEscrow: (item: EscrowTargetItem) => void;
  vipStores?: VipStorefront[];
}

interface LiveChatMessage {
  id: string;
  sender: string;
  country: string;
  text: string;
}

interface GuestSeatState {
  seatNumber: number;
  id: string;
  occupied: boolean;
  isSelf: boolean;
  name: string;
  city: string;
  avatarUrl: string;
  mode: "camera" | "photo";
  muted: boolean;
  speaking: boolean;
  coinsReceived: number;
}

const DEFAULT_VIP_GUEST_PROFILES = [
  {
    name: "Layla Al-Mansoor",
    city: "Baghdad",
    avatarUrl: LOCAL_ASSETS.vipSaffronLuxury,
    mode: "photo" as const,
    speaking: true,
    coinsReceived: 480,
  },
  {
    name: "Tariq Textile Hub",
    city: "Karachi",
    avatarUrl: LOCAL_ASSETS.videoFactoryTextilesA,
    mode: "camera" as const,
    speaking: true,
    coinsReceived: 320,
  },
  {
    name: "Amina Ceramics",
    city: "Samarkand",
    avatarUrl: LOCAL_ASSETS.videoArtisanCeramicsA,
    mode: "photo" as const,
    speaking: false,
    coinsReceived: 210,
  },
  {
    name: "Kenji Tokyo",
    city: "Tokyo",
    avatarUrl: LOCAL_ASSETS.videoElectronicsWarehouseA,
    mode: "camera" as const,
    speaking: true,
    coinsReceived: 650,
  },
  {
    name: "Elena Milan",
    city: "Milan",
    avatarUrl: LOCAL_ASSETS.liveFashionBazaar,
    mode: "photo" as const,
    speaking: false,
    coinsReceived: 190,
  },
  {
    name: "Bilal Solar Tech",
    city: "Lahore",
    avatarUrl: LOCAL_ASSETS.videoCraftsmanSolarA,
    mode: "photo" as const,
    speaking: false,
    coinsReceived: 120,
  },
];

function createInitialSeats(total: number): GuestSeatState[] {
  return Array.from({ length: total }, (_, idx) => {
    const preset = DEFAULT_VIP_GUEST_PROFILES[idx];
    const occupied = idx < 4 && Boolean(preset);
    return {
      seatNumber: idx + 1,
      id: `seat_${idx + 1}`,
      occupied,
      isSelf: false,
      name: preset ? preset.name : `VIP Seat #${idx + 1}`,
      city: preset ? preset.city : "Open Seat",
      avatarUrl: preset ? preset.avatarUrl : LOCAL_ASSETS.globalSkylinePoster,
      mode: preset ? preset.mode : "photo",
      muted: idx % 2 === 1,
      speaking: occupied && Boolean(preset?.speaking),
      coinsReceived: occupied ? preset.coinsReceived : 0,
    };
  });
}

export const TavisLiveView: React.FC<TavisLiveViewProps> = ({
  targetLanguage,
  currencyCode,
  coinBalance,
  coinEconomy,
  lowDataMode,
  userProfile,
  ownProfile,
  followersCount = 420,
  isFounderSignedIn = false,
  onSendLuxuryGift,
  onOpenCoinsVault,
  onOpenEscrow,
  vipStores = INITIAL_VIP_STORES,
}) => {
  const [selectedStreamId, setSelectedStreamId] = useState(LIVE_STREAMS[0].id);
  const [activeBurstGift, setActiveBurstGift] = useState<{
    gift: LuxuryGift;
    recipientName: string;
  } | null>(null);
  const [pkBonusLeft, setPkBonusLeft] = useState<Record<string, number>>({});
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<LiveChatMessage[]>([
    {
      id: "m1",
      sender: "Omar · Baghdad",
      country: "IQ",
      text: "Auto-translated: Can you ship 20 packs via Safe Escrow to Baghdad this week?",
    },
    {
      id: "m2",
      sender: "Fatima · Karachi",
      country: "PK",
      text: "Auto-translated: Quality looks crisp! Ordering 5 reseller units right now.",
    },
  ]);

  // 1,000-Follower LIVE Unlock Gate + Personal Host Mode
  const canGoLive = Boolean(isFounderSignedIn) || followersCount >= 1000;
  const followerProgressPct = Math.min(100, Math.round((followersCount / 1000) * 100));
  const [isSelfHosting, setIsSelfHosting] = useState(false);
  const [liveUnlockInfoOpen, setLiveUnlockInfoOpen] = useState(false);

  // Host Spotlight Mode (Live Camera Video OR Audio-Only Photo Mode)
  const [hostMediaMode, setHostMediaMode] = useState<"camera" | "photo">("camera");
  const [hostMuted, setHostMuted] = useState(false);
  const [hostCoinsByStream, setHostCoinsByStream] = useState<Record<string, number>>({});
  const hostCameraRef = useRef<HTMLVideoElement | null>(null);
  const hostMediaStreamRef = useRef<MediaStream | null>(null);
  const [hostCameraStreamActive, setHostCameraStreamActive] = useState(false);

  // 5 to 15 Expandable Frosted-Glass Guest Seats
  const [seatsCount, setSeatsCount] = useState<number>(6);
  const [guestSeats, setGuestSeats] = useState<GuestSeatState[]>(() => createInitialSeats(6));
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>("host");
  const [shoppingBagOpen, setShoppingBagOpen] = useState(false);

  const activeStream =
    LIVE_STREAMS.find((s) => s.id === selectedStreamId) ?? LIVE_STREAMS[0];

  // Sync room chat/gifts from Firestore when configured
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const roomId = activeStream.id;
    const q = query(
      collection(db, "liveRooms", roomId, "messages"),
      orderBy("createdAtMs", "asc"),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) return;
        const rows = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            sender: String(data.sender || "VIP Guest"),
            country: String(data.country || "VIP"),
            text: String(data.text || ""),
          };
        });
        setChatMessages(rows);
      },
      () => {}
    );
    return () => unsub();
  }, [activeStream.id]);

  const persistLiveRoomMessage = async (msg: {
    id: string;
    sender: string;
    country: string;
    text: string;
    giftCoins?: number;
  }) => {
    if (!isFirebaseConfigured || !auth.currentUser) return;
    try {
      await setDoc(doc(db, "liveRooms", activeStream.id, "messages", msg.id), {
        id: msg.id,
        roomId: activeStream.id,
        senderUid: auth.currentUser.uid,
        sender: msg.sender.slice(0, 120),
        country: msg.country.slice(0, 16),
        text: msg.text.slice(0, 400),
        ...(typeof msg.giftCoins === "number" ? { giftCoins: msg.giftCoins } : {}),
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch {
      // keep optimistic local state
    }
  };

  const stopHostCamera = useCallback(() => {
    if (hostMediaStreamRef.current) {
      hostMediaStreamRef.current.getTracks().forEach((t) => t.stop());
      hostMediaStreamRef.current = null;
    }
    if (hostCameraRef.current) {
      hostCameraRef.current.srcObject = null;
    }
    setHostCameraStreamActive(false);
  }, []);

  useEffect(() => {
    if (!isSelfHosting || hostMediaMode !== "camera") {
      stopHostCamera();
      return;
    }
    let cancelled = false;
    const enableCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        hostMediaStreamRef.current = stream;
        if (hostCameraRef.current) {
          hostCameraRef.current.srcObject = stream;
          hostCameraRef.current.play().catch(() => {});
        }
        setHostCameraStreamActive(true);
      } catch {
        setHostCameraStreamActive(false);
      }
    };
    void enableCamera();
    return () => {
      cancelled = true;
      stopHostCamera();
    };
  }, [isSelfHosting, hostMediaMode, stopHostCamera]);

  const handleSeatCountChange = (delta: number) => {
    setSeatsCount((prev) => {
      const next = Math.max(4, Math.min(20, prev + delta));
      setGuestSeats((current) => {
        if (next > current.length) {
          const extras = Array.from({ length: next - current.length }, (_, offset) => {
            const seatIdx = current.length + offset;
            const preset = DEFAULT_VIP_GUEST_PROFILES[seatIdx % DEFAULT_VIP_GUEST_PROFILES.length];
            return {
              seatNumber: seatIdx + 1,
              id: `seat_${seatIdx + 1}`,
              occupied: false,
              isSelf: false,
              name: `VIP Seat #${seatIdx + 1}`,
              city: preset ? preset.city : "Global",
              avatarUrl: preset ? preset.avatarUrl : LOCAL_ASSETS.globalSkylinePoster,
              mode: "photo" as const,
              muted: false,
              speaking: false,
              coinsReceived: 0,
            };
          });
          return [...current, ...extras];
        }
        return current.slice(0, next);
      });
      return next;
    });
  };

  const toggleSeatMediaMode = (seatId: string) => {
    setGuestSeats((prev) =>
      prev.map((seat) =>
        seat.id === seatId
          ? { ...seat, mode: seat.mode === "camera" ? "photo" : "camera" }
          : seat
      )
    );
  };

  const toggleSeatMute = (seatId: string) => {
    setGuestSeats((prev) =>
      prev.map((seat) =>
        seat.id === seatId
          ? { ...seat, muted: !seat.muted, speaking: seat.muted }
          : seat
      )
    );
  };

  const handleJoinOrLeaveSeat = (seatId: string) => {
    const selfName = ownProfile?.displayName || userProfile?.displayName || "You · VIP";
    const selfAvatar = ownProfile?.avatarUrl || LOCAL_ASSETS.tavisNeonLogo;
    setGuestSeats((prev) =>
      prev.map((seat) => {
        if (seat.id !== seatId) return seat;
        if (seat.occupied && seat.isSelf) {
          return {
            ...seat,
            occupied: false,
            isSelf: false,
            name: `VIP Seat #${seat.seatNumber}`,
            city: "Open Seat",
            speaking: false,
          };
        }
        if (!seat.occupied) {
          return {
            ...seat,
            occupied: true,
            isSelf: true,
            name: selfName,
            city: userProfile?.continent || "Global",
            avatarUrl: selfAvatar,
            mode: "photo",
            muted: false,
            speaking: true,
          };
        }
        return seat;
      })
    );
  };

  const activeHostDisplayName = isSelfHosting
    ? ownProfile?.displayName || userProfile?.displayName || "You (VIP Host)"
    : activeStream.hostName;

  const activeHostAvatar = isSelfHosting
    ? ownProfile?.avatarUrl || LOCAL_ASSETS.tavisNeonLogo
    : activeStream.imageUrl;

  const selectedSeatObj = useMemo(
    () => guestSeats.find((s) => s.id === selectedRecipientId && s.occupied) || null,
    [guestSeats, selectedRecipientId]
  );

  const giftRecipient: GiftRecipientTarget = useMemo(() => {
    if (selectedSeatObj) {
      return {
        name: selectedSeatObj.name,
        isSelf: selectedSeatObj.isSelf,
        seatId: selectedSeatObj.id,
      };
    }
    return {
      name: activeHostDisplayName,
      isSelf: isSelfHosting,
      seatId: "host",
    };
  }, [selectedSeatObj, activeHostDisplayName, isSelfHosting]);

  const handleGift = async (gift: LuxuryGift) => {
    const ok = await onSendLuxuryGift(activeStream, gift, giftRecipient);
    if (!ok) return;

    setActiveBurstGift({ gift, recipientName: giftRecipient.name });
    setPkBonusLeft((prev) => ({
      ...prev,
      [activeStream.id]: (prev[activeStream.id] || 0) + gift.coins,
    }));

    if (giftRecipient.seatId && giftRecipient.seatId !== "host") {
      setGuestSeats((prev) =>
        prev.map((seat) =>
          seat.id === giftRecipient.seatId
            ? { ...seat, coinsReceived: seat.coinsReceived + gift.coins }
            : seat
        )
      );
    } else {
      setHostCoinsByStream((prev) => ({
        ...prev,
        [activeStream.id]: (prev[activeStream.id] || 0) + gift.coins,
      }));
    }

    const split = computeGiftSplit(gift.coins, coinEconomy);
    const giftMsg = {
      id: `gift_${Date.now()}`,
      sender: ownProfile?.displayName || userProfile?.displayName || "You",
      country: "VIP",
      text: `Sent ${gift.emoji} ${gift.name} (${gift.coins.toLocaleString()}c) → ${giftRecipient.name} (${coinEconomy.creatorSplitPct}% Creator · ${coinEconomy.founderSplitPct}% Commission = ${formatMoney(split.founderUsd, currencyCode)})`,
    };
    setChatMessages((prev) => [...prev.slice(-14), giftMsg]);
    void persistLiveRoomMessage({ ...giftMsg, giftCoins: gift.coins });
    window.setTimeout(() => setActiveBurstGift(null), 2400);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    setChatInput("");
    let finalText = clean;
    if (targetLanguage !== "English") {
      try {
        const res = await fetch("/api/ai/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: clean,
            targetLanguage,
            context: "live shopping stream comment",
          }),
        });
        const data = await res.json();
        if (res.ok && data.translatedText) {
          finalText = `${clean} → ${data.translatedText}`;
        }
      } catch {
        // fallback to original text
      }
    }
    const newMsg = {
      id: `msg_${Date.now()}`,
      sender: ownProfile?.displayName || userProfile?.displayName || "You",
      country: "LIVE",
      text: finalText,
    };
    setChatMessages((prev) => [...prev.slice(-12), newMsg]);
    void persistLiveRoomMessage(newMsg);
  };

  const leftScore = (activeStream.pkScoreLeft || 0) + (pkBonusLeft[activeStream.id] || 0);
  const rightScore = activeStream.pkScoreRight || 0;
  const totalPk = Math.max(1, leftScore + rightScore);
  const leftPct = Math.round((leftScore / totalPk) * 100);
  const commissionPct = coinEconomy.escrowCommissionPct ?? 1;
  const hostStageCoins =
    1850 + (hostCoinsByStream[activeStream.id] || 0) + (pkBonusLeft[activeStream.id] || 0);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Live Channel Switcher + Go LIVE Lock Gate + Coins Balance */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {LIVE_STREAMS.map((stream) => (
            <button
              key={stream.id}
              type="button"
              onClick={() => {
                setIsSelfHosting(false);
                setSelectedStreamId(stream.id);
                setSelectedRecipientId("host");
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
                !isSelfHosting && stream.id === activeStream.id
                  ? "bg-slate-950 text-white border-slate-950"
                  : "bg-white hover:bg-slate-50 text-slate-800 border-slate-200"
              }`}
            >
              <Radio className="w-3.5 h-3.5 text-[#800020]" />
              <span>{stream.hostName}</span>
              <span className="font-mono-num opacity-75">{stream.viewerCount.toLocaleString()}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!canGoLive) {
                setLiveUnlockInfoOpen(true);
                return;
              }
              setIsSelfHosting((v) => !v);
              setSelectedRecipientId("host");
            }}
            style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
            className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-md border border-white/25"
          >
            {canGoLive ? (
              <>
                <Radio className="w-4 h-4" style={{ color: "#FFFFFF" }} />
                <span>{isSelfHosting ? "End My VIP LIVE" : "Go LIVE (VIP Stage)"}</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" style={{ color: "#FFFFFF" }} />
                <span>Go LIVE ({followersCount.toLocaleString()}/1,000)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCoinsVault}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Coins className="w-4 h-4" />
            <span>Balance: {coinBalance.toLocaleString()} Coins · Top Up</span>
          </button>
        </div>
      </div>

      {/* 1,000-Follower LIVE Unlock Progress Banner (Shown cleanly when locked) */}
      {!canGoLive && (
        <div className="rounded-2xl bg-gradient-to-r from-[#28000A] via-[#4A0012] to-[#1A050B] text-white border border-amber-400/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/40 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-amber-200">
                Reach 1,000 followers to unlock LIVE hosting
              </p>
              <p className="text-[11px] text-white/75">
                You can watch rooms &amp; send gifts now. Hosting unlocks automatically at 1,000 followers (Founder/Admin unlocked).
              </p>
            </div>
          </div>
          <div className="w-full sm:w-64 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-white/80">LIVE Unlock Progress</span>
              <span className="font-mono-num text-amber-300">
                {followersCount.toLocaleString()} / 1,000 ({followerProgressPct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/50 overflow-hidden border border-white/15">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${followerProgressPct}%`,
                  background: "linear-gradient(90deg, #800020 0%, #B91C1C 60%, #FFD700 100%)",
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Luxury VIP Stage Group LIVE + Interactive Seat Gifting / Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Luxury VIP Stage (Host Spotlight + 5-15 Frosted-Glass Guest Seats) */}
        <div className="lg:col-span-7 relative rounded-3xl overflow-hidden bg-[#0E0307] border border-[#800020]/60 min-h-[600px] flex flex-col justify-between shadow-2xl">
          {/* Atmospheric Cinema Backdrop */}
          <img
            src={activeHostAvatar}
            alt={activeStream.title}
            loading={lowDataMode ? "lazy" : "eager"}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-25 blur-xl scale-110"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 18%, rgba(185, 28, 28, 0.35), rgba(14, 3, 7, 0.94) 68%)",
            }}
          />

          {/* 3D Animated Gift Burst */}
          {activeBurstGift && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
              <div className="animate-gift-burst px-6 py-4 rounded-3xl bg-slate-950/90 border-2 border-amber-400 text-center shadow-2xl">
                <span className="text-5xl block">{activeBurstGift.gift.emoji}</span>
                <span className="font-display text-lg font-extrabold text-amber-300 mt-1 block">
                  {activeBurstGift.gift.name} → {activeBurstGift.recipientName}
                </span>
                <span className="text-xs text-white block mt-0.5">
                  {coinEconomy.creatorSplitPct}% Recipient · {coinEconomy.founderSplitPct}% Commission to Founder Vault
                </span>
              </div>
            </div>
          )}

          {/* Top Bar: Room Info, Seat Expansion (5-15), PK Battle Bar */}
          <div className="relative z-10 p-4 sm:p-5 space-y-3 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <span
                  style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
                  className="px-2.5 py-0.5 rounded-md font-extrabold tracking-wide shadow border border-white/20"
                >
                  VIP STAGE LIVE
                </span>
                <span>{isSelfHosting ? "Your VIP Room" : activeStream.businessName}</span>
                <span aria-hidden="true">·</span>
                <span className="text-white/75">{activeStream.city}</span>
              </div>

              <div className="flex items-center gap-2">
                {/* 4 to 20 Seats Expander */}
                <div className="inline-flex items-center gap-1 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 px-2 py-1 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleSeatCountChange(-1)}
                    disabled={seatsCount <= 4}
                    className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    aria-label="Decrease seats"
                  >
                    -
                  </button>
                  <span className="px-1 font-mono-num">{seatsCount} Seats (4–20)</span>
                  <button
                    type="button"
                    onClick={() => handleSeatCountChange(1)}
                    disabled={seatsCount >= 20}
                    className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    aria-label="Expand seats up to 20"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShoppingBagOpen((o) => !o)}
                  className="relative min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
                  aria-label="Open Live Stream Shopping Bag"
                  title="Shop Featured Live Products via 5% Safe Escrow"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Shop ({1 + (vipStores.length > 0 ? vipStores.length : INITIAL_VIP_STORES.length)})</span>
                </button>

                <span className="inline-flex items-center gap-1 font-mono-num text-white/90">
                  <Users className="w-3.5 h-3.5 text-amber-300" />
                  {(activeStream.viewerCount + (isSelfHosting ? 142 : 0)).toLocaleString()}
                </span>
              </div>
            </div>

            {activeStream.pkOpponentName && !isSelfHosting && (
              <div className="p-2.5 rounded-2xl bg-black/55 backdrop-blur-sm space-y-1.5 text-xs border border-white/10">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-amber-300 flex items-center gap-1">
                    <Swords className="w-3.5 h-3.5" />
                    {activeStream.hostName}: {leftScore.toLocaleString()}c
                  </span>
                  <span className="text-sky-300">
                    {activeStream.pkOpponentName}: {rightScore.toLocaleString()}c
                  </span>
                </div>
                <div className="h-2 rounded-full bg-sky-500/40 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${leftPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* CENTERSTAGE: TOP-CENTER HOST SPOTLIGHT + 5-15 FROSTED-GLASS GUEST SEATS */}
          <div className="relative z-10 px-4 sm:px-5 py-2 space-y-4">
            {/* TOP-CENTER HOST SPOTLIGHT */}
            <div className="flex flex-col items-center">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSelectedRecipientId("host")}
                onKeyDown={(e) => e.key === "Enter" && setSelectedRecipientId("host")}
                className={`relative w-full max-w-[290px] rounded-3xl p-[3px] shadow-2xl cursor-pointer transition-transform ${
                  selectedRecipientId === "host" ? "scale-[1.02]" : "hover:scale-[1.01]"
                }`}
                style={{
                  background: "linear-gradient(135deg, #FFD700 0%, #800020 50%, #4A0012 100%)",
                }}
              >
                <div className="rounded-[21px] bg-[#14050A]/95 p-3.5 flex flex-col items-center text-center text-white relative overflow-hidden">
                  {/* HOST Crown Badge */}
                  <div className="w-full flex items-center justify-between mb-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider inline-flex items-center gap-1 text-amber-300 border border-amber-400/50"
                      style={{
                        background: "linear-gradient(135deg, #4A0012 0%, #800020 100%)",
                      }}
                    >
                      <Crown className="w-3 h-3 text-amber-300" />
                      <span>HOST SPOTLIGHT</span>
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-amber-300">
                      🪙 {hostStageCoins.toLocaleString()}
                    </span>
                  </div>

                  {/* Host Media Frame: Live Camera Video OR Audio-Only Photo Mode */}
                  {hostMediaMode === "camera" ? (
                    <div className="relative w-full h-36 rounded-2xl overflow-hidden border border-amber-400/40 bg-black">
                      {isSelfHosting && hostCameraStreamActive ? (
                        <video
                          ref={hostCameraRef}
                          autoPlay
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={activeHostAvatar}
                          alt={activeHostDisplayName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] font-bold text-emerald-300 inline-flex items-center gap-1">
                        <Video className="w-3 h-3" />
                        <span>Live Camera Video</span>
                      </span>
                    </div>
                  ) : (
                    <div className="py-2 flex flex-col items-center">
                      <div className="relative">
                        <span
                          className={`absolute -inset-1.5 rounded-full opacity-75 ${
                            !hostMuted ? "animate-ping" : ""
                          }`}
                          style={{
                            background:
                              "linear-gradient(135deg, rgba(255,215,0,0.45), rgba(185,28,28,0.45))",
                          }}
                        />
                        <img
                          src={activeHostAvatar}
                          alt={activeHostDisplayName}
                          referrerPolicy="no-referrer"
                          className="relative w-24 h-24 rounded-full object-cover border-[3px] border-amber-300 shadow-xl"
                        />
                      </div>
                      <span className="mt-2 px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-amber-200 inline-flex items-center gap-1">
                        <ImageIcon className="w-3 h-3" />
                        <span>Audio-Only Photo Mode</span>
                      </span>
                    </div>
                  )}

                  {/* Host Name + 1-Tap Camera / Photo Mode & Mic Controls */}
                  <div className="mt-2.5 flex items-center justify-center gap-1">
                    <span className="text-sm font-extrabold truncate max-w-[190px]">
                      {activeHostDisplayName}
                    </span>
                    <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />
                  </div>

                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setHostMediaMode((m) => (m === "camera" ? "photo" : "camera"));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {hostMediaMode === "camera" ? (
                        <>
                          <ImageIcon className="w-3 h-3 text-amber-300" />
                          <span>Switch to Photo</span>
                        </>
                      ) : (
                        <>
                          <Video className="w-3 h-3 text-emerald-300" />
                          <span>Switch to Camera</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setHostMuted((m) => !m);
                      }}
                      className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      aria-label={hostMuted ? "Unmute Host" : "Mute Host"}
                    >
                      {hostMuted ? (
                        <MicOff className="w-3 h-3 text-rose-400" />
                      ) : (
                        <Mic className="w-3 h-3 text-emerald-300" />
                      )}
                      <span>{hostMuted ? "Muted" : "Live Mic"}</span>
                    </button>
                  </div>

                  {selectedRecipientId === "host" && (
                    <span className="mt-1.5 text-[10px] font-bold text-amber-300">
                      ✓ Selected Gift Recipient
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 5 TO 15 FROSTED-GLASS GUEST SEATS GRID */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {guestSeats.map((seat) => {
                const isSelected = selectedRecipientId === seat.id && seat.occupied;
                return (
                  <div
                    key={seat.id}
                    onClick={() => {
                      if (seat.occupied) {
                        setSelectedRecipientId(seat.id);
                      } else {
                        handleJoinOrLeaveSeat(seat.id);
                      }
                    }}
                    className={`rounded-2xl p-2 bg-white/10 backdrop-blur-md border transition-all text-center text-white cursor-pointer flex flex-col items-center justify-between min-h-[112px] ${
                      isSelected
                        ? "border-amber-400 ring-2 ring-amber-400/50 bg-[#800020]/30"
                        : seat.occupied
                        ? "border-white/20 hover:border-amber-300/60"
                        : "border-dashed border-white/25 hover:border-white/50 bg-white/5"
                    }`}
                  >
                    {seat.occupied ? (
                      <>
                        <div className="w-full flex items-center justify-between text-[9px] text-white/75">
                          <span>#{seat.seatNumber}</span>
                          <span className="font-mono-num text-amber-300 font-bold">
                            {seat.coinsReceived}c
                          </span>
                        </div>

                        {/* Seat Avatar / Camera / Voice Ring */}
                        <div className="relative my-1">
                          {seat.speaking && !seat.muted && (
                            <span className="absolute -inset-1 rounded-full border-2 border-amber-400 animate-pulse" />
                          )}
                          {seat.mode === "camera" ? (
                            <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-emerald-400/70">
                              <img
                                src={seat.avatarUrl}
                                alt={seat.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <Video className="w-2.5 h-2.5 text-emerald-300 absolute bottom-0.5 right-0.5 drop-shadow" />
                            </div>
                          ) : (
                            <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-amber-300/80">
                              <img
                                src={seat.avatarUrl}
                                alt={seat.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                        </div>

                        <p className="text-[10px] font-bold truncate w-full">{seat.name}</p>

                        {/* 1-Tap Seat Camera/Photo & Mic Toggle */}
                        <div className="mt-1 flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSeatMediaMode(seat.id);
                            }}
                            className="p-1 rounded bg-black/40 hover:bg-black/65 text-[9px] cursor-pointer"
                            title={seat.mode === "camera" ? "Switch to Photo Mode" : "Switch to Camera Video"}
                            aria-label="Toggle seat camera or photo mode"
                          >
                            {seat.mode === "camera" ? (
                              <Video className="w-2.5 h-2.5 text-emerald-300" />
                            ) : (
                              <ImageIcon className="w-2.5 h-2.5 text-amber-300" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSeatMute(seat.id);
                            }}
                            className="p-1 rounded bg-black/40 hover:bg-black/65 text-[9px] cursor-pointer"
                            aria-label="Mute or unmute guest seat"
                          >
                            {seat.muted ? (
                              <MicOff className="w-2.5 h-2.5 text-rose-400" />
                            ) : (
                              <Mic className="w-2.5 h-2.5 text-emerald-300" />
                            )}
                          </button>
                          {seat.isSelf && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleJoinOrLeaveSeat(seat.id);
                              }}
                              className="p-1 rounded bg-rose-600/80 text-[9px] cursor-pointer"
                              aria-label="Leave seat"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center gap-1 text-white/70">
                        <div className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                          <Plus className="w-4 h-4 text-amber-300" />
                        </div>
                        <span className="text-[10px] font-bold">Take Seat #{seat.seatNumber}</span>
                        <span className="text-[9px] text-white/50 flex items-center gap-0.5">
                          <UserPlus className="w-2.5 h-2.5" />
                          <span>Cam/Photo</span>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Live Product Buy Strip */}
          <div className="relative z-10 p-4 sm:p-5 text-white space-y-3">
            <div>
              <span className="text-xs text-sky-300 font-semibold flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>
                  Real-time AI Live Translation: {activeStream.originalLanguage} &rarr;{" "}
                  {targetLanguage}
                </span>
              </span>
              <h2 className="font-display text-lg sm:text-xl font-bold mt-0.5">
                {isSelfHosting ? "Your VIP Interactive Broadcast Stage" : activeStream.title}
              </h2>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] text-slate-200 block">Featured Live Drop</span>
                <strong className="text-sm font-bold block">{activeStream.productTitle}</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShoppingBagOpen(true)}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  aria-label="Open Live Room Shopping Bag"
                >
                  <ShoppingBag className="w-4 h-4 text-amber-300" />
                  <span>Bag</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenEscrow({
                      id: activeStream.id,
                      title: activeStream.productTitle,
                      counterparty: activeStream.businessName,
                      unitPriceUsd: activeStream.priceUsd,
                      ctaLabel: "Buy Live 1-Tap",
                    })
                  }
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    Buy Live ({commissionPct}% Fee) · {formatMoney(activeStream.priceUsd, currencyCode)}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Floating In-Room Live Stream Shopping Bag Drawer (Stays inside stream) */}
          {shoppingBagOpen && (
            <div className="absolute inset-x-3 bottom-3 z-30 rounded-2xl bg-slate-950/95 backdrop-blur-md border border-amber-400/50 p-4 text-white shadow-2xl space-y-3 max-h-[360px] overflow-y-auto">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-amber-300" />
                  <div>
                    <strong className="text-xs sm:text-sm font-extrabold block">
                      Live Room Shopping Bag · {commissionPct}% Safe Escrow
                    </strong>
                    <span className="text-[10px] text-emerald-300 font-semibold block">
                      Buy featured items without leaving the live broadcast
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShoppingBagOpen(false)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  aria-label="Close Live Shopping Bag"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                {[
                  {
                    id: activeStream.id,
                    title: activeStream.productTitle,
                    seller: activeStream.businessName,
                    priceUsd: activeStream.priceUsd,
                    imageUrl: activeStream.imageUrl,
                    liveBadge: "Live On Stage Now",
                  },
                  ...(vipStores.length > 0 ? vipStores : INITIAL_VIP_STORES).map((s) => ({
                    id: s.id,
                    title: s.productTitle,
                    seller: s.storeName,
                    priceUsd: s.priceUsd,
                    imageUrl: s.imageUrl,
                    liveBadge: s.liveCameraVerified ? "100% Live Camera Verified" : "Verified Drop",
                  })),
                ].map((prod) => (
                  <div
                    key={prod.id}
                    className="p-2.5 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={prod.imageUrl}
                        alt={prod.title}
                        className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/20"
                      />
                      <div className="min-w-0">
                        <strong className="text-xs font-bold block truncate">{prod.title}</strong>
                        <span className="text-[10px] text-zinc-300 block truncate">
                          {prod.seller} · {prod.liveBadge}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenEscrow({
                          id: prod.id,
                          title: prod.title,
                          counterparty: prod.seller,
                          unitPriceUsd: prod.priceUsd,
                          ctaLabel: "Order Live · 5% Safe Escrow",
                        })
                      }
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold shrink-0 cursor-pointer"
                    >
                      Buy {formatMoney(prod.priceUsd, currencyCode)}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: Luxury 3D Seat-to-Seat Gift Tray & Live Multilingual Chat */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-950 flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#800020]" />
                <span>Send 3D Luxury Gift</span>
              </h3>
              <span className="text-[11px] font-bold text-[#800020]">
                {coinEconomy.creatorSplitPct}% Recipient · {coinEconomy.founderSplitPct}% Commission
              </span>
            </div>

            {/* Active Seat-to-Seat Recipient Indicator */}
            <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
              <span className="text-slate-700 font-semibold">
                Gifting to: <strong className="text-slate-950">{giftRecipient.name}</strong>
              </span>
              <span className="text-[10px] font-bold text-amber-800">
                Tap Host or any Seat
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LUXURY_GIFTS.map((gift) => {
                const split = computeGiftSplit(gift.coins, coinEconomy);
                return (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() => void handleGift(gift)}
                    className="p-3 rounded-2xl border border-slate-200 hover:border-[#800020] bg-slate-50 hover:bg-rose-50/60 text-center transition-colors cursor-pointer"
                  >
                    <span className="text-2xl block">{gift.emoji}</span>
                    <span className="text-xs font-bold text-slate-950 block mt-1">{gift.name}</span>
                    <span className="font-mono-num text-[11px] font-bold text-[#800020] block">
                      {gift.coins.toLocaleString()}c
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {formatMoney(split.totalUsd, currencyCode)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-5 flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Live Multilingual Chat ({targetLanguage})</span>
              </span>
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                {chatMessages.map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <span className="font-bold text-slate-950">{m.sender}</span>
                    <p className="text-slate-700 mt-0.5">{m.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSendChat}
              className="flex items-center gap-2 pt-2 border-t border-slate-100"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Chat in any language (auto-translated to ${targetLanguage})...`}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Go LIVE Unlock Requirement Modal */}
      {liveUnlockInfoOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-zinc-950 border border-[#800020] p-6 text-center text-white space-y-4 shadow-2xl">
            <div
              className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border border-amber-400/50"
              style={{
                background: "linear-gradient(135deg, #4A0012 0%, #800020 55%, #B91C1C 100%)",
              }}
            >
              <Lock className="w-7 h-7 text-amber-300" />
            </div>
            <h3 className="font-display text-lg font-extrabold">
              Go LIVE Locked Under 1,000 Followers
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Reach 1,000 followers to unlock hosting your own Luxury VIP Stage room. Founder &amp;
              Admin accounts unlock automatically.
            </p>
            <div className="space-y-1.5 text-left">
              <div className="flex justify-between text-[11px] font-bold text-zinc-300">
                <span>Reach 1,000 followers to unlock LIVE</span>
                <span className="font-mono-num text-amber-300">
                  {followersCount.toLocaleString()} / 1,000
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${followerProgressPct}%`,
                    background: "linear-gradient(90deg, #800020 0%, #B91C1C 60%, #FFD700 100%)",
                  }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveUnlockInfoOpen(false)}
              className="w-full min-h-[42px] rounded-xl bg-white text-black text-xs font-extrabold cursor-pointer"
            >
              Got It — Keep Watching VIP Stage
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
