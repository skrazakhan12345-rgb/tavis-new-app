import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Camera,
  Clock,
  Coins,
  Crown,
  Flame,
  Heart,
  Loader2,
  Mic,
  Play,
  Search,
  ShieldCheck,
  Store,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import type { FactoryListing, VideoPost, WorkerProfile } from "../data/tavisData";
import type { VipStorefront } from "../types/user";
import type { CreatorPublicProfile } from "../data/creatorDirectory";
import { formatCompactNumber, normalizeHandle } from "../data/creatorDirectory";
import { formatMoney } from "../data/currencies";
import type { EscrowTargetItem } from "./EscrowCheckoutModal";

const RECENT_SEARCHES_KEY = "tavis_recent_searches_v1";

const TRENDING_DISCOVERIES = [
  "Samarkand Silk Road Ceramics",
  "Almaty Skyline & Fintech",
  "Certified Solar Engineers",
  "Factory Direct Organic Cotton",
  "Tashkent Chorsu Bazaar",
  "4K Creator Studio Hardware",
  "Dubai Marina Luxury Deals",
  "Global Wholesale Electronics",
];

interface TikTokSearchModalProps {
  isOpen: boolean;
  initialQuery?: string;
  posts: VideoPost[];
  liveSearchResults: VideoPost[];
  isSearchingLive: boolean;
  creators: CreatorPublicProfile[];
  workers: WorkerProfile[];
  factories: FactoryListing[];
  vipStores: VipStorefront[];
  currencyCode: string;
  followedHandles: Record<string, boolean>;
  onClose: () => void;
  onQueryChange: (q: string) => void;
  onSelectVideo: (post: VideoPost) => void;
  onOpenCreatorProfile: (handleOrName: string, sourcePost?: VideoPost) => void;
  onToggleFollow: (handle: string) => void;
  onOpenEscrow: (item: EscrowTargetItem) => void;
  onOpenCommunityHub: () => void;
  onOpenTradeHub: () => void;
  onOpenWallet: () => void;
  onOpenCoins: () => void;
  onOpenLibrary: () => void;
  onOpenFounderPortal: () => void;
}

