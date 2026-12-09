import React, { useMemo, useState } from "react";
import {
  BadgeCheck,
  Crown,
  MessageSquare,
  Play,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  CreatorPublicProfile,
  formatCompactNumber,
  normalizeHandle,
} from "../data/creatorDirectory";

export type UserListTab = "friends" | "following" | "followers";

interface UserListDiscoveryModalProps {
  isOpen: boolean;
  initialTab: UserListTab;
  subjectName?: string;
  creators: CreatorPublicProfile[];
  followedHandles: Record<string, boolean>;
  onClose: () => void;
  onToggleFollow: (handle: string) => void;
  onOpenCreatorProfile: (creator: CreatorPublicProfile) => void;
  onMessageCreator: (creator: CreatorPublicProfile) => void;
  onSwitchToFollowingFeed?: () => void;
}

export const UserListDiscoveryModal: React.FC<UserListDiscoveryModalProps> = ({
  isOpen,
  initialTab,
  subjectName,
  creators,
  followedHandles,
  onClose,
  onToggleFollow,
  onOpenCreatorProfile,
  onMessageCreator,
  onSwitchToFollowingFeed,
}) => {
  const [activeTab, setActiveTab] = useState<UserListTab>(initialTab);
  const [query, setQuery] = useState("");

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  const filteredCreators = useMemo(() => {
    const q = query.trim().toLowerCase();
    return creators.filter((c) => {
      const handleKey = c.handle;
      const normKey = normalizeHandle(c.handle);
      const isFollowed = Boolean(followedHandles[handleKey] || followedHandles[normKey]);

      if (activeTab === "following" && !isFollowed) return false;
      if (activeTab === "followers" && !c.isFollowerOfMe) return false;

      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.roleLabel.toLowerCase().includes(q)
      );
    });
  }, [creators, followedHandles, activeTab, query]);

  if (!isOpen) return null;

  const followingCount = creators.filter(
    (c) => followedHandles[c.handle] || followedHandles[normalizeHandle(c.handle)]
  ).length;
  const followersCount = creators.filter((c) => c.isFollowerOfMe).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
      <div className="bg-zinc-950 text-white border border-[#FFD700]/35 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-black border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-5 h-5 text-[#FFD700] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold truncate">
                {subjectName
                  ? `${subjectName}'s Network`
                  : "TAVIS Friends & Creator Discovery"}
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                Tap any creator to view their full profile, videos &amp; direct message
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Friends & Discovery"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs + Search */}
        <div className="p-4 sm:p-5 bg-zinc-950 border-b border-white/10 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-zinc-900 border border-white/10 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab("friends")}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  activeTab === "friends"
                    ? "bg-[#FFD700] text-black"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                All Creators ({creators.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("following")}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  activeTab === "following"
                    ? "bg-[#FFD700] text-black"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                Following ({followingCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("followers")}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  activeTab === "followers"
                    ? "bg-[#FFD700] text-black"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                Followers ({followersCount})
              </button>
            </div>

            {onSwitchToFollowingFeed && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSwitchToFollowingFeed();
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/50 text-[#00E5FF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-[#00E5FF]" />
                <span>Friends Video Feed</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-black border border-white/15">
            <Search className="w-4 h-4 text-[#00E5FF] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by @userID, creator name, city, or specialty..."
              className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Interactive User List */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/10">
          {filteredCreators.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Users className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-sm font-bold text-white">No users found</p>
              <p className="text-xs text-zinc-400">
                Try clearing your search or explore All Creators to follow global VIP partners.
              </p>
            </div>
          ) : (
            filteredCreators.map((creator) => {
              const isFollowed = Boolean(
                followedHandles[creator.handle] ||
                  followedHandles[normalizeHandle(creator.handle)]
              );
              const followerCount = creator.baseFollowers + (isFollowed ? 1 : 0);

              return (
                <div
                  key={creator.handle}
                  onClick={() => onOpenCreatorProfile(creator)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpenCreatorProfile(creator);
                    }
                  }}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      {creator.avatarUrl ? (
                        <img
                          src={creator.avatarUrl}
                          alt={creator.displayName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-full object-cover border-2 border-[#FFD700]"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-black border-2 border-[#FFD700] text-[#FFD700] flex items-center justify-center font-display text-lg font-extrabold">
                          {creator.displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      {creator.verifiedVip && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FFD700] text-black flex items-center justify-center border border-black">
                          <Crown className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-sm font-bold text-white truncate">
                          {creator.displayName}
                        </span>
                        {creator.verifiedVip && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] font-mono-num text-[#FFD700] truncate">
                        {creator.handle} · {formatCompactNumber(followerCount)} Followers
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {creator.city} · {creator.bio}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                        onMessageCreator(creator);
                      }}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-[#00E5FF] flex items-center justify-center cursor-pointer"
                      aria-label={`Message ${creator.displayName}`}
                      title="Direct Message"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFollow(creator.handle);
                      }}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        isFollowed
                          ? "bg-zinc-800 border border-[#00E5FF]/50 text-[#00E5FF]"
                          : "bg-[#FFD700] hover:bg-amber-300 text-black"
                      }`}
                    >
                      {isFollowed ? (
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
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
