import request from "supertest";
import { Types } from "mongoose";
import { buildApp } from "@/app";
import { BusinessModel, BranchModel, ServiceModel, EmployeeModel, CustomerModel, ReservationModel } from "@/models";
import { atTime } from "@/utils/interval";

const app = buildApp();

async function hotelSetup() {
  const biz = await BusinessModel.create({ name: "Hotel Sunrise", ownerId: new Types.ObjectId() });
  const branch = await BranchModel.create({ businessId: biz._id, name: "Main" });
  const svc = await ServiceModel.create({ businessId: biz._id, name: "Deluxe Room", basePrice: 3200, durationMin: 60 });
  const emp = await EmployeeModel.create({ businessId: biz._id, name: "Front Desk", branchIds: [branch._id] });
  return { biz, branch, svc, emp };
}

async function registerGuest(email: string) {
  const reg = await request(app).post("/api/auth/register").send({ name: "Guest Gupta", email, password: "secret123" });
  return reg.body.data.token as string;
}

function holdBody(branchId: string, serviceId: string, employeeId: string) {
  return {
    branchId,
    items: [{ serviceId, employeeId, slotStart: atTime("2026-12-20", "10:00"), slotEnd: atTime("2026-12-20", "11:00") }],
  };
}

describe("public guest booking (register-first)", () => {
  it("lets a self-registered guest with no businessId hold a room, creating their customer profile under the hotel", async () => {
    const { branch, svc, emp } = await hotelSetup();
    const token = await registerGuest("guest1@example.com");

    const res = await request(app)
      .post("/api/bookings/hold")
      .set("Authorization", `Bearer ${token}`)
      .send(holdBody(String(branch._id), String(svc._id), String(emp._id)));

    expect(res.status).toBe(201);
    const customers = await CustomerModel.find({});
    expect(customers).toHaveLength(1);
    expect(String(customers[0].businessId)).toBe(String(branch.businessId));
    expect(customers[0].email).toBe("guest1@example.com");
    const resv = await ReservationModel.findOne({ groupId: res.body.data.groupId });
    expect(String(resv!.customerId)).toBe(String(customers[0]._id));
    expect(String(resv!.businessId)).toBe(String(branch.businessId));
  });

  it("reuses the same customer profile when the guest books at the hotel again", async () => {
    const { branch, svc, emp } = await hotelSetup();
    const token = await registerGuest("guest2@example.com");
    await request(app).post("/api/bookings/hold").set("Authorization", `Bearer ${token}`).send(holdBody(String(branch._id), String(svc._id), String(emp._id)));
    // a second hold on a later slot by the same guest
    await request(app).post("/api/bookings/hold").set("Authorization", `Bearer ${token}`).send({
      branchId: String(branch._id),
      items: [{ serviceId: String(svc._id), employeeId: String(emp._id), slotStart: atTime("2026-12-21", "10:00"), slotEnd: atTime("2026-12-21", "11:00") }],
    });
    expect(await CustomerModel.countDocuments({})).toBe(1);
  });
});
