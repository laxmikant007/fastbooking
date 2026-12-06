import request from "supertest";
import { buildApp } from "@/app";

describe("GET /api/health", () => {
  it("returns ok with 200", async () => {
    const res = await request(buildApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: "ok" } });
  });
});
