import mongoose, { Types } from "mongoose";
import { randomUUID } from "crypto";
import {
  ReservationModel, AppointmentModel, ServiceModel, BusinessModel, Reservation,
} from "@/models";
import { AppointmentStatus } from "@/constants/enums";
import { env } from "@/config/env";
import { withLocks, entityKey } from "@/utils/lock";
import { ApiError } from "@/utils/apiError";
import { emitAppointment } from "@/sockets";
import { notifyOnCancel } from "@/services/waitlist";

const LOCK_TTL_MS = 5_000;

export interface HoldItem {
  serviceId: string;
  employeeId: string;
  resourceIds?: string[];
  slotStart: Date;
  slotEnd: Date;
}
export interface HoldInput {
  businessId: string;
  branchId: string;
  customerId: string;
  items: HoldItem[];
}

async function priceFor(serviceId: string, branchId: string): Promise<{ price: number; name: string; durationMin: number }> {
  const s = await ServiceModel.findById(serviceId).lean();
  if (!s) throw ApiError.badRequest("Unknown service");
  const override = (s.branchPricing ?? []).find((bp) => String(bp.branchId) === branchId);
  return { price: override?.price ?? s.basePrice, name: s.name, durationMin: s.durationMin };
}

/** Is the (employee | resource) interval already taken by a live reservation or a non-cancelled appointment? */
async function hasConflict(field: "employeeId" | "resourceIds", id: Types.ObjectId, start: Date, end: Date, session: mongoose.ClientSession) {
  const resv = await ReservationModel.findOne({ [field]: id, expiresAt: { $gt: new Date() }, slotStart: { $lt: end }, slotEnd: { $gt: start } }).session(session);
  if (resv) return true;
  const appt = await AppointmentModel.findOne({ [field]: id, status: { $ne: AppointmentStatus.CANCELLED }, start: { $lt: end }, end: { $gt: start } }).session(session);
  return Boolean(appt);
}

/**
 * Place a temporary hold on one or more (employee, slot, resources) items, all-or-nothing.
 * Layer 1: Redis locks (fast mutual exclusion). Layer 2: within a transaction, re-check conflicts and
 * insert Reservations — the unique indexes are the hard guarantee if two writers race past the check.
 * Layer 3: expiresAt (TTL) releases abandoned holds.
 */
export async function hold(input: HoldInput) {
  if (!input.items.length) throw ApiError.badRequest("No items to book");
  const groupId = randomUUID();
  const expiresAt = new Date(Date.now() + env.reservationTtlMinutes * 60_000);

  // Coarse per-employee / per-resource locks: overlapping holds (even with different slotStart)
  // contend for the same lock, so the overlap-aware conflict check below is authoritative. The unique
  // index remains a backstop for exact-start races.
  const keys = input.items.flatMap((it) => [
    entityKey("emp", it.employeeId),
    ...(it.resourceIds ?? []).map((r) => entityKey("res", r)),
  ]);

  return withLocks(keys, LOCK_TTL_MS, async () => {
    const session = await mongoose.startSession();
    try {
      let created: Reservation[] = [];
      let total = 0;
      await session.withTransaction(async () => {
        created = [];
        total = 0;
        // Clear ALL expired holds so a stale unique key (employee OR resource) can't block a fresh hold
        // (belt-and-braces with the TTL index + sweeper job).
        await ReservationModel.deleteMany({ expiresAt: { $lte: new Date() } }).session(session);
        for (const it of input.items) {
          const empId = new Types.ObjectId(it.employeeId);
          if (await hasConflict("employeeId", empId, it.slotStart, it.slotEnd, session)) {
            throw ApiError.conflict("Employee slot no longer available");
          }
          for (const r of it.resourceIds ?? []) {
            if (await hasConflict("resourceIds", new Types.ObjectId(r), it.slotStart, it.slotEnd, session)) {
              throw ApiError.conflict("Resource no longer available");
            }
          }
          const { price } = await priceFor(it.serviceId, input.branchId);
          total += price;
          const [doc] = await ReservationModel.create(
            [{
              businessId: input.businessId, branchId: input.branchId, groupId, customerId: input.customerId,
              employeeId: empId, resourceIds: (it.resourceIds ?? []).map((r) => new Types.ObjectId(r)),
              serviceIds: [new Types.ObjectId(it.serviceId)], slotStart: it.slotStart, slotEnd: it.slotEnd,
              totalPrice: price, expiresAt,
            }],
            { session },
          );
          created.push(doc);
        }
      });
      return { groupId, reservations: created, totalPrice: total, expiresAt };
    } catch (err) {
      if ((err as { code?: number }).code === 11000) throw ApiError.conflict("Slot just taken");
      throw err;
    } finally {
      await session.endSession();
    }
  });
}

