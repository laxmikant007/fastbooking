export interface Hotel {
  _id: string;
  name: string;
  city?: string;
  photoUrl?: string;
  rating?: number | null;
  reviewCount?: number | null;
  starCategory?: number | null;
  propertyType?: string;
  amenities?: string[];
  priceFrom?: number | null;
}

export interface Destination { city: string; hotels: number; photo?: string | null }

export interface Room {
  _id: string;
  name: string;
  photoUrl?: string;
  images?: string[];
  basePrice: number;
  maxOccupancy?: number;
  bedConfig?: string;
  amenities?: string[];
  quantity?: number;
}

export interface HotelDetail {
  hotel: Hotel & {
    description?: string;
    images?: string[];
    starCategory?: number | null;
    propertyType?: string;
    amenities?: string[];
    policies?: { checkIn?: string; checkOut?: string; cancellation?: string };
    contactPhone?: string;
  };
  branch?: { _id: string; name: string; address?: string } | null;
  rooms: Room[];
}

export interface Availability {
  available: boolean;
  availableCount: number;
  pricePerNight: number;
  nights: number;
  rooms: number;
  subtotal: number;
  taxes: number;
  total: number;
}

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const addDaysISO = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
export const nights = (ci: string, co: string) =>
  Math.max(0, Math.round((+new Date(`${co}T00:00:00Z`) - +new Date(`${ci}T00:00:00Z`)) / 86_400_000));
/** "Fri, 20 Dec 2026" */
export const fmtStay = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
