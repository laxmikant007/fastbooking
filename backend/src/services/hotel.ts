import mongoose, { Types } from "mongoose";
import { randomUUID } from "crypto";
import { BusinessModel, BranchModel, ServiceModel, ReservationModel, AppointmentModel } from "@/models";
import { AppointmentStatus } from "@/constants/enums";
import { env } from "@/config/env";
import { withLocks } from "@/utils/lock";
import { ApiError } from "@/utils/apiError";

const LOCK_TTL_MS = 5_000;
const DAY = 86_400_000;
export const TAX_RATE = 0.12; // 12% taxes & fees

/** Normalise any date to a UTC midnight (hotel stays are reckoned by date, not time). */
const dayUTC = (d: string | Date) => {
  const x = new Date(d);
  return new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()));
};
export const nightsBetween = (checkIn: string | Date, checkOut: string | Date) =>
  Math.round((+dayUTC(checkOut) - +dayUTC(checkIn)) / DAY);

/** Server-side price breakdown — the frontend never computes the payable amount. */
export function priceBreakdown(rate: number, nights: number, rooms: number) {
  const subtotal = rate * nights * rooms;
  const taxes = Math.round(subtotal * TAX_RATE);
  return { pricePerNight: rate, nights, rooms, subtotal, taxes, total: subtotal + taxes };
}

const HOTEL_CARD_FIELDS = "name city photoUrl rating reviewCount starCategory propertyType amenities";

/** Featured / searchable hotel list with a "from" nightly price. */
export async function listHotels(opts: { city?: string; q?: string } = {}) {
  const filter: Record<string, unknown> = { isActive: true };
  if (opts.city) filter.city = new RegExp(`^${opts.city}$`, "i");
  if (opts.q) filter.$or = [{ name: new RegExp(opts.q, "i") }, { city: new RegExp(opts.q, "i") }];
  const hotels = await BusinessModel.find(filter).select(HOTEL_CARD_FIELDS).lean();
  const ids = hotels.map((h) => h._id);
  const cheapest = await ServiceModel.aggregate([
    { $match: { businessId: { $in: ids }, isActive: true } },
    { $group: { _id: "$businessId", priceFrom: { $min: "$basePrice" } } },
  ]);
  const priceMap = new Map(cheapest.map((c) => [String(c._id), c.priceFrom as number]));
  return hotels.map((h) => ({ ...h, priceFrom: priceMap.get(String(h._id)) ?? null }));
}

/** Distinct destination cities (for the discovery "destinations" row). */
export async function listDestinations() {
  const rows = await BusinessModel.aggregate([
    { $match: { isActive: true, city: { $ne: null } } },
    { $group: { _id: "$city", hotels: { $sum: 1 }, photo: { $first: "$photoUrl" } } },
    { $sort: { hotels: -1 } },
  ]);
  return rows.map((r) => ({ city: r._id as string, hotels: r.hotels as number, photo: r.photo as string | null }));
}

/** Full hotel details + its room types. */
export async function getHotel(id: string) {
  const hotel = await BusinessModel.findOne({ _id: id, isActive: true }).lean();
  if (!hotel) throw ApiError.notFound("Hotel not found");
  const branch = await BranchModel.findOne({ businessId: id, isActive: true }).select("name address").lean();
  const rooms = await ServiceModel.find({ businessId: id, isActive: true })
    .select("name photoUrl images basePrice maxOccupancy bedConfig amenities quantity")
    .lean();
  return { hotel, branch, rooms };
}

/** Rooms of a room-type already held/booked that overlap [start, end). Half-open so same-day turnover is fine. */
async function countBooked(roomTypeId: string, start: Date, end: Date, session?: mongoose.ClientSession) {
  const sid = new Types.ObjectId(roomTypeId);
  const resvQ = ReservationModel.find({ serviceIds: sid, expiresAt: { $gt: new Date() }, slotStart: { $lt: end }, slotEnd: { $gt: start } }).select("rooms");
  const apptQ = AppointmentModel.find({ "services.serviceId": sid, status: { $ne: AppointmentStatus.CANCELLED }, start: { $lt: end }, end: { $gt: start } }).select("rooms");
  if (session) { resvQ.session(session); apptQ.session(session); }
  const [resv, appt] = await Promise.all([resvQ.lean(), apptQ.lean()]);
  const sum = (arr: Array<{ rooms?: number }>) => arr.reduce((s, x) => s + (x.rooms ?? 1), 0);
  return sum(resv) + sum(appt);
}

/** Availability + price for a room type over a date range. */
export async function roomAvailability(roomTypeId: string, checkIn: string | Date, checkOut: string | Date, rooms = 1) {
  const room = await ServiceModel.findById(roomTypeId).lean();
  if (!room) throw ApiError.notFound("Room not found");
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) throw ApiError.badRequest("Check-out must be after check-in");
  const used = await countBooked(roomTypeId, dayUTC(checkIn), dayUTC(checkOut));
  const availableCount = Math.max(0, (room.quantity ?? 0) - used);
  return { available: availableCount >= rooms, availableCount, ...priceBreakdown(room.basePrice, nights, rooms) };
}

export interface StayHoldInput {
  businessId: string; branchId: string; roomTypeId: string;
  checkIn: string | Date; checkOut: string | Date; customerId: string; rooms?: number; guests?: number;
}

/**
 * Hold room inventory for a stay. Concurrency: a Redis lock per room-type serialises racing holds, and the
 * count-vs-quantity check runs inside a transaction — so two guests can never oversubscribe the last room.
 */
export async function holdStay(input: StayHoldInput) {
  const start = dayUTC(input.checkIn), end = dayUTC(input.checkOut);
  const nights = nightsBetween(start, end);
  if (nights < 1) throw ApiError.badRequest("Check-out must be after check-in");
  const rooms = Math.max(1, Math.floor(input.rooms ?? 1));
  const groupId = randomUUID();
  const expiresAt = new Date(Date.now() + env.reservationTtlMinutes * 60_000);

  return withLocks([`lock:room:${input.roomTypeId}`], LOCK_TTL_MS, async () => {
    const session = await mongoose.startSession();
    try {
      let breakdown!: ReturnType<typeof priceBreakdown>;
      await session.withTransaction(async () => {
        await ReservationModel.deleteMany({ expiresAt: { $lte: new Date() } }).session(session);
        const room = await ServiceModel.findById(input.roomTypeId).session(session).lean();
        if (!room) throw ApiError.badRequest("Unknown room");
        const used = await countBooked(input.roomTypeId, start, end, session);
        if (used + rooms > (room.quantity ?? 0)) throw ApiError.conflict("No rooms available for those dates");
        breakdown = priceBreakdown(room.basePrice, nights, rooms);
        await ReservationModel.create([{
          businessId: input.businessId, branchId: input.branchId, groupId, customerId: input.customerId,
          serviceIds: [new Types.ObjectId(input.roomTypeId)], rooms, guests: input.guests ?? 1,
          slotStart: start, slotEnd: end, totalPrice: breakdown.total, expiresAt,
        }], { session });
      });
      return { groupId, ...breakdown };
    } finally {
      await session.endSession();
    }
  });
}