/** Convert a held reservation group into confirmed appointments (after verified payment). */
export async function confirm(groupId: string, paymentId?: string) {
  const session = await mongoose.startSession();
  try {
    let appointments: unknown[] = [];
    await session.withTransaction(async () => {
      const reservations = await ReservationModel.find({ groupId, expiresAt: { $gt: new Date() } }).session(session);
      if (!reservations.length) throw ApiError.conflict("Reservation expired or already confirmed");
      const docs = [];
      for (const r of reservations) {
        const services = [];
        for (const sid of r.serviceIds) {
          const info = await priceFor(String(sid), String(r.branchId));
          services.push({ serviceId: sid, name: info.name, price: info.price, durationMin: info.durationMin });
        }
        docs.push({
          businessId: r.businessId, branchId: r.branchId, groupId, customerId: r.customerId,
          employeeId: r.employeeId, resourceIds: r.resourceIds, services,
          rooms: r.rooms ?? 1, guests: r.guests ?? 1,
          start: r.slotStart, end: r.slotEnd, totalPrice: r.totalPrice, amountPaid: paymentId ? r.totalPrice : 0,
          status: AppointmentStatus.CONFIRMED, paymentId: paymentId ? new Types.ObjectId(paymentId) : undefined,
        });
      }
      appointments = await AppointmentModel.create(docs, { session });
      await ReservationModel.deleteMany({ groupId }).session(session);
    });
    for (const a of appointments as Array<{ businessId: unknown; branchId: unknown; _id: unknown }>) {
      emitAppointment("confirmed", a);
    }
    return appointments;
  } finally {
    await session.endSession();
  }
}

/** Cancel an appointment, applying the business cancellation policy. */
export async function cancel(appointmentId: string) {
  const appt = await AppointmentModel.findById(appointmentId);
  if (!appt) throw ApiError.notFound("Appointment not found");
  if (appt.status === AppointmentStatus.CANCELLED) throw ApiError.badRequest("Already cancelled");
  const biz = await BusinessModel.findById(appt.businessId).lean();
  const windowH = biz?.settings?.cancellationWindowHours ?? 24;
  const feePct = biz?.settings?.cancellationFeePercent ?? 0;
  const hoursUntil = (+appt.start - Date.now()) / 3_600_000;
  const feeCharged = hoursUntil >= windowH ? 0 : Math.round(appt.totalPrice * (feePct / 100));
  appt.status = AppointmentStatus.CANCELLED;
  await appt.save();
  emitAppointment("cancelled", appt);
  // Offer the freed slot to the first waiting customer for any of its services.
  await notifyOnCancel(appt.branchId, appt.services.map((s) => s.serviceId));
  return { cancelled: true, feeCharged, appointment: appt };
}

/** Move an appointment to a new slot (lock + conflict re-check on the backend). */
export async function reschedule(appointmentId: string, newStart: Date, newEnd: Date, newEmployeeId?: string) {
  const appt = await AppointmentModel.findById(appointmentId);
  if (!appt) throw ApiError.notFound("Appointment not found");
  const employeeId = newEmployeeId ? new Types.ObjectId(newEmployeeId) : appt.employeeId;
  if (!employeeId) throw ApiError.badRequest("This booking has no assigned provider to reschedule");
  const keys = [entityKey("emp", String(employeeId)), ...appt.resourceIds.map((r) => entityKey("res", String(r)))];
  return withLocks(keys, LOCK_TTL_MS, async () => {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        if (await hasConflict("employeeId", employeeId, newStart, newEnd, session)) throw ApiError.conflict("New slot not available");
        for (const r of appt.resourceIds) {
          if (await hasConflict("resourceIds", r, newStart, newEnd, session)) throw ApiError.conflict("Resource not available");
        }
        appt.employeeId = employeeId;
        appt.start = newStart;
        appt.end = newEnd;
        await appt.save({ session });
      });
      return appt;
    } finally {
      await session.endSession();
    }
  });
}
