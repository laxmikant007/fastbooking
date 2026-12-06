import { Types } from "mongoose";
import {
  PackageModel, AppointmentModel, WaitlistModel, CustomerModel, ServiceModel, BusinessModel,
} from "@/models";
import { AppointmentStatus } from "@/constants/enums";
import { purchasePackage, redeemPackage } from "@/services/membership";
import { revenueByBranch } from "@/services/reports";
import { cancel } from "@/services/booking";
import { atTime } from "@/utils/interval";

const biz = new Types.ObjectId();
const branch = new Types.ObjectId();

describe("membership redemption guard", () => {
  it("prevents redeeming more sessions than remain (even concurrently)", async () => {
    const pkg = await PackageModel.create({ businessId: biz, name: "5-pack", totalSessions: 1, price: 500 });
    const purchased = await purchasePackage(String(pkg._id), String(new Types.ObjectId()));
    const results = await Promise.allSettled([redeemPackage(String(purchased._id)), redeemPackage(String(purchased._id))]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const after = await purchasePackage(String(pkg._id), String(new Types.ObjectId())); // unrelated
    expect(after.remainingSessions).toBe(1);
  });

  it("rejects redeeming an expired package", async () => {
    const pkg = await PackageModel.create({ businessId: biz, name: "x", totalSessions: 3, price: 100, validityDays: 1 });
    const purchased = await purchasePackage(String(pkg._id), String(new Types.ObjectId()));
    purchased.expiresAt = new Date(Date.now() - 1000);
    await purchased.save();
    await expect(redeemPackage(String(purchased._id))).rejects.toThrow();
  });
});

describe("reports", () => {
  it("aggregates revenue by branch from amountPaid", async () => {
    const other = new Types.ObjectId();
    await AppointmentModel.create([
      { businessId: biz, branchId: branch, customerId: new Types.ObjectId(), employeeId: new Types.ObjectId(), services: [], start: atTime("2026-12-07", "10:00"), end: atTime("2026-12-07", "11:00"), totalPrice: 100, amountPaid: 100, status: AppointmentStatus.COMPLETED },
      { businessId: biz, branchId: branch, customerId: new Types.ObjectId(), employeeId: new Types.ObjectId(), services: [], start: atTime("2026-12-07", "11:00"), end: atTime("2026-12-07", "12:00"), totalPrice: 100, amountPaid: 50, status: AppointmentStatus.CONFIRMED },
      { businessId: biz, branchId: other, customerId: new Types.ObjectId(), employeeId: new Types.ObjectId(), services: [], start: atTime("2026-12-07", "10:00"), end: atTime("2026-12-07", "11:00"), totalPrice: 200, amountPaid: 200, status: AppointmentStatus.COMPLETED },
    ]);
    const rows = await revenueByBranch({ businessId: String(biz) });
    const forBranch = rows.find((r) => String(r.branchId) === String(branch));
    expect(forBranch!.revenue).toBe(150);
    expect(forBranch!.appointments).toBe(2);
  });
});

describe("waitlist notify-on-cancel", () => {
  it("notifies the first waiting customer when a matching appointment is cancelled", async () => {
    await BusinessModel.create({ _id: biz, name: "Biz", ownerId: new Types.ObjectId() });
    const service = await ServiceModel.create({ businessId: biz, name: "Spa", basePrice: 100, durationMin: 60 });
    const customer = await CustomerModel.create({ businessId: biz, name: "Wait Cust" });
    await WaitlistModel.create({ businessId: biz, branchId: branch, serviceId: service._id, customerId: customer._id, preferredFrom: new Date(), preferredTo: new Date(Date.now() + 86_400_000), status: "WAITING" });
    const appt = await AppointmentModel.create({
      businessId: biz, branchId: branch, customerId: new Types.ObjectId(), employeeId: new Types.ObjectId(),
      services: [{ serviceId: service._id, name: "Spa", price: 100, durationMin: 60 }],
      start: new Date(Date.now() + 2 * 3_600_000), end: new Date(Date.now() + 3 * 3_600_000), totalPrice: 100, status: AppointmentStatus.CONFIRMED,
    });
    await cancel(String(appt._id));
    const entry = await WaitlistModel.findOne({ serviceId: service._id });
    expect(entry!.status).toBe("NOTIFIED");
  });
});
