import React, { useState } from "react";
import {
  X,
  ShieldCheck,
  Globe,
  Loader2,
  LogOut,
  Mail,
  Sparkles,
  Lock,
  UserCircle2,
} from "lucide-react";
import { CONTINENTS } from "../data/tavisData";
import { WORLD_CURRENCIES } from "../data/currencies";
import { USER_ROLE_LABELS, UserProfile, UserRole } from "../types/user";
import { normalizeHandle } from "../data/creatorDirectory";

export interface EmailAuthPayload {
  mode: "signup" | "login";
  displayName: string;
  handle: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  continent: string;
  preferredCurrency: string;
}

interface AuthRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  currencyCode: string;
  onGoogleSignIn: (roleDetails: {
    displayName: string;
    phone: string;
    role: UserRole;
    continent: string;
    preferredCurrency: string;
  }) => Promise<void>;
  onEmailAuth?: (payload: EmailAuthPayload) => Promise<void>;
  onContinueAsGuest?: () => void;
  onUpdateRoleProfile: (roleDetails: {
    displayName: string;
    phone: string;
    role: UserRole;
    continent: string;
    preferredCurrency: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenVipMembership?: () => void;
  part1Verified?: boolean;
  part2Verified?: boolean;
  onOpenVerification?: (tier: "part1_social" | "part2_business") => void;
}

export const AuthRoleModal: React.FC<AuthRoleModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  currencyCode,
  onGoogleSignIn,
  onEmailAuth,
  onContinueAsGuest,
  onUpdateRoleProfile,
  onSignOut,
  onOpenVipMembership,
  part1Verified = false,
  part2Verified = false,
  onOpenVerification,
}) => {
  const [authTab, setAuthTab] = useState<"signup" | "login">("signup");
  const [displayName, setDisplayName] = useState(userProfile?.displayName || "");
  const [email, setEmail] = useState(userProfile?.email || "");
  const [password, setPassword] = useState("");
  const [handleInput, setHandleInput] = useState("");
  const [phone, setPhone] = useState(userProfile?.phone || "");
  const [role, setRole] = useState<UserRole>(userProfile?.role || "shopkeeper");
  const [continent, setContinent] = useState(userProfile?.continent || "Asia");
  const [preferredCurrency, setPreferredCurrency] = useState(
    userProfile?.preferredCurrency || currencyCode
  );
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  React.useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName);
      setEmail(userProfile.email || "");
      setPhone(userProfile.phone || "");
      setRole(userProfile.role);
      setContinent(userProfile.continent);
      setPreferredCurrency(userProfile.preferredCurrency);
    } else {
      setPreferredCurrency(currencyCode);
    }
  }, [userProfile, currencyCode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!userProfile) {
      if (!email.trim() || !email.includes("@")) {
        setAuthError("Enter a valid email address or tap Continue as Guest.");
        return;
      }
      if (password.length < 6) {
        setAuthError("Password must be at least 6 characters.");
        return;
      }
    }

    setLoading(true);
    try {
      const cleanName = displayName.trim() || email.split("@")[0] || "TAVIS VIP Member";
      const payload = {
        displayName: cleanName,
        phone: phone.trim(),
        role,
        continent,
        preferredCurrency,
      };
      if (userProfile) {
        await onUpdateRoleProfile(payload);
        onClose();
      } else if (onEmailAuth) {
        await onEmailAuth({
          mode: authTab,
          displayName: cleanName,
          handle: normalizeHandle(handleInput.trim() || cleanName),
          email: email.trim(),
          password,
          phone: phone.trim(),
          role,
          continent,
          preferredCurrency,
        });
        setPassword("");
        onClose();
      } else {
        await onGoogleSignIn(payload);
        onClose();
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Could not sign in right now. Try Google Sign-In or Continue as Guest."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGooglePopup = async () => {
    setAuthError(null);
    setLoading(true);
    try {
      await onGoogleSignIn({
        displayName: displayName.trim() || "TAVIS Member",
        phone: phone.trim(),
        role,
        continent,
        preferredCurrency,
      });
      onClose();
    } catch {
      setAuthError(
        "Google sign-in popup was blocked or unavailable in this browser. Use Email/Password or Continue as Guest below."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-zinc-950 text-white border border-[#FFD700]/40 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 bg-black border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/tavis-logo.png"
              alt="TAVIS"
              className="w-10 h-10 rounded-xl border border-[#FFD700]/60 object-cover shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold truncate">
                {userProfile
                  ? "Your TAVIS Account & Role"
                  : authTab === "signup"
                  ? "Join TAVIS — Free VIP Account"
                  : "Sign In to TAVIS"}
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                100% Free · Persistent @userID &amp; VIP Referral Wallet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close Auth Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {!userProfile && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("signup");
                  setAuthError(null);
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                  authTab === "signup" ? "bg-[#FFD700] text-black" : "text-zinc-300"
                }`}
              >
                Sign Up (Free)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("login");
                  setAuthError(null);
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                  authTab === "login" ? "bg-[#FFD700] text-black" : "text-zinc-300"
                }`}
              >
                Log In
              </button>
            </div>
          )}

          {/* 100% Free Registration Banner */}
          <div className="p-3 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-emerald-100">
                100% FREE Registration · Cloud &amp; Offline Sync Ready
              </span>
            </div>
            <span className="font-extrabold text-[11px] px-2 py-0.5 rounded-full bg-emerald-500 text-black shrink-0">
              $0 Free
            </span>
          </div>

          {onOpenVerification && (
            <div className="p-3.5 rounded-2xl bg-zinc-900 border border-[#FFD700]/35 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[#FFD700]">Smart 2-Tier Unified Verification</strong>
                <span className="text-[10px] text-zinc-400">
                  Buyers never need ID — 5s Express Checkout stays open
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVerification("part1_social");
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    part1Verified
                      ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-200"
                      : "bg-black border-white/15 hover:border-[#00E5FF] text-white"
                  }`}
                >
                  <strong className="block text-[11px]">
                    {part1Verified ? "✓ Part 1 Verified (Social & Live)" : "Verify Part 1 (Social & Live)"}
                  </strong>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">
                    Any nickname, photo, quick selfie check + OTP
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVerification("part2_business");
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    part2Verified
                      ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-200"
                      : "bg-black border-[#FFD700]/40 hover:border-[#FFD700] text-amber-100"
                  }`}
                >
                  <strong className="block text-[11px]">
                    {part2Verified ? "✓ Part 2 Verified (Trade & Shop)" : "Upgrade Part 2 (Business & Trade)"}
                  </strong>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">
                    Legal Full Name + ID/Passport + 10s Shop Video
                  </span>
                </button>
              </div>
            </div>
          )}

          {!userProfile && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleGooglePopup()}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-blue-600" />
                <span>Continue with Google</span>
              </button>

              {onContinueAsGuest && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    onContinueAsGuest();
                    onClose();
                  }}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-[#00E5FF]/45 text-[#00E5FF] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserCircle2 className="w-4 h-4" />
                  <span>Continue as Guest</span>
                </button>
              )}
            </div>
          )}

          {(authTab === "signup" || userProfile) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200 block">
                  Choose Your TAVIS Role
                </span>
                <span className="text-[11px] text-[#FFD700] font-semibold">
                  $0 to Join
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((rKey) => {
                  const info = USER_ROLE_LABELS[rKey];
                  return (
                    <button
                      key={rKey}
                      type="button"
                      onClick={() => setRole(rKey)}
                      className={`p-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                        role === rKey
                          ? "bg-[#FFD700] text-black border-[#FFD700]"
                          : "bg-zinc-900 hover:bg-zinc-800 text-white border-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <strong className="text-xs block">{info.label}</strong>
                        <span
                          className={`text-[10px] font-bold ${
                            role === rKey ? "text-black" : "text-emerald-400"
                          }`}
                        >
                          Free
                        </span>
                      </div>
                      <span className="text-[10px] opacity-80 block mt-0.5 line-clamp-1">
                        {info.summary}
                      </span>
                    </button>
                  );
                })}
              </div>

              {role === "factory" && onOpenVipMembership && (
                <div className="p-2.5 rounded-xl bg-amber-950/50 border border-[#FFD700]/40 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Optional <strong>Verified VIP Partner ($19.99/mo)</strong> unlocks Golden Crown Badge.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVipMembership();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#FFD700] text-black font-bold text-[11px] cursor-pointer"
                  >
                    View VIP Partner
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(authTab === "signup" || userProfile) && (
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Full Name / Channel Name
                </label>
                <input
                  type="text"
                  required={authTab === "signup" || Boolean(userProfile)}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Tariq Traders or Your Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-sm text-white focus:border-[#FFD700] focus:outline-none"
                />
              </div>
            )}

            {!userProfile && authTab === "signup" && (
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Unique @userID
                </label>
                <input
                  type="text"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder="@your_unique_id"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-sm text-[#00E5FF] font-mono-num focus:border-[#FFD700] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required={!userProfile}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-sm text-white focus:border-[#FFD700] focus:outline-none"
              />
            </div>

            {!userProfile && (
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Password (6+ chars)
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-sm text-white focus:border-[#FFD700] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {(authTab === "signup" || userProfile) && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Mobile Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+964 780... / +92 300..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/20 text-sm text-white font-mono-num focus:border-[#FFD700] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Continent
                  </label>
                  <select
                    value={continent}
                    onChange={(e) => setContinent(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-black border border-white/20 text-sm text-white"
                  >
                    {CONTINENTS.filter((c) => c !== "All 7 Continents").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Preferred Currency
                  </label>
                  <select
                    value={preferredCurrency}
                    onChange={(e) => setPreferredCurrency(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-black border border-white/20 text-sm text-white font-mono-num"
                  >
                    {WORLD_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} · {c.countryHint}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-xs text-amber-200">
              {authError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
            {userProfile ? (
              <button
                type="button"
                onClick={() => void onSignOut().then(onClose)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <span className="text-[11px] text-zinc-400">
                Unique Referral ID generated automatically
              </span>
            )}

            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#FFD700] hover:bg-amber-300 text-black text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer ml-auto"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : userProfile ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <Mail className="w-4 h-4" />
              )}
              <span>
                {userProfile
                  ? "Save Account Profile"
                  : authTab === "signup"
                  ? "Create Free Account"
                  : "Log In Now"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
