import React, { useEffect, useMemo, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import {
  CornerDownRight,
  Heart,
  KeyRound,
  MessageCircleOff,
  Send,
  Shield,
  Smile,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  auth,
  db,
  FOUNDER_OWNER_EMAIL,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from "../firebase";

export interface InteractiveCommentItem {
  id: string;
  postId: string;
  authorUid: string;
  authorName: string;
  authorHandle?: string;
  text: string;
  sticker?: string;
  parentCommentId?: string;
  replyToAuthor?: string;
  likesCount: number;
  createdAtMs: number;
}

interface VideoCommentsModalProps {
  postId: string | null;
  commentsDisabled?: boolean;
  currentUid: string;
  currentUserName: string;
  currentUserHandle?: string;
  isFounderSignedIn?: boolean;
  onClose: () => void;
  onOpenCreatorProfile?: (authorName: string) => void;
  onCommentsCountChange?: (postId: string, count: number) => void;
}

const QUICK_EMOJIS = ["🔥", "❤️", "👏", "😂", "🙌", "💎", "🚀", "🤝", "💰", "🌍"];

const TAVIS_STICKERS = [
  "👑 VIP Deal",
  "🤝 Safe Escrow",
  "🚚 Fast Ship",
  "🌟 10/10 Quality",
  "🏭 Factory Direct",
  "🔥 Trending Reel",
];

const LOCAL_COMMENTS_STORAGE_KEY = "tavis_local_comments_v2";
const LOCAL_LIKED_COMMENTS_KEY = "tavis_liked_comments_v2";

function loadLocalComments(): Record<string, InteractiveCommentItem[]> {
  try {
    const raw = window.localStorage.getItem(LOCAL_COMMENTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, InteractiveCommentItem[]>) : {};
  } catch {
    return {};
  }
}

function saveLocalComments(map: Record<string, InteractiveCommentItem[]>) {
  try {
    window.localStorage.setItem(LOCAL_COMMENTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export const VideoCommentsModal: React.FC<VideoCommentsModalProps> = ({
  postId,
  commentsDisabled = false,
  currentUid,
  currentUserName,
  currentUserHandle = "@tavis_vip",
  isFounderSignedIn = false,
  onClose,
  onOpenCreatorProfile,
  onCommentsCountChange,
}) => {
  const [cloudComments, setCloudComments] = useState<InteractiveCommentItem[]>([]);
  const [localMap, setLocalMap] = useState<Record<string, InteractiveCommentItem[]>>(() =>
    loadLocalComments()
  );
  const [likedCommentIds, setLikedCommentIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(LOCAL_LIKED_COMMENTS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const [commentInput, setCommentInput] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [replyTarget, setReplyTarget] = useState<InteractiveCommentItem | null>(null);
  const [founderPinOpen, setFounderPinOpen] = useState(false);
  const [founderPinValue, setFounderPinValue] = useState("");
  const [founderUnlockedByPin, setFounderUnlockedByPin] = useState(false);
  const [founderPinError, setFounderPinError] = useState<string | null>(null);
  const [pendingDeleteCommentId, setPendingDeleteCommentId] = useState<string | null>(null);

  const safePostDocId = useMemo(
    () => (postId ? postId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120) : ""),
    [postId]
  );

  useEffect(() => {
    if (!postId || !safePostDocId || !isFirebaseConfigured) {
      setCloudComments([]);
      return;
    }

    const q = query(
      collection(db, "video_posts", safePostDocId, "comments"),
      orderBy("createdAtMs", "desc"),
      limit(80)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => d.data() as InteractiveCommentItem);
        setCloudComments(docs);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `video_posts/${safePostDocId}/comments`);
        } catch {
          // fallback cleanly to local comments if unauthenticated or offline
        }
      }
    );
    return () => unsub();
  }, [postId, safePostDocId]);

  const combinedComments = useMemo(() => {
    if (!postId) return [];
    const locals = localMap[postId] || [];
    const byId = new Map<string, InteractiveCommentItem>();
    for (const c of locals) byId.set(c.id, c);
    for (const c of cloudComments) byId.set(c.id, c);
    return Array.from(byId.values()).sort((a, b) => a.createdAtMs - b.createdAtMs);
  }, [postId, localMap, cloudComments]);

  useEffect(() => {
    if (postId && onCommentsCountChange) {
      onCommentsCountChange(postId, combinedComments.length);
    }
  }, [postId, combinedComments.length, onCommentsCountChange]);

  if (!postId) return null;

  const isFounderEmail =
    isFounderSignedIn || auth.currentUser?.email === FOUNDER_OWNER_EMAIL;
  const canModerateAny = isFounderEmail || founderUnlockedByPin;

  const persistComment = async (text: string, sticker?: string) => {
    const cleanText = text.trim().slice(0, 500);
    if (!cleanText && !sticker) return;
    const commentId = `comm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const activeUid = auth.currentUser?.uid || currentUid || "guest_member";
    const newItem: InteractiveCommentItem = {
      id: commentId,
      postId: safePostDocId,
      authorUid: activeUid,
      authorName: currentUserName || "You (TAVIS VIP)",
      authorHandle: currentUserHandle || "@tavis_vip",
      text: cleanText || sticker || "",
      ...(sticker ? { sticker } : {}),
      ...(replyTarget
        ? {
            parentCommentId: replyTarget.parentCommentId || replyTarget.id,
            replyToAuthor: replyTarget.authorName,
          }
        : {}),
      likesCount: 0,
      createdAtMs: Date.now(),
    };

    setLocalMap((prev) => {
      const next = {
        ...prev,
        [postId]: [...(prev[postId] || []), newItem],
      };
      saveLocalComments(next);
      return next;
    });

    setCommentInput("");
    setReplyTarget(null);
    setShowEmojiPicker(false);
    setShowStickerPicker(false);

    if (isFirebaseConfigured && auth.currentUser) {
      try {
        await setDoc(doc(db, "video_posts", safePostDocId, "comments", commentId), {
          ...newItem,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `video_posts/${safePostDocId}/comments/${commentId}`
          );
        } catch {
          // preserved cleanly locally
        }
      }
    }
  };

  const handleToggleLikeComment = async (comment: InteractiveCommentItem) => {
    const already = Boolean(likedCommentIds[comment.id]);
    const nextLiked = { ...likedCommentIds, [comment.id]: !already };
    setLikedCommentIds(nextLiked);
    try {
      window.localStorage.setItem(LOCAL_LIKED_COMMENTS_KEY, JSON.stringify(nextLiked));
    } catch {
      // ignore
    }

    const delta = already ? -1 : 1;
    setLocalMap((prev) => {
      const list = prev[postId] || [];
      const next = {
        ...prev,
        [postId]: list.map((c) =>
          c.id === comment.id
            ? { ...c, likesCount: Math.max(0, (c.likesCount || 0) + delta) }
            : c
        ),
      };
      saveLocalComments(next);
      return next;
    });

    if (isFirebaseConfigured && auth.currentUser && !already) {
      try {
        await updateDoc(doc(db, "video_posts", safePostDocId, "comments", comment.id), {
          likesCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // local optimistic state remains active
      }
    }
  };

  const executeDeleteComment = async (commentId: string) => {
    setLocalMap((prev) => {
      const next = {
        ...prev,
        [postId]: (prev[postId] || []).filter(
          (c) => c.id !== commentId && c.parentCommentId !== commentId
        ),
      };
      saveLocalComments(next);
      return next;
    });
    setCloudComments((prev) =>
      prev.filter((c) => c.id !== commentId && c.parentCommentId !== commentId)
    );

    if (isFirebaseConfigured && auth.currentUser) {
      try {
        await deleteDoc(doc(db, "video_posts", safePostDocId, "comments", commentId));
      } catch {
        // Removed locally/server-moderated
      }
    }
  };

  const handleRequestDelete = async (comment: InteractiveCommentItem) => {
    const isOwn =
      comment.authorUid === (auth.currentUser?.uid || currentUid) ||
      comment.authorName === currentUserName;

    if (isOwn || canModerateAny) {
      await executeDeleteComment(comment.id);
      return;
    }

    setPendingDeleteCommentId(comment.id);
    setFounderPinError(null);
    setFounderPinOpen(true);
  };

  const handleVerifyFounderPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFounderPinError(null);
    try {
      const res = await fetch("/api/founder/comments/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: founderPinValue,
          commentId: pendingDeleteCommentId || "unlock",
        }),
      });
      const data = (await res.json()) as { authorized?: boolean; error?: string };
      if (!res.ok || !data.authorized) {
        setFounderPinError(data.error || "Invalid Founder Master PIN.");
        return;
      }
      setFounderUnlockedByPin(true);
      setFounderPinOpen(false);
      setFounderPinValue("");
      if (pendingDeleteCommentId) {
        await executeDeleteComment(pendingDeleteCommentId);
        setPendingDeleteCommentId(null);
      }
    } catch {
      setFounderPinError("Could not verify Founder PIN right now.");
    }
  };

  const topLevelComments = combinedComments.filter((c) => !c.parentCommentId);
  const repliesByParent = combinedComments.reduce<Record<string, InteractiveCommentItem[]>>(
    (acc, c) => {
      if (c.parentCommentId) {
        acc[c.parentCommentId] = acc[c.parentCommentId] || [];
        acc[c.parentCommentId].push(c);
      }
      return acc;
    },
    {}
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-zinc-950 border border-white/15 text-white rounded-t-3xl sm:rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
        <div
          style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
          className="px-5 py-3.5 border-b border-white/15 flex items-center justify-between shrink-0"
        >
          <div className="flex items-center gap-2">
            <h3 className="font-display text-base font-bold text-white">
              {commentsDisabled ? "Comments Turned Off" : `Comments (${combinedComments.length})`}
            </h3>
            {canModerateAny && (
              <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[10px] font-extrabold">
                Founder Shield
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {!canModerateAny && !commentsDisabled && (
              <button
                type="button"
                onClick={() => {
                  setPendingDeleteCommentId(null);
                  setFounderPinError(null);
                  setFounderPinOpen((v) => !v);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                title="Unlock Founder Moderation with Master PIN"
              >
                <Shield className="w-3 h-3 text-amber-300" />
                <span>Founder PIN</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              aria-label="Close comments"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {founderPinOpen && (
          <form
            onSubmit={handleVerifyFounderPin}
            className="p-3 bg-amber-950/70 border-b border-amber-400/30 flex flex-wrap items-center gap-2 text-xs"
          >
            <KeyRound className="w-4 h-4 text-amber-300 shrink-0" />
            <input
              type="password"
              value={founderPinValue}
              onChange={(e) => setFounderPinValue(e.target.value)}
              placeholder="Enter Founder Master PIN to moderate..."
              className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-black border border-amber-400/40 text-white text-xs"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-extrabold cursor-pointer"
            >
              Verify
            </button>
            {founderPinError && (
              <p className="w-full text-[11px] text-rose-300 font-semibold">{founderPinError}</p>
            )}
          </form>
        )}

        {commentsDisabled ? (
          <div className="p-10 text-center space-y-2.5">
            <MessageCircleOff className="w-10 h-10 text-zinc-500 mx-auto" />
            <p className="text-sm font-bold text-zinc-200">
              Comments are turned off for this video
            </p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {combinedComments.length === 0 ? (
                <div className="py-10 text-center text-zinc-400 text-xs space-y-1">
                  <p className="font-bold text-zinc-200">No comments yet</p>
                  <p>Be the first to comment with text, emojis, or VIP stickers!</p>
                </div>
              ) : (
                topLevelComments.map((c) => {
                  const isOwn =
                    c.authorUid === (auth.currentUser?.uid || currentUid) ||
                    c.authorName === currentUserName;
                  const isLiked = Boolean(likedCommentIds[c.id]);
                  const childReplies = repliesByParent[c.id] || [];
                  return (
                    <div
                      key={c.id}
                      className="p-3 rounded-2xl bg-zinc-900 border border-[#5A0016]/50 text-xs space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenCreatorProfile?.(c.authorName);
                              }}
                              style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
                              className="px-2 py-0.5 rounded-md font-bold hover:opacity-90 transition-opacity cursor-pointer text-left inline-block"
                            >
                              {c.authorName}
                            </button>
                            {c.sticker && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold text-[10px]">
                                {c.sticker}
                              </span>
                            )}
                          </div>
                          {c.text && c.text !== c.sticker && (
                            <p className="text-zinc-100 leading-relaxed">{c.text}</p>
                          )}
                          <div className="flex items-center gap-3 pt-0.5 text-[11px] text-zinc-400">
                            <button
                              type="button"
                              onClick={() => setReplyTarget(c)}
                              className="font-bold hover:text-white cursor-pointer"
                            >
                              Reply
                            </button>
                            {(isOwn || canModerateAny) && (
                              <button
                                type="button"
                                onClick={() => void handleRequestDelete(c)}
                                className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>{isOwn ? "Delete" : "Founder Delete"}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleToggleLikeComment(c)}
                          className="flex flex-col items-center gap-0.5 px-1.5 py-1 cursor-pointer shrink-0"
                          aria-label="Like comment"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isLiked ? "text-rose-500 fill-rose-500" : "text-zinc-400"
                            }`}
                          />
                          <span className="font-mono-num text-[10px] text-zinc-400">
                            {(c.likesCount || 0) > 0 ? c.likesCount : ""}
                          </span>
                        </button>
                      </div>

                      {childReplies.length > 0 && (
                        <div className="pl-3 ml-2 border-l border-[#5A0016] space-y-2 pt-1">
                          {childReplies.map((r) => {
                            const isOwnReply =
                              r.authorUid === (auth.currentUser?.uid || currentUid) ||
                              r.authorName === currentUserName;
                            const isReplyLiked = Boolean(likedCommentIds[r.id]);
                            return (
                              <div key={r.id} className="flex items-start justify-between gap-2">
                                <div className="space-y-0.5 min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <CornerDownRight className="w-3 h-3 text-zinc-500" />
                                    <span className="font-bold text-white">{r.authorName}</span>
                                    {r.replyToAuthor && (
                                      <span className="text-[10px] text-zinc-400">
                                        → {r.replyToAuthor}
                                      </span>
                                    )}
                                    {r.sticker && (
                                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 text-[10px] font-bold">
                                        {r.sticker}
                                      </span>
                                    )}
                                  </div>
                                  {r.text && r.text !== r.sticker && (
                                    <p className="text-zinc-200">{r.text}</p>
                                  )}
                                  {(isOwnReply || canModerateAny) && (
                                    <button
                                      type="button"
                                      onClick={() => void handleRequestDelete(r)}
                                      className="text-[10px] text-rose-400 hover:text-rose-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-2.5 h-2.5" />
                                      <span>Delete</span>
                                    </button>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleLikeComment(r)}
                                  className="flex flex-col items-center gap-0.5 px-1 cursor-pointer shrink-0"
                                >
                                  <Heart
                                    className={`w-3.5 h-3.5 ${
                                      isReplyLiked
                                        ? "text-rose-500 fill-rose-500"
                                        : "text-zinc-400"
                                    }`}
                                  />
                                  <span className="font-mono-num text-[10px] text-zinc-400">
                                    {(r.likesCount || 0) > 0 ? r.likesCount : ""}
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {replyTarget && (
              <div className="px-3.5 py-1.5 bg-zinc-900 border-t border-white/10 flex items-center justify-between text-[11px] text-zinc-300">
                <span>
                  Replying to <strong>{replyTarget.authorName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {showEmojiPicker && (
              <div className="px-3 py-2 bg-zinc-900 border-t border-white/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setCommentInput((prev) => `${prev}${em}`)}
                    className="text-lg hover:scale-125 transition-transform cursor-pointer px-1"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {showStickerPicker && (
              <div className="px-3 py-2 bg-zinc-900 border-t border-white/10 flex flex-wrap gap-1.5">
                {TAVIS_STICKERS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => void persistComment(commentInput, st)}
                    className="px-2.5 py-1 rounded-full bg-[#5A0016] hover:opacity-90 border border-white/20 text-[11px] font-bold text-white cursor-pointer"
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void persistComment(commentInput);
              }}
              className="p-3 bg-zinc-900 border-t border-white/10 flex items-center gap-1.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => {
                  setShowEmojiPicker((v) => !v);
                  setShowStickerPicker(false);
                }}
                className="w-9 h-9 rounded-xl bg-black border border-white/15 flex items-center justify-center text-amber-300 cursor-pointer shrink-0"
                title="Emojis"
              >
                <Smile className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowStickerPicker((v) => !v);
                  setShowEmojiPicker(false);
                }}
                className="w-9 h-9 rounded-xl bg-black border border-white/15 flex items-center justify-center text-sky-300 cursor-pointer shrink-0"
                title="VIP Stickers"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder={
                  replyTarget
                    ? `Reply to ${replyTarget.authorName}...`
                    : "Add comment, emoji or sticker..."
                }
                className="flex-1 px-3 py-2.5 rounded-xl border border-white/15 bg-black text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#5A0016]"
              />
              <button
                type="submit"
                style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
                className="px-3.5 py-2.5 rounded-xl hover:opacity-90 text-xs font-extrabold cursor-pointer border border-white/20 inline-flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
