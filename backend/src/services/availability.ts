import { Types } from "mongoose";
import {
  BranchModel, ServiceModel, EmployeeModel, ResourceModel, AppointmentModel, ReservationModel,
} from "@/models";
import { AppointmentStatus } from "@/constants/enums";
import { Interval, atTime, subtractAll, sliceBlocks, overlaps } from "@/utils/interval";
import { ApiError } from "@/utils/apiError";

export interface Slot {
  start: Date;
  end: Date;
  employeeId: string;
  resourceIds: string[];
}

export interface ComputeInput {
  branchId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  employeeId?: string;
  stepMin?: number; // slot granularity; defaults to the occupied block length
}

const dayBounds = (date: string): Interval => ({ start: atTime(date, "00:00"), end: atTime(date, "23:59") });

/** Busy intervals for an employee on a date, across ALL branches (prevents cross-branch overlap). */
async function employeeBusy(employeeId: Types.ObjectId, day: Interval): Promise<Interval[]> {
  const [appts, resvs] = await Promise.all([
    AppointmentModel.find({ employeeId, status: { $ne: AppointmentStatus.CANCELLED }, start: { $lt: day.end }, end: { $gt: day.start } }).lean(),
    ReservationModel.find({ employeeId, expiresAt: { $gt: new Date() }, slotStart: { $lt: day.end }, slotEnd: { $gt: day.start } }).lean(),
  ]);
  return [
    ...appts.map((a) => ({ start: a.start as Date, end: a.end as Date })),
    ...resvs.map((r) => ({ start: r.slotStart as Date, end: r.slotEnd as Date })),
  ];
}

/** Busy intervals for a single resource on a date. */
async function resourceBusy(resourceId: Types.ObjectId, day: Interval): Promise<Interval[]> {
  const [appts, resvs] = await Promise.all([
    AppointmentModel.find({ resourceIds: resourceId, status: { $ne: AppointmentStatus.CANCELLED }, start: { $lt: day.end }, end: { $gt: day.start } }).lean(),
    ReservationModel.find({ resourceIds: resourceId, expiresAt: { $gt: new Date() }, slotStart: { $lt: day.end }, slotEnd: { $gt: day.start } }).lean(),
  ]);
  return [
    ...appts.map((a) => ({ start: a.start as Date, end: a.end as Date })),
    ...resvs.map((r) => ({ start: r.slotStart as Date, end: r.slotEnd as Date })),
  ];
}

/**
 * Compute bookable slots from business rules: branch hours − employee off-hours/breaks/leave −
 * existing bookings, sliced by service block length, each slot validated to have a free resource of
 * every required type.
 */
export async function computeSlots(input: ComputeInput): Promise<Slot[]> {
  const branch = await BranchModel.findById(input.branchId).lean();
  const service = await ServiceModel.findById(input.serviceId).lean();
  if (!branch || !service) throw ApiError.notFound("Branch or service not found");

  // Service availability at this branch.
  if (service.availableBranchIds?.length && !service.availableBranchIds.some((b) => String(b) === input.branchId)) return [];
  // Branch holiday.
  if (branch.holidays?.includes(input.date)) return [];

  const weekday = atTime(input.date, "00:00").getUTCDay();
  const day = dayBounds(input.date);
  const blockMs = (service.durationMin + (service.prepTimeMin ?? 0) + (service.cleanupTimeMin ?? 0)) * 60_000;
  const stepMs = (input.stepMin ?? service.durationMin + (service.prepTimeMin ?? 0) + (service.cleanupTimeMin ?? 0)) * 60_000;

  // Branch operating window(s) for the weekday.
  const branchWindows: Interval[] = (branch.operatingHours ?? [])
    .filter((h) => h.weekday === weekday && !h.isClosed)
    .map((h) => ({ start: atTime(input.date, h.open!), end: atTime(input.date, h.close!) }));
  if (!branchWindows.length) return [];

  // Candidate employees: assigned to branch, can perform the service.
  const empFilter: Record<string, unknown> = {
    businessId: branch.businessId,
    branchIds: new Types.ObjectId(input.branchId),
    serviceIds: new Types.ObjectId(input.serviceId),
    isActive: true,
  };
  if (input.employeeId) empFilter._id = new Types.ObjectId(input.employeeId);
  const employees = await EmployeeModel.find(empFilter).lean();

  // Resources at branch grouped by required type (computed once).
  const requiredTypes = service.requiredResourceTypes ?? [];
  const resourcesByType = new Map<string, { id: Types.ObjectId; busy: Interval[] }[]>();
  for (const type of requiredTypes) {
    const resources = await ResourceModel.find({ branchId: input.branchId, type, isActive: true }).lean();
    const withBusy = await Promise.all(resources.map(async (r) => ({ id: r._id as Types.ObjectId, busy: await resourceBusy(r._id as Types.ObjectId, day) })));
    resourcesByType.set(type, withBusy);
  }

  const slots: Slot[] = [];
  for (const emp of employees) {
    // employee working windows at this branch for the weekday
    const work: Interval[] = (emp.schedules ?? [])
      .filter((s) => s.weekday === weekday && String(s.branchId) === input.branchId)
      .map((s) => ({ start: atTime(input.date, s.start), end: atTime(input.date, s.end) }));
    // intersect branch windows with employee work windows
    let free: Interval[] = [];
    for (const bw of branchWindows) {
      for (const ww of work) {
        const s = new Date(Math.max(+bw.start, +ww.start));
        const e = new Date(Math.min(+bw.end, +ww.end));
        if (+e > +s) free.push({ start: s, end: e });
      }
    }
    // subtract breaks, leaves, existing bookings
    const breaks: Interval[] = (emp.breaks ?? [])
      .filter((b) => b.weekday === weekday && (!b.branchId || String(b.branchId) === input.branchId))
      .map((b) => ({ start: atTime(input.date, b.start!), end: atTime(input.date, b.end!) }));
    const leaves: Interval[] = (emp.leaves ?? []).filter((l) => l.approved).map((l) => ({ start: l.start as Date, end: l.end as Date }));
    const busy = [...breaks, ...leaves, ...(await employeeBusy(emp._id as Types.ObjectId, day))];
    free = subtractAll(free, busy);

    for (const interval of free) {
      for (const block of sliceBlocks(interval, blockMs, stepMs)) {
        const chosen: string[] = [];
        let ok = true;
        for (const type of requiredTypes) {
          const pool = resourcesByType.get(type) ?? [];
          const avail = pool.find((r) => !r.busy.some((b) => overlaps(b, block)) && !chosen.includes(String(r.id)));
          if (!avail) { ok = false; break; }
          chosen.push(String(avail.id));
        }
        if (ok) slots.push({ start: block.start, end: block.end, employeeId: String(emp._id), resourceIds: chosen });
      }
    }
  }

  slots.sort((a, b) => +a.start - +b.start);
  return slots;
}
