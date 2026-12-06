import request from "supertest";
import { Types } from "mongoose";
import { buildApp } from "@/app";
import { ReservationModel, ServiceModel, EmployeeModel, ResourceModel } from "@/models";
import { ResourceType } from "@/constants/enums";
import { hold } from "@/services/booking";
import { atTime } from "@/utils/interval";
import { Role } from "@/constants/roles";
import { authHeader } from "./helpers";

const app = buildApp();
const biz = new Types.ObjectId();
const branch = new Types.ObjectId();
const customer = new Types.ObjectId();

const mkInput = (employeeId: Types.ObjectId, serviceId: Types.ObjectId, from: string, to: string, resourceIds: Types.ObjectId[] = []) => ({
  businessId: String(biz), branchId: String(branch), customerId: String(customer),
  items: [{ serviceId: String(serviceId), employeeId: String(employeeId), resourceIds: resourceIds.map(String), slotStart: atTime("2026-12-07", from), slotEnd: atTime("2026-12-07", to) }],
});

describe("review fix: overlapping-slot double-booking (finding 1)", () => {
  it("rejects a second overlapping hold on the same employee even when slotStart differs", async () => {
    const s = await ServiceModel.create({ businessId: biz, name: "S", basePrice: 100, durationMin: 60 });
    const e = await EmployeeModel.create({ businessId: biz, name: "E", branchIds: [branch] });
    // 10:00-11:00 and 10:30-11:30 overlap but have different slotStart
    const results = await Promise.allSettled([
      hold(mkInput(e._id, s._id, "10:00", "11:00")),
      hold(mkInput(e._id, s._id, "10:30", "11:30")),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await ReservationModel.countDocuments({ employeeId: e._id })).toBe(1);
  });
});

describe("review fix: resource stale-hold sweep (finding 2)", () => {
  it("lets a different employee hold a resource whose stale hold has expired", async () => {
    const s = await ServiceModel.create({ businessId: biz, name: "S", basePrice: 100, durationMin: 60, requiredResourceTypes: [ResourceType.CONSULTATION_ROOM] });
    const e1 = await EmployeeModel.create({ businessId: biz, name: "E1", branchIds: [branch] });
    const e2 = await EmployeeModel.create({ businessId: biz, name: "E2", branchIds: [branch] });
    const room = await ResourceModel.create({ businessId: biz, branchId: branch, type: ResourceType.CONSULTATION_ROOM, name: "Room" });
    // stale expired reservation by e1 holding the room at the exact slot
    await ReservationModel.create({
      businessId: biz, branchId: branch, employeeId: e1._id, resourceIds: [room._id], serviceIds: [s._id],
      slotStart: atTime("2026-12-07", "10:00"), slotEnd: atTime("2026-12-07", "11:00"), expiresAt: new Date(Date.now() - 1000),
    });
    const res = await hold(mkInput(e2._id, s._id, "10:00", "11:00", [room._id]));
    expect(res.reservations).toHaveLength(1);
  });
});

describe("review fix: makeUpdate branch escape (finding 3)", () => {
  it("forbids a branch-scoped manager from moving a record to an unauthorized branch", async () => {
    const branchX = branch;
    const branchY = new Types.ObjectId();
    const resource = await ResourceModel.create({ businessId: biz, branchId: branchX, type: ResourceType.EQUIPMENT, name: "Drill" });
    const mgr = authHeader({ role: Role.BRANCH_MANAGER, businessId: String(biz), allowedBranchIds: [String(branchX)] });
    // attempt to move it to branch Y (not allowed)
    const bad = await request(app).patch(`/api/resources/${resource._id}`).set("Authorization", mgr).send({ branchId: String(branchY) });
    expect(bad.status).toBe(403);
    // a legitimate update (name) still works
    const ok = await request(app).patch(`/api/resources/${resource._id}`).set("Authorization", mgr).send({ name: "Drill 2" });
    expect(ok.status).toBe(200);
  });
});
