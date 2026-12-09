export type UiLangCode = "en" | "ar" | "ur";

export function isRtlLanguage(language: string): boolean {
  const lower = language.trim().toLowerCase();
  return (
    lower.includes("arabic") ||
    lower.includes("العربية") ||
    lower.includes("urdu") ||
    lower.includes("اردو") ||
    lower.includes("persian") ||
    lower.includes("farsi") ||
    lower.includes("pashto") ||
    lower.includes("hebrew")
  );
}

export function getHtmlLangCode(language: string): string {
  const lower = language.trim().toLowerCase();
  if (lower.includes("arabic") || lower.includes("العربية")) return "ar";
  if (lower.includes("urdu") || lower.includes("اردو")) return "ur";
  if (lower.includes("chinese")) return "zh";
  if (lower.includes("spanish")) return "es";
  if (lower.includes("french")) return "fr";
  if (lower.includes("russian")) return "ru";
  if (lower.includes("turkish")) return "tr";
  if (lower.includes("hindi")) return "hi";
  return "en";
}

export interface UiStrings {
  navHome: string;
  navFriends: string;
  navInbox: string;
  navProfile: string;
  feedCommunity: string;
  feedFollowing: string;
  feedForYou: string;
  feedCentralAsia: string;
  feedGlobal: string;
  installApp: string;
  profileTitle: string;
  myVideos: string;
  vipWallet: string;
  vipTools: string;
  settingsTab: string;
  founderAdminTab: string;
  languageAndCurrency: string;
  selectLanguage: string;
  selectCurrency: string;
  withdrawEarnings: string;
  copyInviteLink: string;
  linkCopied: string;
  signInUp: string;
  continueAsGuest: string;
  editProfile: string;
  followers: string;
  following: string;
  likes: string;
  founderDashboardTitle: string;
  totalUsers: string;
  pendingWithdrawals: string;
  publishAnnouncement: string;
  approve: string;
  reject: string;
}

const EN_STRINGS: UiStrings = {
  navHome: "Home",
  navFriends: "Friends",
  navInbox: "Inbox",
  navProfile: "Profile",
  feedCommunity: "Hub",
  feedFollowing: "Following",
  feedForYou: "For You",
  feedCentralAsia: "Central Asia",
  feedGlobal: "For You",
  installApp: "Install TAVIS App",
  profileTitle: "My VIP Profile & Earning Wallet",
  myVideos: "My Videos",
  vipWallet: "VIP Wallet",
  vipTools: "VIP Tools",
  settingsTab: "Settings",
  founderAdminTab: "Founder Admin",
  languageAndCurrency: "Global Language & Currency",
  selectLanguage: "App Language (RTL Supported)",
  selectCurrency: "Display Currency",
  withdrawEarnings: "Withdraw Earnings",
  copyInviteLink: "Copy Invite Link",
  linkCopied: "Link Copied!",
  signInUp: "Sign In / Up",
  continueAsGuest: "Continue as Guest",
  editProfile: "Edit Profile",
  followers: "Followers",
  following: "Following",
  likes: "Likes",
  founderDashboardTitle: "Founder Admin Control Panel",
  totalUsers: "Total Users",
  pendingWithdrawals: "Pending Withdrawals",
  publishAnnouncement: "Publish Global Announcement",
  approve: "Approve",
  reject: "Reject",
};

