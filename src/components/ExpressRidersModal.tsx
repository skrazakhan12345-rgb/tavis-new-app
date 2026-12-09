import React, { useMemo, useState } from "react";
import {
  Bike,
  Car,
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
  Wallet,
  X,
} from "lucide-react";
import { formatMoney } from "../data/currencies";
import { DeliveryRequestItem, ExpressRiderProfile } from "../types/user";
import { LiveCameraCaptureBox } from "./LiveCameraCaptureBox";

const RIDER_CITIES = [
  "All Cities",
  "Najaf",
  "Baghdad",
  "Basra",
  "Lahore",
  "Karachi",
  "Islamabad",
  "Dubai",
];

interface ExpressRidersModalProps {
  isOpen: boolean;
  onClose: () => void;
  currencyCode: string;
  riderProfile: ExpressRiderProfile | null;
  deliveryRequests: DeliveryRequestItem[];
  onRegisterRider: (profile: ExpressRiderProfile) => void;
  onAcceptDelivery: (reqId: string) => void;
  onCompleteDelivery: (reqId: string) => void;
  onNavigateOnMap?: (req: DeliveryRequestItem) => void;
}

export const ExpressRidersModal: React.FC<ExpressRidersModalProps> = ({
  isOpen,
  onClose,
  currencyCode,
  riderProfile,
  deliveryRequests,
  onRegisterRider,
  onAcceptDelivery,
  onCompleteDelivery,
  onNavigateOnMap,
}) => {
  const [cityFilter, setCityFilter] = useState(riderProfile?.city || "All Cities");
  const [driverName, setDriverName] = useState(riderProfile?.displayName || "");
  const [driverCity, setDriverCity] = useState(riderProfile?.city || "Baghdad");
  const [vehicleType, setVehicleType] = useState<"bike" | "car">(riderProfile?.vehicleType || "bike");
  const [idVerified, setIdVerified] = useState(Boolean(riderProfile?.idVerified));
  const [formError, setFormError] = useState<string | null>(null);

  const visibleRequests = useMemo(() => {
    if (cityFilter === "All Cities") return deliveryRequests;
    const filtered = deliveryRequests.filter(
      (r) => r.city.toLowerCase() === cityFilter.toLowerCase()
    );
    return filtered.length > 0 ? filtered : deliveryRequests;
  }, [cityFilter, deliveryRequests]);

  if (!isOpen) return null;

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (driverName.trim().length < 2) {
      setFormError("Please enter your legal rider name.");
      return;
    }
    if (!idVerified) {
      setFormError("Please complete the Live Camera ID & Vehicle check first.");
      return;
    }
    onRegisterRider({
      riderId: riderProfile?.riderId || `rider_${Date.now()}`,
      displayName: driverName.trim().slice(0, 80),
      city: driverCity,
      vehicleType,
      idVerified: true,
      isAvailable: true,
      completedDeliveries: riderProfile?.completedDeliveries ?? 0,
      trustScorePct: riderProfile?.trustScorePct ?? 99,
      ratingStars: riderProfile?.ratingStars ?? 4.9,
    });
    setCityFilter(driverCity);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-950 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Bike className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight">
                TAVIS Express Riders Network
              </h2>
              <p className="text-xs text-emerald-200">
                Local bike &amp; car couriers in Najaf, Baghdad, Lahore, Karachi · Earn instant delivery fees
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            aria-label="Close Express Riders"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Rider Verified Profile Card OR Registration */}
          {riderProfile?.idVerified ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                  {riderProfile.vehicleType === "car" ? (
                    <Car className="w-5 h-5" />
                  ) : (
                    <Bike className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm font-extrabold text-slate-950">
                      {riderProfile.displayName}
                    </strong>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>ID Verified Rider</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold inline-flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span>
                        {riderProfile.trustScorePct}% Trusted · ★ {riderProfile.ratingStars.toFixed(1)}
                      </span>
                    </span>
                  </div>
                  <span className="text-xs text-slate-600 block mt-0.5">
                    {riderProfile.city} · {riderProfile.vehicleType === "car" ? "Express Car" : "Motorbike Courier"} ·{" "}
                    {riderProfile.completedDeliveries} deliveries completed
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onRegisterRider({
                    ...riderProfile,
                    isAvailable: !riderProfile.isAvailable,
                  })
                }
                className={`min-h-[38px] px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                  riderProfile.isAvailable
                    ? "bg-emerald-700 text-white"
                    : "bg-slate-200 text-slate-800"
                }`}
              >
                {riderProfile.isAvailable ? "● Online for Requests" : "Offline (Tap to Go Online)"}
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleRegisterSubmit}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>1. Register as a Local Delivery Rider (ID Verified)</span>
                </h3>
                <span className="text-[11px] text-emerald-700 font-bold">
                  Instant cash-out via ZainCash · QiCard · JazzCash · EasyPaisa
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Full Legal Name (matching ID)"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                />
                <select
                  value={driverCity}
                  onChange={(e) => setDriverCity(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold"
                >
                  {RIDER_CITIES.filter((c) => c !== "All Cities").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVehicleType("bike")}
                    className={`min-h-[40px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      vehicleType === "bike"
                        ? "bg-slate-950 text-white border-slate-950"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    <Bike className="w-4 h-4" />
                    <span>Bike</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVehicleType("car")}
                    className={`min-h-[40px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      vehicleType === "car"
                        ? "bg-slate-950 text-white border-slate-950"
                        : "bg-white text-slate-700 border-slate-200"
                    }`}
                  >
                    <Car className="w-4 h-4" />
                    <span>Car</span>
                  </button>
                </div>
              </div>

              <LiveCameraCaptureBox
                mode="photo_or_clip"
                compact
                title="Live Rider ID & Vehicle Plate Check (Unfiltered Camera)"
                subtitle="Snap your ID card or vehicle live so shopkeepers trust your dispatch."
                storageFolder="rider_id_checks"
                onVerified={() => {
                  setIdVerified(true);
                  setFormError(null);
                }}
              />

              {formError && (
                <p className="text-xs font-semibold text-rose-700">{formError}</p>
              )}

              <button
                type="submit"
                disabled={!idVerified}
                className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-extrabold cursor-pointer"
              >
                {idVerified
                  ? "Activate ID-Verified Rider Account"
                  : "Complete Live ID Check Above First"}
              </button>
            </form>
          )}

          {/* City Filter + Live Dispatch Queue */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-950 flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-blue-600" />
                <span>Nearby Store Delivery Requests ({visibleRequests.length})</span>
              </h3>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                aria-label="Filter delivery requests by city"
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
              >
                {RIDER_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visibleRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-extrabold inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{req.city}</span>
                      </span>
                      <span className="font-mono-num text-sm font-extrabold text-emerald-700 inline-flex items-center gap-1">
                        <Wallet className="w-3.5 h-3.5" />
                        <span>+{formatMoney(req.feeUsd, currencyCode)} Fee</span>
                      </span>
                    </div>
                    <strong className="text-sm font-bold text-slate-950 block">
                      {req.productTitle}
                    </strong>
                    <span className="text-xs text-slate-600 block">
                      Store: <strong>{req.storeName}</strong>
                    </span>
                    <div className="text-[11px] text-slate-600 space-y-0.5 pt-1">
                      <p>📦 Pickup: {req.pickupArea}</p>
                      <p>📍 Dropoff: {req.dropoffArea}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">
                      {req.status === "open"
                        ? "Ready for Pickup"
                        : req.status === "accepted"
                        ? `In Transit (${req.assignedRiderName || "Rider"})`
                        : "Delivered & Paid ✓"}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {onNavigateOnMap && (
                        <button
                          type="button"
                          onClick={() => onNavigateOnMap(req)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#5A0016]" />
                          <span>VIP Map</span>
                        </button>
                      )}

                      {req.status === "open" && (
                        <button
                          type="button"
                          disabled={!riderProfile?.idVerified}
                          onClick={() => onAcceptDelivery(req.id)}
                          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-extrabold cursor-pointer"
                        >
                          {riderProfile?.idVerified ? "Accept Ride" : "Verify ID First"}
                        </button>
                      )}

                      {req.status === "accepted" && (
                        <button
                          type="button"
                          onClick={() => onCompleteDelivery(req.id)}
                          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Delivered (+{formatMoney(req.feeUsd, currencyCode)})</span>
                        </button>
                      )}

                      {req.status === "delivered" && (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-extrabold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Fee Credited</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
