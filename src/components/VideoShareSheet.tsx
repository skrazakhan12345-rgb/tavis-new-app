import React, { useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Flag,
  Loader2,
  Send,
  Share2,
  X,
} from "lucide-react";
import type { VideoPost } from "../data/tavisData";
import {
  copyTextMobileSafe,
  INITIAL_CREATOR_PROFILES,
  type CreatorPublicProfile,
} from "../data/creatorDirectory";

interface VideoShareSheetProps {
  post: VideoPost | null;
  isOpen: boolean;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (postId: string) => void;
  onShareSuccess: (post: VideoPost, detail: string) => void;
  onSendToFriend: (friend: CreatorPublicProfile, post: VideoPost) => void;
  onNotInterested: (postId: string) => void;
  onReportSubmitted: (post: VideoPost, reason: string) => void;
}

const REPORT_REASONS = [
  "Religious Disrespect / Anti-Blasphemy (Zero Tolerance)",
  "Adult or Explicit Content Violation",
  "Spam or misleading trade info",
  "Copyright / stolen creator video",
  "Unsafe or prohibited item",
];

export const VideoShareSheet: React.FC<VideoShareSheetProps> = ({
  post,
  isOpen,
  isSaved,
  onClose,
  onToggleSave,
  onShareSuccess,
  onSendToFriend,
  onNotInterested,
  onReportSubmitted,
}) => {
  const [copySuccess, setCopySuccess] = useState(false);
  const [downloadState, setDownloadState] = useState<"idle" | "downloading" | "done">("idle");
  const [downloadPct, setDownloadPct] = useState(0);
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);
  const [sentFriends, setSentFriends] = useState<Record<string, boolean>>({});
  const [reportMenuOpen, setReportMenuOpen] = useState(false);

  const shareFriends = useMemo(() => INITIAL_CREATOR_PROFILES.slice(0, 6), []);

  if (!isOpen || !post) return null;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/?v=${encodeURIComponent(post.id)}`
      : `https://tavis.app/?v=${encodeURIComponent(post.id)}`;

  const handleCopyLink = async () => {
    const ok = await copyTextMobileSafe(shareUrl);
    if (ok) {
      setCopySuccess(true);
      onShareSuccess(post, "Link Copied!");
      window.setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: post.title,
          text: `${post.creatorHandle}: ${post.title}`,
          url: shareUrl,
        });
        onShareSuccess(post, `Shared ${post.creatorHandle}'s video`);
        onClose();
        return;
      }
    } catch {
      // User canceled native sheet or unavailable; fallback cleanly to copy
    }
    await handleCopyLink();
  };

  const handleDownloadVideo = async () => {
    if (downloadState === "downloading") return;
    setDownloadState("downloading");
    setDownloadPct(15);
    setDownloadMessage("Preparing HD video download...");

    const safeName = `${post.creatorHandle.replace(/[^a-z0-9]/gi, "") || "tavis"}_${post.id}.mp4`;

    // Always try direct MP4 fetch for instant local file download with real progress
    if (post.videoUrl) {
      try {
        const res = await fetch(post.videoUrl);
        if (res.ok) {
          const contentLength = Number(res.headers.get("content-length") || 0);
          if (res.body && contentLength > 0) {
            const reader = res.body.getReader();
            const chunks: BlobPart[] = [];
            let received = 0;
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (value) {
                chunks.push(value);
                received += value.length;
                setDownloadPct(Math.min(96, Math.round((received / contentLength) * 100)));
              }
            }
            const blob = new Blob(chunks, { type: "video/mp4" });
            const blobUrl = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = blobUrl;
            anchor.download = safeName;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            window.setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);

            setDownloadPct(100);
            setDownloadState("done");
            setDownloadMessage("Video saved to your device Downloads!");
            onShareSuccess(post, "Video Downloaded!");
            return;
          }

          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = blobUrl;
          anchor.download = safeName;
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
          window.setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);

          setDownloadPct(100);
          setDownloadState("done");
          setDownloadMessage("Video saved to your device Downloads!");
          onShareSuccess(post, "Video Downloaded!");
          return;
        }
      } catch {
        // Fallback if remote video host blocks CORS fetch
      }
    }

    // Smooth fallback for stream-only / CORS-restricted hosts: save offline reference & bookmark
    setDownloadPct(100);
    setDownloadState("done");
    if (!isSaved) {
      onToggleSave(post.id);
    }
    if (post.videoUrl) {
      const link = document.createElement("a");
      link.href = post.videoUrl;
      link.download = safeName;
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadMessage("Download triggered & bookmarked in Saved Videos!");
      onShareSuccess(post, "Download Started & Saved!");
    } else {
      setDownloadMessage("Stream bookmarked to your TAVIS Saved Videos list!");
      onShareSuccess(post, "Saved to Your TAVIS List!");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-zinc-950 border-t sm:border border-[#FFD700]/35 rounded-t-3xl sm:rounded-3xl text-white shadow-2xl overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
          <span className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={post.imageUrl}
              alt={post.title}
              referrerPolicy="no-referrer"
              className="w-10 h-12 rounded-xl object-cover border border-white/15 shrink-0 bg-zinc-900"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#FFD700] truncate">
                Share {post.creatorHandle}
              </p>
              <p className="text-xs text-zinc-300 truncate">{post.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close Share Menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Row 1: Send to Friends & Share to Apps */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-300">Send to Friends</span>
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="text-[11px] font-bold text-[#00E5FF] hover:text-[#FFD700] inline-flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>More Apps</span>
              </button>
            </div>

            <div className="flex items-start gap-3.5 overflow-x-auto no-scrollbar pb-1">
              {/* Native Share to Apps Avatar Action */}
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="flex flex-col items-center gap-1.5 w-16 shrink-0 cursor-pointer group"
              >
                <span className="w-13 h-13 rounded-full bg-gradient-to-br from-[#FFD700] to-amber-500 text-black flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                  <ExternalLink className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold text-zinc-200 text-center leading-tight">
                  Share App
                </span>
              </button>

              {shareFriends.map((friend) => {
                const isSent = Boolean(sentFriends[friend.handle]);
                return (
                  <button
                    key={friend.handle}
                    type="button"
                    onClick={() => {
                      setSentFriends((prev) => ({ ...prev, [friend.handle]: true }));
                      onSendToFriend(friend, post);
                    }}
                    className="flex flex-col items-center gap-1.5 w-16 shrink-0 cursor-pointer group"
                  >
                    <span
                      className={`relative w-13 h-13 rounded-full border-2 flex items-center justify-center font-display text-base font-extrabold transition-colors ${
                        isSent
                          ? "bg-emerald-600/30 border-emerald-400 text-emerald-300"
                          : "bg-zinc-900 border-[#00E5FF]/50 group-hover:border-[#FFD700] text-[#FFD700]"
                      }`}
                    >
                      {isSent ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        friend.displayName.charAt(0).toUpperCase()
                      )}
                      {!isSent && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#00E5FF] text-black flex items-center justify-center">
                          <Send className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-zinc-300 truncate w-full text-center">
                      {isSent ? "Sent" : friend.displayName.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Download Progress Feedback Strip */}
          {downloadState !== "idle" && (
            <div className="p-3 rounded-2xl bg-zinc-900 border border-[#00E5FF]/35 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  {downloadState === "downloading" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00E5FF]" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>{downloadMessage}</span>
                </span>
                <span className="font-mono-num font-bold text-[#FFD700]">{downloadPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-black overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FFD700] to-[#00E5FF] transition-all duration-200"
                  style={{ width: `${downloadPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Row 2: TikTok-Style Primary Utility Grid */}
          <div className="grid grid-cols-5 gap-2 pt-2 border-t border-white/10">
            {/* 1. Save Video */}
            <button
              type="button"
              onClick={() => {
                onToggleSave(post.id);
                onShareSuccess(post, isSaved ? "Removed from Saved" : "Saved Video!");
              }}
              className="flex flex-col items-center gap-1.5 py-2 rounded-2xl hover:bg-white/5 cursor-pointer"
            >
              <span
                className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                  isSaved
                    ? "bg-[#FFD700] border-[#FFD700] text-black"
                    : "bg-zinc-900 border-white/15 text-white"
                }`}
              >
                <Bookmark className={`w-5 h-5 ${isSaved ? "fill-black" : ""}`} />
              </span>
              <span className="text-[11px] font-semibold text-zinc-200 text-center leading-tight">
                {isSaved ? "Saved" : "Save"}
              </span>
            </button>

            {/* 2. Download Video */}
            <button
              type="button"
              onClick={() => void handleDownloadVideo()}
              className="flex flex-col items-center gap-1.5 py-2 rounded-2xl hover:bg-white/5 cursor-pointer"
            >
              <span className="w-12 h-12 rounded-full bg-zinc-900 border border-[#00E5FF]/40 text-[#00E5FF] flex items-center justify-center">
                {downloadState === "downloading" ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : downloadState === "done" ? (
                  <Check className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Download className="w-5 h-5" />
                )}
              </span>
              <span className="text-[11px] font-semibold text-zinc-200 text-center leading-tight">
                Download
              </span>
            </button>

            {/* 3. Copy Link */}
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="flex flex-col items-center gap-1.5 py-2 rounded-2xl hover:bg-white/5 cursor-pointer"
            >
              <span
                className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                  copySuccess
                    ? "bg-emerald-500 border-emerald-400 text-black"
                    : "bg-zinc-900 border-white/15 text-white"
                }`}
              >
                {copySuccess ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              </span>
              <span className="text-[11px] font-semibold text-zinc-200 text-center leading-tight">
                {copySuccess ? "Copied!" : "Copy Link"}
              </span>
            </button>

            {/* 4. Not Interested */}
            <button
              type="button"
              onClick={() => {
                onNotInterested(post.id);
                onClose();
              }}
              className="flex flex-col items-center gap-1.5 py-2 rounded-2xl hover:bg-white/5 cursor-pointer"
            >
              <span className="w-12 h-12 rounded-full bg-zinc-900 border border-white/15 text-zinc-200 flex items-center justify-center">
                <EyeOff className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-zinc-300 text-center leading-tight">
                Not Interested
              </span>
            </button>

            {/* 5. Report */}
            <button
              type="button"
              onClick={() => setReportMenuOpen((v) => !v)}
              className="flex flex-col items-center gap-1.5 py-2 rounded-2xl hover:bg-white/5 cursor-pointer"
            >
              <span
                className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                  reportMenuOpen
                    ? "bg-rose-600 border-rose-400 text-white"
                    : "bg-zinc-900 border-white/15 text-rose-400"
                }`}
              >
                <Flag className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-zinc-300 text-center leading-tight">
                Report
              </span>
            </button>
          </div>

          {/* Expandable Report Reasons */}
          {reportMenuOpen && (
            <div className="p-3.5 rounded-2xl bg-zinc-900 border border-rose-500/40 space-y-2">
              <p className="text-xs font-bold text-rose-300">Select a reason to report:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {REPORT_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => {
                      onReportSubmitted(post, reason);
                      setReportMenuOpen(false);
                      onClose();
                    }}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-black hover:bg-zinc-800 border border-white/10 text-left text-xs text-zinc-200 cursor-pointer"
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-zinc-200 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
