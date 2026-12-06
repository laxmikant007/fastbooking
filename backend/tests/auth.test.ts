import request from "supertest";
import { buildApp } from "@/app";
import { verifyToken } from "@/utils/jwt";
import { Role } from "@/constants/roles";

const app = buildApp();

describe("auth", () => {
  it("registers then returns a JWT carrying role and businessId on login", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      name: "Asha", email: "asha@example.com", password: "secret123",
    });
    expect(reg.status).toBe(201);

    const login = await request(app).post("/api/auth/login").send({ email: "asha@example.com", password: "secret123" });
    expect(login.status).toBe(200);
    const token = login.body.data.token as string;
    const payload = verifyToken(token);
    expect(payload.role).toBe(Role.CUSTOMER);
    expect(payload).toHaveProperty("businessId");
    expect(payload).toHaveProperty("userId");
  });

  it("rejects a wrong password with 401", async () => {
    await request(app).post("/api/auth/register").send({ name: "Bo", email: "bo@example.com", password: "right-pass" });
    const res = await request(app).post("/api/auth/login").send({ email: "bo@example.com", password: "wrong-pass" });
    expect(res.status).toBe(401);
  });
});
