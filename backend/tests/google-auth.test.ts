import request from "supertest";

// Mock Google's verifier so the endpoint is exercisable without a real token.
const payload = { email: "googleuser@gmail.com", email_verified: true, name: "Google User", sub: "google-sub-123" };
jest.mock("google-auth-library", () => ({
  OAuth2Client: jest.fn().mockImplementation(() => ({
    verifyIdToken: jest.fn(async () => ({ getPayload: () => payload })),
  })),
}));

import { buildApp } from "@/app";
import { verifyToken } from "@/utils/jwt";
import { Role } from "@/constants/roles";
import { UserModel } from "@/models";

const app = buildApp();

describe("Google sign-in", () => {
  it("verifies a Google ID token, creates a CUSTOMER on first use, and returns a FastBooking JWT", async () => {
    const res = await request(app).post("/api/auth/google").send({ idToken: "fake-google-id-token" });
    expect(res.status).toBe(200);
    const token = res.body.data.token as string;
    expect(verifyToken(token).role).toBe(Role.CUSTOMER);
    expect(res.body.data.user.email).toBe("googleuser@gmail.com");

    const user = await UserModel.findOne({ email: "googleuser@gmail.com" });
    expect(user).toBeTruthy();
    expect(user!.googleId).toBe("google-sub-123");
  });

  it("reuses the existing account on a second Google sign-in (no duplicate user)", async () => {
    await request(app).post("/api/auth/google").send({ idToken: "fake-google-id-token" });
    await request(app).post("/api/auth/google").send({ idToken: "fake-google-id-token" });
    expect(await UserModel.countDocuments({ email: "googleuser@gmail.com" })).toBe(1);
  });
});
