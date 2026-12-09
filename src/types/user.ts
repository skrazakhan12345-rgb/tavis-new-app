import type { HubCategory } from "../data/tavisData";

export type UserRole =
  | "daily_worker"
  | "reseller"
  | "shopkeeper"
  | "factory"
  | "buyer";

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  phone?: string;
  role: UserRole;
  continent: string;
  preferredCurrency: string;
  preferredLanguage?: string;
  biometricEnabled?: boolean;
  twoFactorEnabled?: boolean;
  securityPinEnabled?: boolean;
  securityPin?: string;
  vipLevel?: number;
  creatorTier?: "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond VIP";
  accountStatus?: "active" | "frozen" | "banned";
  isVipPartner?: boolean;
  vipPartnerExpiresAt?: string;
  avatarUrl?: string;
  part1Verified?: boolean;
  part2Verified?: boolean;
  legalFullName?: string;
  shopCompanyName?: string;
  trustScorePct?: number;
  ratingStars?: number;
  completedDealsCount?: number;
  isExpressRider?: boolean;
  riderCity?: string;
  riderVehicle?: "bike" | "car";
  createdAt?: unknown;
}

export interface DirectMessageItem {
  id: string;
  roomId: string;
  senderUid: string;
  senderName: string;
  senderLanguage: string;
  originalText: string;
  translatedText?: string;
  targetLanguage?: string;
  offerPriceUsd?: number;
  createdAtMs: number;
}

export interface FounderPayoutConfig {
  founderName: string;
  payoutBankName: string;
  payoutIbanMasked: string;
  payoutCurrency: string;
  payoutRoutingMethod: string;
}

export interface VipStorefront {
  id: string;
  ownerId: string;
  storeName: string;
  tagline: string;
  productTitle: string;
  description: string;
  priceUsd: number;
  wholesalePriceUsd: number;
  stockQty?: number;
  bilingualContract?: string;
  sevenLanguageSummary?: string;
  continent: string;
  city: string;
  category: HubCategory;
  imageUrl: string;
  isGoldenBanner?: boolean;
  verifiedByFounder?: boolean;
  boostCoinsSpent?: number;
  priceTier?: "budget" | "standard" | "premium";
  supportCod?: boolean;
  sellerPhone?: string;
  liveCameraVerified?: boolean;
  liveCameraProofUrl?: string;
  physicalStockVerifiedAt?: string;
  trustScorePct?: number;
  ratingStars?: number;
}

export type AdPlacementType =
  | "organic"
  | "coin_boost"
  | "sponsored_video"
  | "top_search"
  | "golden_banner";

export interface AdCampaign {
  id: string;
  ownerId: string;
  businessName: string;
  placement: AdPlacementType;
  headline: string;
  targetContinent: string;
  targetHub: HubCategory;
  ctaLabel: string;
  priceUsd: number;
  budgetUsd: number;
  coinsSpent: number;
  active: boolean;
  liveCameraVerified?: boolean;
  liveCameraProofUrl?: string;
}

export interface ExpressRiderProfile {
  riderId: string;
  displayName: string;
  city: string;
  vehicleType: "bike" | "car";
  idVerified: boolean;
  isAvailable: boolean;
  completedDeliveries: number;
  trustScorePct: number;
  ratingStars: number;
}

export interface DeliveryRequestItem {
  id: string;
  storeName: string;
  productTitle: string;
  city: string;
  pickupArea: string;
  dropoffArea: string;
  feeUsd: number;
  status: "open" | "accepted" | "delivered";
  assignedRiderId?: string;
  assignedRiderName?: string;
  createdAtLabel?: string;
}

export interface MapLandmarkItem {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  category: "home" | "shop" | "warehouse" | "mosque_landmark" | "rider_hub";
  city: string;
  continent: string;
  lat: number;
  lng: number;
  alleyNote: string;
  photoUrl: string;
  visibility: "public" | "private";
  createdAtMs: number;
}

export interface SafetySosAlertItem {
  id: string;
  ownerId: string;
  driverName: string;
  triggerType: "crash_15s" | "drowsiness" | "rear_hazard" | "manual_sos";
  lat: number;
  lng: number;
  locationLabel: string;
  emergencyContact: string;
  status: "active" | "cancelled" | "dispatched";
  createdAtMs: number;
}

export interface ConnectedPaymentMethod {
  id: string;
  provider: string;
  labelMasked: string;
  currency: string;
  addedAt: string;
}

export interface PaymentProviderOption {
  provider: string;
  regionHint: string;
  category: "card" | "wallet" | "mobile" | "bank" | "cash";
}

export const PAYMENT_PROVIDERS: PaymentProviderOption[] = [
  { provider: "Cash on Delivery (COD)", regionHint: "Local Delivery & Pay at Door", category: "cash" },
  { provider: "ZainCash", regionHint: "Iraq & Middle East · Instant", category: "mobile" },
  { provider: "AsiaHawala", regionHint: "Iraq · Mobile Cash Wallet", category: "mobile" },
  { provider: "FastPay", regionHint: "Kurdistan & Iraq · Instant", category: "mobile" },
  { provider: "JazzCash", regionHint: "Pakistan · 1-Tap Mobile Cash", category: "mobile" },
  { provider: "EasyPaisa", regionHint: "Pakistan · Instant Wallet", category: "mobile" },
  { provider: "Mobile SIM Load (Asiacell / Zain / Korek / Jazz / Zong / STC)", regionHint: "Direct Airtime / SIM Balance", category: "mobile" },
  { provider: "Visa / Mastercard", regionHint: "180+ Countries", category: "card" },
  { provider: "Apple Pay / Google Pay", regionHint: "Global 1-Tap", category: "wallet" },
  { provider: "Stripe Global", regionHint: "North America & Europe", category: "card" },
  { provider: "Payoneer", regionHint: "Global Exporters & Freelancers", category: "bank" },
  { provider: "UPI Instant", regionHint: "India", category: "mobile" },
  { provider: "M-Pesa / MTN MoMo", regionHint: "Africa", category: "mobile" },
  { provider: "Alipay / WeChat Pay", regionHint: "China & Asia-Pacific", category: "wallet" },
  { provider: "Direct International SWIFT/IBAN", regionHint: "All 7 Continents", category: "bank" },
];

export const USER_ROLE_LABELS: Record<UserRole, { label: string; summary: string }> = {
  daily_worker: {
    label: "Daily Worker",
    summary: "100% Free to Join · Get hired locally & globally with daily Safe Escrow payouts",
  },
  reseller: {
    label: "Zero-Investment Reseller",
    summary: "100% Free to Join · Sell factory stock with $0 upfront capital & keep profit",
  },
  shopkeeper: {
    label: "Local Shopkeeper",
    summary: "100% Free to Join · Launch an Auto-Cash VIP Storefront in 10 seconds",
  },
  factory: {
    label: "Global Factory / Manufacturer",
    summary: "Free to Join · Bulk export direct · Optional $19.99/mo Golden VIP Partner Badge",
  },
  buyer: {
    label: "Global Buyer / Student / Scholar",
    summary: "100% Free to Join · 1-tap checkout in 180+ currencies with Safe Escrow",
  },
};
