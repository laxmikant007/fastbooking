import request from "supertest";
import { buildApp } from "@/app";
import { Role } from "@/constants/roles";
import { authHeader, oid } from "./helpers";

const app = buildApp();

describe("branch CRUD (representative module)", () => {
  const bizX = oid();
  const bizY = oid();
  const ownerX = authHeader({ role: Role.BUSINESS_OWNER, businessId: bizX });
  const ownerY = authHeader({ role: Role.BUSINESS_OWNER, businessId: bizY });

  it("owner creates a branch, scoped to their business, and lists only their own", async () => {
    const created = await request(app).post("/api/branches").set("Authorization", ownerX).send({ name: "Downtown" });
    expect(created.status).toBe(201);
    expect(String(created.body.data.businessId)).toBe(bizX);

    await request(app).post("/api/branches").set("Authorization", ownerY).send({ name: "Other Biz Branch" });

    const listX = await request(app).get("/api/branches").set("Authorization", ownerX);
    expect(listX.status).toBe(200);
    expect(listX.body.data).toMatchObject({ page: 1 });
    const names = listX.body.data.data.map((b: { name: string }) => b.name);
    expect(names).toEqual(["Downtown"]);
    expect(listX.body.data.total).toBe(1);
  });

  it("a receptionist cannot create a branch (not a manager role)", async () => {
    const recep = authHeader({ role: Role.RECEPTIONIST, businessId: bizX, allowedBranchIds: [oid()] });
    const res = await request(app).post("/api/branches").set("Authorization", recep).send({ name: "Nope" });
    expect(res.status).toBe(403);
  });

  it("rejects unauthenticated requests", async () => {
    const res = await request(app).get("/api/branches");
    expect(res.status).toBe(401);
  });
});
