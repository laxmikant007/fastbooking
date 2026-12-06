import { Types } from "mongoose";
import { BranchModel, ServiceModel, EmployeeModel, ResourceModel, AppointmentModel } from "@/models";
import { AppointmentStatus, ResourceType } from "@/constants/enums";
import { computeSlots } from "@/services/availability";
import { atTime } from "@/utils/interval";

const DATE = "2026-12-07";
const W = atTime(DATE, "00:00").getUTCDay();
const hhmm = (d: Date) => d.toISOString().slice(11, 16);
const biz = new Types.ObjectId();

async function branch(open = "09:00", close = "12:00") {
  return BranchModel.create({ businessId: biz, name: "B", operatingHours: [{ weekday: W, open, close }] });
}
async function service(extra: Record<string, unknown> = {}) {
  return ServiceModel.create({ businessId: biz, name: "Cut", basePrice: 100, durationMin: 30, ...extra });
}
async function employee(branchIds: Types.ObjectId[], serviceId: Types.ObjectId, extra: Record<string, unknown> = {}) {
  return EmployeeModel.create({
    businessId: biz, name: "Emp", branchIds, serviceIds: [serviceId],
    schedules: branchIds.map((b) => ({ branchId: b, weekday: W, start: "09:00", end: "12:00" })),
    ...extra,
  });
}

describe("availability engine", () => {
  it("slices branch hours minus break minus existing appointment", async () => {
    const b = await branch();
    const s = await service();
    const e = await employee([b._id], s._id, { breaks: [{ branchId: b._id, weekday: W, start: "10:00", end: "10:30" }] });
    await AppointmentModel.create({
      businessId: biz, branchId: b._id, customerId: new Types.ObjectId(), employeeId: e._id,
      services: [], start: atTime(DATE, "11:00"), end: atTime(DATE, "11:30"), totalPrice: 100, status: AppointmentStatus.CONFIRMED,
    });
    const slots = await computeSlots({ branchId: String(b._id), serviceId: String(s._id), date: DATE });
    expect(slots.map((x) => hhmm(x.start))).toEqual(["09:00", "09:30", "10:30", "11:30"]);
  });

  it("prevents cross-branch overlap for an employee working at two branches", async () => {
    const a = await branch();
    const b = await branch();
    const s = await service({ durationMin: 60 });
    const e = await employee([a._id, b._id], s._id);
    // appointment at branch A blocks the same interval when querying branch B
    await AppointmentModel.create({
      businessId: biz, branchId: a._id, customerId: new Types.ObjectId(), employeeId: e._id,
      services: [], start: atTime(DATE, "10:00"), end: atTime(DATE, "11:00"), totalPrice: 100, status: AppointmentStatus.CONFIRMED,
    });
    const slots = await computeSlots({ branchId: String(b._id), serviceId: String(s._id), date: DATE });
    expect(slots.map((x) => hhmm(x.start))).toEqual(["09:00", "11:00"]);
  });

  it("excludes a slot when the only required resource is busy", async () => {
    const b = await branch("09:00", "11:00");
    const s = await service({ durationMin: 60, requiredResourceTypes: [ResourceType.CONSULTATION_ROOM] });
    const e = await employee([b._id], s._id);
    const room = await ResourceModel.create({ businessId: biz, branchId: b._id, type: ResourceType.CONSULTATION_ROOM, name: "Room 1" });
    // the room is occupied 09:00-10:00 by another employee's appointment
    await AppointmentModel.create({
      businessId: biz, branchId: b._id, customerId: new Types.ObjectId(), employeeId: new Types.ObjectId(),
      resourceIds: [room._id], services: [], start: atTime(DATE, "09:00"), end: atTime(DATE, "10:00"), totalPrice: 100, status: AppointmentStatus.CONFIRMED,
    });
    const slots = await computeSlots({ branchId: String(b._id), serviceId: String(s._id), date: DATE });
    expect(slots.map((x) => hhmm(x.start))).toEqual(["10:00"]);
    expect(slots[0].resourceIds).toEqual([String(room._id)]);
    expect(slots[0].employeeId).toBe(String(e._id));
  });
});
