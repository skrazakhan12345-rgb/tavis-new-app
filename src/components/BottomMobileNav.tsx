import React, { useRef } from "react";
import { Home, Users, Plus, MessageSquare, User } from "lucide-react";
import { getUiStrings } from "../data/i18n";

export type BottomNavKey = "home" | "friends" | "inbox" | "profile";

interface BottomMobileNavProps {
  activeNav: BottomNavKey;
  inboxUnreadCount?: number;
  targetLanguage?: string;
  onSelectHome: () => void;
  onSelectFriends: () => void;
  onSelectInbox: () => void;
  onSelectProfile: () => void;
  onOpenCreatorStudio?: () => void;
  onUploadVideoFile?: (file: File) => void;
}

export const BottomMobileNav: React.FC<BottomMobileNavProps> = ({
  activeNav,
  inboxUnreadCount = 3,
  targetLanguage = "English",
  onSelectHome,
  onSelectFriends,
  onSelectInbox,
  onSelectProfile,
  onOpenCreatorStudio,
  onUploadVideoFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ui = getUiStrings(targetLanguage);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0 && onUploadVideoFile) {
      onUploadVideoFile(files[0]);
    }
    e.target.value = "";
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <nav
        aria-label="Primary Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 h-14 bg-black/30 backdrop-blur-lg border-t border-white/10 grid grid-cols-5 items-center text-white select-none"
      >
        {/* 1. Home */}
        <button
          type="button"
          onClick={onSelectHome}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
            activeNav === "home" ? "text-white" : "text-white/85 hover:text-white"
          }`}
        >
          <Home
            className={`w-5 h-5 text-white ${
              activeNav === "home" ? "fill-white stroke-[2.2]" : "stroke-[2]"
            }`}
          />
          <span>{ui.navHome}</span>
        </button>

        {/* 2. Friends */}
        <button
          type="button"
          onClick={onSelectFriends}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
            activeNav === "friends" ? "text-white" : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Users
            className={`w-5 h-5 ${
              activeNav === "friends" ? "fill-white text-white stroke-[2.2]" : "stroke-[1.9]"
            }`}
          />
          <span>{ui.navFriends}</span>
        </button>

        {/* 3. Pure White '+' Create Button with Deep Royal Maroon (#5A0016) '+' Icon */}
        <button
          type="button"
          onClick={() => {
            if (onOpenCreatorStudio) {
              onOpenCreatorStudio();
            } else {
              fileInputRef.current?.click();
            }
          }}
          className="h-full flex items-center justify-center cursor-pointer group"
          aria-label="Open Live Camera Studio or Upload Video"
          title="Create Video & Live Camera Studio"
        >
          <div className="relative w-12 h-8 flex items-center justify-center">
            <span
              style={{ backgroundColor: "#FFFFFF", color: "#5A0016" }}
              className="relative w-11 h-7 rounded-xl flex items-center justify-center shadow-lg border border-[#5A0016]/20 group-hover:scale-105 active:scale-95 transition-transform"
            >
              <Plus className="w-5 h-5 stroke-[3.2]" style={{ color: "#5A0016" }} />
            </span>
          </div>
        </button>

        {/* 4. Inbox */}
        <button
          type="button"
          onClick={onSelectInbox}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
            activeNav === "inbox" ? "text-white" : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <div className="relative">
            <MessageSquare
              className={`w-5 h-5 ${
                activeNav === "inbox" ? "fill-white text-white stroke-[2.2]" : "stroke-[1.9]"
              }`}
            />
            {inboxUnreadCount > 0 && (
              <span
                style={{ backgroundColor: "#5A0016", color: "#FFFFFF" }}
                className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center leading-none border border-white/25"
              >
                {inboxUnreadCount}
              </span>
            )}
          </div>
          <span>{ui.navInbox}</span>
        </button>

        {/* 5. Profile */}
        <button
          type="button"
          onClick={onSelectProfile}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
            activeNav === "profile" ? "text-white" : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <User
            className={`w-5 h-5 ${
              activeNav === "profile" ? "fill-white text-white stroke-[2.2]" : "stroke-[1.9]"
            }`}
          />
          <span>{ui.navProfile}</span>
        </button>
      </nav>
    </>
  );
};
