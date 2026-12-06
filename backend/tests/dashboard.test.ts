import { Request } from "express";
import { Types } from "mongoose";
import { BusinessModel, BranchModel, CustomerModel, AppointmentModel } from "@/models";
import { AppointmentStatus } from "@/constants/enums";
import { getDashboard } from "@/services/dashboard";
import { Role } from "@/constants/roles";

const superReq = { auth: { role: Role.SUPER_ADMIN, businessId: null, allowedBranchIds: [] } } as unknown as Request;

describe("dashboard upcoming appointments", () => {
  it("includes the guest's name (and email) on each upcoming booking", async () => {
    const biz = await BusinessModel.create({ name: "Hotel Sunrise", ownerId: new Types.ObjectId() });
    const branch = await BranchModel.create({ businessId: biz._id, name: "Main" });
    const guest = await CustomerModel.create({ businessId: biz._id, name: "Rohan Mehta", email: "rohan@example.com" });
    await AppointmentModel.create({
      businessId: biz._id, branchId: branch._id, customerId: guest._id, employeeId: new Types.ObjectId(),
      services: [], start: new Date(Date.now() + 86_400_000), end: new Date(Date.now() + 90_000_000),
      totalPrice: 3200, status: AppointmentStatus.CONFIRMED,
    });

    const data = await getDashboard(superReq);
    expect(data.upcomingAppointments).toHaveLength(1);
    expect(data.upcomingAppointments[0].customerName).toBe("Rohan Mehta");
    expect(data.upcomingAppointments[0].customerEmail).toBe("rohan@example.com");
  });
});
