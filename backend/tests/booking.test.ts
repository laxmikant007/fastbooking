import { Types } from "mongoose";
import { ReservationModel, AppointmentModel, ServiceModel, EmployeeModel, BusinessModel } from "@/models";
import { AppointmentStatus } from "@/constants/enums";
import { hold, confirm, cancel } from "@/services/booking";
import { atTime } from "@/utils/interval";

const biz = new Types.ObjectId();
const branch = new Types.ObjectId();
const customer = new Types.ObjectId();
const DATE = "2026-12-07";

async function service(price = 100) {
  const s = await ServiceModel.create({ businessId: biz, name: "Cut", basePrice: price, durationMin: 60 });
  return s;
}
async function employee() {
  return EmployeeModel.create({ businessId: biz, name: "Emp", branchIds: [branch] });
}
function item(serviceId: Types.ObjectId, employeeId: Types.ObjectId, resourceIds: Types.ObjectId[] = []) {
  return { serviceId: String(serviceId), employeeId: String(employeeId), resourceIds: resourceIds.map(String), slotStart: atTime(DATE, "10:00"), slotEnd: atTime(DATE, "11:00") };
}
const input = (items: ReturnType<typeof item>[]) => ({ businessId: String(biz), branchId: String(branch), customerId: String(customer), items });

describe("booking concurrency & lifecycle", () => {
  it("allows only one of two simultaneous holds on the same employee slot", async () => {
    const s = await service();
    const e = await employee();
    const results = await Promise.allSettled([hold(input([item(s._id, e._id)])), hold(input([item(s._id, e._id)]))]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await ReservationModel.countDocuments({ employeeId: e._id })).toBe(1);
  });

  it("releases an expired hold so the slot can be held again", async () => {
    const s = await service();
    const e = await employee();
    // a stale, already-expired reservation occupying the exact slot
    await ReservationModel.create({
      businessId: biz, branchId: branch, employeeId: e._id, serviceIds: [s._id],
      slotStart: atTime(DATE, "10:00"), slotEnd: atTime(DATE, "11:00"), expiresAt: new Date(Date.now() - 1000),
    });
    const res = await hold(input([item(s._id, e._id)]));
    expect(res.reservations).toHaveLength(1);
    expect(await ReservationModel.countDocuments({ employeeId: e._id })).toBe(1);
  });

  it("holds a multi-service combination atomically, and rolls back if any item conflicts", async () => {
    const s1 = await service();
    const s2 = await service();
    const e1 = await employee();
    const e2 = await employee();
    const ok = await hold(input([item(s1._id, e1._id), item(s2._id, e2._id)]));
    expect(ok.reservations).toHaveLength(2);
    expect(new Set(ok.reservations.map((r) => r.groupId)).size).toBe(1);

    // now a conflicting appointment on e2's slot → a new group hold must fully roll back
    await AppointmentModel.create({
      businessId: biz, branchId: branch, customerId: customer, employeeId: e2._id, services: [],
      start: atTime(DATE, "14:00"), end: atTime(DATE, "15:00"), totalPrice: 100, status: AppointmentStatus.CONFIRMED,
    });
    const e3 = await employee();
    const clash = {
      businessId: String(biz), branchId: String(branch), customerId: String(customer),
      items: [
        { serviceId: String(s1._id), employeeId: String(e3._id), resourceIds: [], slotStart: atTime(DATE, "14:00"), slotEnd: atTime(DATE, "15:00") },
        { serviceId: String(s2._id), employeeId: String(e2._id), resourceIds: [], slotStart: atTime(DATE, "14:00"), slotEnd: atTime(DATE, "15:00") },
      ],
    };
    await expect(hold(clash)).rejects.toThrow();
    expect(await ReservationModel.countDocuments({ employeeId: e3._id })).toBe(0); // first item rolled back
  });

  it("confirms a held group into appointments and clears the reservations", async () => {
    const s = await service();
    const e = await employee();
    const held = await hold(input([item(s._id, e._id)]));
    const appts = await confirm(held.groupId, String(new Types.ObjectId()));
    expect(appts).toHaveLength(1);
    expect(await ReservationModel.countDocuments({ groupId: held.groupId })).toBe(0);
    expect(await AppointmentModel.countDocuments({ groupId: held.groupId, status: AppointmentStatus.CONFIRMED })).toBe(1);
  });

  it("applies the cancellation policy (fee inside the window, free outside)", async () => {
    await BusinessModel.create({ _id: biz, name: "Biz", ownerId: new Types.ObjectId(), settings: { cancellationWindowHours: 24, cancellationFeePercent: 50, rescheduleWindowHours: 12 } });
    const makeAppt = (hoursFromNow: number) => AppointmentModel.create({
      businessId: biz, branchId: branch, customerId: customer, employeeId: new Types.ObjectId(), services: [],
      start: new Date(Date.now() + hoursFromNow * 3_600_000), end: new Date(Date.now() + (hoursFromNow + 1) * 3_600_000),
      totalPrice: 100, status: AppointmentStatus.CONFIRMED,
    });
    const soon = await makeAppt(1);
    const later = await makeAppt(48);
    expect((await cancel(String(soon._id))).feeCharged).toBe(50);
    expect((await cancel(String(later._id))).feeCharged).toBe(0);
  });
});