export const TikTokSearchModal: React.FC<TikTokSearchModalProps> = ({
  isOpen,
  initialQuery = "",
  posts,
  liveSearchResults,
  isSearchingLive,
  creators,
  workers,
  factories,
  vipStores,
  currencyCode,
  followedHandles,
  onClose,
  onQueryChange,
  onSelectVideo,
  onOpenCreatorProfile,
  onToggleFollow,
  onOpenEscrow,
  onOpenCommunityHub,
  onOpenTradeHub,
  onOpenWallet,
  onOpenCoins,
  onOpenLibrary,
  onOpenFounderPortal,
}) => {
  const [inputVal, setInputVal] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<"all" | "videos" | "shops" | "jobs" | "live" | "people">("all");
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    if (typeof window === "undefined") return ["Almaty Skyline", "Worker Skill Reel", "Factory Textiles"];
    try {
      const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return ["Almaty Skyline", "Worker Skill Reel", "Factory Textiles"];
  });
  const [listeningVoice, setListeningVoice] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setInputVal(initialQuery);
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen, initialQuery]);

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleApplyQuery = (q: string) => {
    setInputVal(q);
    onQueryChange(q);
    if (q.trim()) saveRecentSearch(q);
  };

  const handleVoiceSearch = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    if (typeof SpeechRec === "function") {
      try {
        const rec = new (SpeechRec as new () => {
          lang: string;
          interimResults: boolean;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        })();
        rec.lang = "en-US";
        rec.interimResults = false;
        setListeningVoice(true);
        rec.onresult = (ev) => {
          const text = ev.results?.[0]?.[0]?.transcript || "";
          if (text) handleApplyQuery(text);
          setListeningVoice(false);
        };
        rec.onerror = () => setListeningVoice(false);
        rec.onend = () => setListeningVoice(false);
        rec.start();
        return;
      } catch {
        setListeningVoice(false);
      }
    }
    handleApplyQuery("Silk Road Textiles");
  };

  const handleVisualSearchPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const guessedKeyword =
      file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[_-]+/g, " ")
        .trim() || "Wholesale Showcase";
    handleApplyQuery(guessedKeyword);
    e.target.value = "";
  };

  const trimmed = inputVal.trim();
  const qLower = trimmed.toLowerCase();

  const matchingVideos = useMemo(() => {
    if (!trimmed) return posts.slice(0, 12);
    if (liveSearchResults.length > 0) return liveSearchResults;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(qLower) ||
        p.description.toLowerCase().includes(qLower) ||
        p.creatorHandle.toLowerCase().includes(qLower) ||
        p.creatorName.toLowerCase().includes(qLower) ||
        p.city.toLowerCase().includes(qLower) ||
        p.continent.toLowerCase().includes(qLower)
    );
  }, [trimmed, qLower, liveSearchResults, posts]);

  const matchingCreators = useMemo(() => {
    if (!trimmed) return creators.slice(0, 8);
    return creators.filter(
      (c) =>
        c.displayName.toLowerCase().includes(qLower) ||
        c.handle.toLowerCase().includes(qLower) ||
        c.roleLabel.toLowerCase().includes(qLower) ||
        c.city.toLowerCase().includes(qLower) ||
        c.continent.toLowerCase().includes(qLower)
    );
  }, [trimmed, qLower, creators]);

  const matchingWorkers = useMemo(() => {
    if (!trimmed) return workers.slice(0, 4);
    return workers.filter(
      (w) =>
        w.name.toLowerCase().includes(qLower) ||
        w.skill.toLowerCase().includes(qLower) ||
        w.city.toLowerCase().includes(qLower)
    );
  }, [trimmed, qLower, workers]);

  const matchingStores = useMemo(() => {
    if (!trimmed) return vipStores.slice(0, 4);
    return vipStores.filter(
      (s) =>
        s.storeName.toLowerCase().includes(qLower) ||
        s.productTitle.toLowerCase().includes(qLower) ||
        s.continent.toLowerCase().includes(qLower)
    );
  }, [trimmed, qLower, vipStores]);

  const matchingFactories = useMemo(() => {
    if (!trimmed) return factories.slice(0, 4);
    return factories.filter(
      (f) =>
        f.companyName.toLowerCase().includes(qLower) ||
        f.specialty.toLowerCase().includes(qLower) ||
        f.city.toLowerCase().includes(qLower) ||
        f.continent.toLowerCase().includes(qLower)
    );
  }, [trimmed, qLower, factories]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handleVisualSearchPick}
        className="hidden"
      />

      {/* Top TikTok Search Header */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleApplyQuery(inputVal);
        }}
        className="px-3 py-2.5 border-b border-white/10 flex items-center gap-2 bg-black shrink-0"
      >
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] min-w-[40px] rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
          aria-label="Back to video feed"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 h-10 px-3 rounded-lg bg-zinc-900 border border-white/10 focus-within:border-white/30 flex items-center gap-2">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => {
              setInputVal(e.target.value);
              onQueryChange(e.target.value);
            }}
            placeholder="Search videos, creators, workers, factories..."
            className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          {inputVal && (
            <button
              type="button"
              onClick={() => handleApplyQuery("")}
              className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="p-1 text-zinc-300 hover:text-white cursor-pointer"
            aria-label="Search by photo"
            title="Visual photo search"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleVoiceSearch}
            className={`p-1 cursor-pointer ${
              listeningVoice ? "text-[#FE2C55] animate-pulse" : "text-zinc-300 hover:text-white"
            }`}
            aria-label="Voice search"
            title="Voice search"
          >
            <Mic className="w-4 h-4" />
          </button>
        </div>

        <button
          type="submit"
          className="px-2.5 py-2 text-sm font-bold text-[#FE2C55] hover:text-rose-400 cursor-pointer shrink-0"
        >
          Search
        </button>
      </form>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        {!trimmed ? (
          <div className="max-w-2xl mx-auto p-4 space-y-6">
            {/* Quick Marketplace & Super-App Jump Row */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCommunityHub();
                }}
                className="shrink-0 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Store className="w-3.5 h-3.5 text-[#00F2EA]" />
                <span>5-in-1 Hub</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTradeHub();
                }}
                className="shrink-0 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>Trade &amp; Workers</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWallet();
                }}
                className="shrink-0 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Safe Escrow</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCoins();
                }}
                className="shrink-0 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>VIP Coins</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLibrary();
                }}
                className="shrink-0 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                <span>Library</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFounderPortal();
                }}
                className="shrink-0 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>Founder Portal</span>
              </button>
            </div>

            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
                  <span>Recent searches</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRecentSearches([]);
                      try {
                        window.localStorage.removeItem(RECENT_SEARCHES_KEY);
                      } catch {
                        // ignore
                      }
                    }}
                    className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    Clear all
                  </button>
                </div>
                <div className="space-y-1">
                  {recentSearches.map((term) => (
                    <div
                      key={term}
                      className="flex items-center justify-between py-2 px-1 rounded-lg hover:bg-zinc-900/80"
                    >
                      <button
                        type="button"
                        onClick={() => handleApplyQuery(term)}
                        className="flex-1 flex items-center gap-3 text-left text-sm text-zinc-200 cursor-pointer"
                      >
                        <Clock className="w-4 h-4 text-zinc-500 shrink-0" />
                        <span className="truncate">{term}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRecentSearches((prev) => prev.filter((item) => item !== term))
                        }
                        className="p-1.5 text-zinc-500 hover:text-white cursor-pointer"
                        aria-label={`Remove ${term}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* You May Like / Trending Queries */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-zinc-400">You may like</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {TRENDING_DISCOVERIES.map((topic, i) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => handleApplyQuery(topic)}
                    className="py-2.5 px-2.5 rounded-lg hover:bg-zinc-900 flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    {i < 3 ? (
                      <Flame className="w-4 h-4 text-[#FE2C55] shrink-0" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 mx-1 shrink-0" />
                    )}
                    <span className="text-sm font-medium text-zinc-100 truncate">{topic}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto flex flex-col">
            {/* Discovery Tabs: Top | Videos | Users | Marketplace */}
            <div className="sticky top-0 z-10 bg-black border-b border-white/10 px-4 flex items-center gap-6 text-sm font-bold overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "videos", label: `Videos (${matchingVideos.length})` },
                  { id: "shops", label: `Shops & Products (${matchingStores.length + matchingFactories.length})` },
                  { id: "jobs", label: `Jobs (${matchingWorkers.length})` },
                  { id: "live", label: `Live (${liveSearchResults.length})` },
                  { id: "people", label: `People (${matchingCreators.length})` },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative py-3 whitespace-nowrap cursor-pointer ${
                      active ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 inset-x-0 h-0.5 bg-white rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-3 sm:p-4 space-y-6">
              {isSearchingLive && (
                <div className="py-3 flex items-center justify-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-[#FE2C55]" />
                  <span>Fetching global videos &amp; live results for &ldquo;{trimmed}&rdquo;...</span>
                </div>
              )}

              {/* People Section */}
              {(activeTab === "people" || (activeTab === "all" && matchingCreators.length > 0)) && (
                <div className="space-y-2.5">
                  {activeTab === "all" && (
                    <h4 className="text-xs font-bold text-zinc-400 px-1">People</h4>
                  )}
                  <div className="space-y-2">
                    {(activeTab === "all" ? matchingCreators.slice(0, 3) : matchingCreators).map(
                      (creator) => {
                        const isFol = Boolean(
                          followedHandles[creator.handle] ||
                            followedHandles[normalizeHandle(creator.handle)]
                        );
                        return (
                          <div
                            key={creator.handle}
                            className="p-2.5 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => onOpenCreatorProfile(creator.handle)}
                              className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                            >
                              {creator.avatarUrl ? (
                                <img
                                  src={creator.avatarUrl}
                                  alt={creator.displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-11 h-11 rounded-full object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-full bg-zinc-800 border border-white/15 flex items-center justify-center font-display font-bold text-white shrink-0">
                                  {creator.displayName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <span className="text-sm font-bold text-white truncate">
                                    {creator.displayName}
                                  </span>
                                  {creator.verifiedVip && (
                                    <BadgeCheck className="w-3.5 h-3.5 text-[#20D5EC] shrink-0" />
                                  )}
                                </div>
                                <p className="text-xs text-zinc-400 truncate">
                                  {creator.handle} · {formatCompactNumber(creator.baseFollowers)} followers
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => onToggleFollow(creator.handle)}
                              className={`min-h-[34px] px-4 py-1.5 rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                                isFol
                                  ? "bg-zinc-800 text-zinc-200 border border-white/15"
                                  : "bg-[#FE2C55] hover:bg-rose-600 text-white"
                              }`}
                            >
                              {isFol ? (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Following</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-3.5 h-3.5" />
                                  <span>Follow</span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

              {/* Videos Grid (Top or Videos tab) */}
              {/* Videos Section */}
              {(activeTab === "videos" || (activeTab === "all" && matchingVideos.length > 0)) && (
                <div className="space-y-2.5">
                  {activeTab === "all" && (
                    <h4 className="text-xs font-bold text-zinc-400 px-1">Videos</h4>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {matchingVideos.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onSelectVideo(post)}
                        className="group relative aspect-[9/16] rounded-lg overflow-hidden bg-zinc-900 text-left cursor-pointer"
                      >
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
                        <div className="absolute bottom-2 left-2 right-2 space-y-1">
                          <p className="text-xs font-semibold text-white line-clamp-2 leading-snug">
                            {post.title}
                          </p>
                          <div className="flex items-center justify-between text-[11px] text-zinc-300">
                            <span className="truncate">{post.creatorHandle}</span>
                            <span className="inline-flex items-center gap-0.5 shrink-0">
                              <Heart className="w-3 h-3" />
                              <span>{formatCompactNumber(post.likes)}</span>
                            </span>
                          </div>
                        </div>
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/55 text-[10px] font-bold text-white inline-flex items-center gap-1">
                          <Play className="w-2.5 h-2.5 fill-white" />
                          <span>{post.globalViews || "HD"}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Shops & Products Tab */}
              {(activeTab === "shops" || (activeTab === "all" && (matchingStores.length > 0 || matchingFactories.length > 0))) && (
                <div className="space-y-3">
                  {activeTab === "all" && (
                    <h4 className="text-xs font-bold text-zinc-400 px-1">Shops &amp; Products</h4>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {matchingStores.map((s) => (
                      <div
                        key={s.id}
                        className="p-3 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{s.storeName}</p>
                          <p className="text-[11px] text-zinc-400 truncate">{s.productTitle}</p>
                          <p className="text-xs font-bold text-[#00F2EA] mt-0.5">
                            {formatMoney(s.priceUsd, currencyCode)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenEscrow({
                              id: s.id,
                              title: s.productTitle,
                              counterparty: s.storeName,
                              unitPriceUsd: s.priceUsd,
                              ctaLabel: "Buy Now",
                            });
                          }}
                          className="px-3 py-1.5 rounded-md bg-white text-black hover:bg-zinc-200 text-xs font-bold shrink-0 cursor-pointer"
                        >
                          Buy Now
                        </button>
                      </div>
                    ))}

                    {matchingFactories.map((f) => (
                      <div
                        key={f.id}
                        className="p-3 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{f.companyName}</p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {f.specialty} · {f.city}
                          </p>
                          <p className="text-xs font-bold text-[#FFD700] mt-0.5">
                            {formatMoney(f.unitPriceUsd, currencyCode)} / unit
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenEscrow({
                              id: f.id,
                              title: `${f.companyName} · ${f.specialty}`,
                              counterparty: f.companyName,
                              unitPriceUsd: f.unitPriceUsd,
                              ctaLabel: "Buy Wholesale",
                            });
                          }}
                          className="px-3 py-1.5 rounded-md bg-[#FFD700] text-black hover:bg-amber-300 text-xs font-bold shrink-0 cursor-pointer"
                        >
                          Order
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Jobs Tab */}
              {(activeTab === "jobs" || (activeTab === "all" && matchingWorkers.length > 0)) && (
                <div className="space-y-3">
                  {activeTab === "all" && (
                    <h4 className="text-xs font-bold text-zinc-400 px-1">Jobs &amp; Workers</h4>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {matchingWorkers.map((w) => (
                      <div
                        key={w.id}
                        className="p-3 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-xs font-bold text-white truncate">{w.name}</p>
                            <BadgeCheck className="w-3.5 h-3.5 text-[#20D5EC] shrink-0" />
                          </div>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {w.skill} · {w.city}
                          </p>
                          <p className="text-xs font-bold text-[#FFD700] mt-0.5">
                            {formatMoney(w.dailyUsd, currencyCode)} / day
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenEscrow({
                              id: w.id,
                              title: `Hire ${w.name} (${w.skill})`,
                              counterparty: w.name,
                              unitPriceUsd: w.dailyUsd,
                              ctaLabel: "Hire Now",
                            });
                          }}
                          className="px-3 py-1.5 rounded-md bg-[#FE2C55] hover:bg-rose-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                        >
                          Hire Now
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Live Tab */}
              {(activeTab === "live" || (activeTab === "all" && liveSearchResults.length > 0)) && (
                <div className="space-y-3">
                  {activeTab === "all" && (
                    <h4 className="text-xs font-bold text-zinc-400 px-1">Live Broadcasts</h4>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    {liveSearchResults.map((post) => (
                      <button
                        key={`live_${post.id}`}
                        type="button"
                        onClick={() => onSelectVideo(post)}
                        className="p-3 rounded-xl bg-zinc-950 border border-rose-600/40 text-left cursor-pointer space-y-1"
                      >
                        <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
                          LIVE STREAM
                        </span>
                        <p className="text-xs font-bold text-white truncate">{post.title}</p>
                        <p className="text-[11px] text-zinc-400 truncate">{post.creatorName}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