const AR_STRINGS: UiStrings = {
  navHome: "الرئيسية",
  navFriends: "الأصدقاء",
  navInbox: "الرسائل",
  navProfile: "حسابي",
  feedCommunity: "المركز",
  feedFollowing: "أتابعهم",
  feedForYou: "لك",
  feedCentralAsia: "آسيا الوسطى",
  feedGlobal: "لك",
  installApp: "تثبيت تطبيق TAVIS",
  profileTitle: "ملفي الشخصي ومحفظة الأرباح VIP",
  myVideos: "فيديوهاتي",
  vipWallet: "محفظة VIP",
  vipTools: "أدوات VIP",
  settingsTab: "الإعدادات",
  founderAdminTab: "لوحة المؤسس",
  languageAndCurrency: "اللغة والعملة العالمية",
  selectLanguage: "لغة التطبيق (دعم RTL)",
  selectCurrency: "عملة العرض",
  withdrawEarnings: "سحب الأرباح",
  copyInviteLink: "نسخ رابط الدعوة",
  linkCopied: "تم نسخ الرابط!",
  signInUp: "تسجيل الدخول / حساب جديد",
  continueAsGuest: "المتابعة كضيف",
  editProfile: "تعديل الملف",
  followers: "المتابعون",
  following: "أتابع",
  likes: "الإعجابات",
  founderDashboardTitle: "لوحة تحكم المؤسس والإدارة",
  totalUsers: "إجمالي المستخدمين",
  pendingWithdrawals: "طلبات السحب المعلقة",
  publishAnnouncement: "نشر إعلان عالمي للجميع",
  approve: "موافقة",
  reject: "رفض",
};

const UR_STRINGS: UiStrings = {
  navHome: "ہوم",
  navFriends: "دوست",
  navInbox: "ان باکس",
  navProfile: "پروفائل",
  feedCommunity: "ہب",
  feedFollowing: "فالوونگ",
  feedForYou: "آپ کے لیے",
  feedCentralAsia: "وسطی ایشیا",
  feedGlobal: "آپ کے لیے",
  installApp: "TAVIS ایپ انسٹال کریں",
  profileTitle: "میری VIP پروفائل اور کمائی والیٹ",
  myVideos: "میری ویڈیوز",
  vipWallet: "VIP والیٹ",
  vipTools: "VIP ٹولز",
  settingsTab: "سیٹنگز",
  founderAdminTab: "فاؤنڈر ایڈمن",
  languageAndCurrency: "عالمی زبان اور کرنسی",
  selectLanguage: "ایپ کی زبان (RTL سپورٹ)",
  selectCurrency: "کرنسی منتخب کریں",
  withdrawEarnings: "کمائی نکلوائیں",
  copyInviteLink: "دعوتی لنک کاپی کریں",
  linkCopied: "لنک کاپی ہو گیا!",
  signInUp: "سائن ان / نیا اکاؤنٹ",
  continueAsGuest: "بطور مہمان جاری رکھیں",
  editProfile: "پروفائل ترمیم",
  followers: "فالوورز",
  following: "فالوونگ",
  likes: "پسند",
  founderDashboardTitle: "فاؤنڈر ایڈمن کنٹرول پینل",
  totalUsers: "کل صارفین",
  pendingWithdrawals: "زیر التواء رقم نکالنے کی درخواستیں",
  publishAnnouncement: "عالمی اعلان شائع کریں",
  approve: "منظور کریں",
  reject: "مسترد کریں",
};

export function getUiStrings(language: string): UiStrings {
  const lower = language.trim().toLowerCase();
  if (lower.includes("arabic") || lower.includes("العربية")) return AR_STRINGS;
  if (lower.includes("urdu") || lower.includes("اردو")) return UR_STRINGS;
  return EN_STRINGS;
}

export const QUICK_LANGUAGE_OPTIONS = [
  { id: "English", label: "English", nativeLabel: "English", dir: "ltr" as const },
  { id: "Arabic", label: "Arabic", nativeLabel: "العربية", dir: "rtl" as const },
  { id: "Urdu", label: "Urdu", nativeLabel: "اردو", dir: "rtl" as const },
];

export const QUICK_CURRENCY_OPTIONS = [
  { code: "USD", label: "USD ($)", hint: "US Dollar" },
  { code: "IQD", label: "IQD", hint: "Iraqi Dinar" },
  { code: "PKR", label: "PKR (Rs)", hint: "Pakistani Rupee" },
];
