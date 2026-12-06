import { randomUUID } from "crypto";
import { Types } from "mongoose";
import { OAuth2Client } from "google-auth-library";
import { UserModel, CustomerModel } from "@/models";
import { Role } from "@/constants/roles";
import { env } from "@/config/env";
import { hashPassword, verifyPassword } from "@/utils/password";
import { signToken, JwtPayload } from "@/utils/jwt";
import { ApiError } from "@/utils/apiError";
import { RegisterInput, LoginInput } from "./auth.validator";

const googleClient = new OAuth2Client(env.googleClientId);

function tokenFor(user: {
  _id: Types.ObjectId; businessId?: Types.ObjectId | null; role: string; allowedBranchIds?: Types.ObjectId[];
  name?: string; email?: string; avatarUrl?: string | null;
}): string {
  const payload: JwtPayload = {
    userId: String(user._id),
    businessId: user.businessId ? String(user.businessId) : null,
    role: user.role as Role,
    allowedBranchIds: (user.allowedBranchIds ?? []).map(String),
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl ?? undefined,
  };
  return signToken(payload);
}

function publicUser(u: { _id: Types.ObjectId; name: string; email: string; role: string; businessId?: Types.ObjectId | null; avatarUrl?: string | null }) {
  return { id: String(u._id), name: u.name, email: u.email, role: u.role, businessId: u.businessId ? String(u.businessId) : null, avatarUrl: u.avatarUrl ?? null };
}

export async function register(input: RegisterInput) {
  const existing = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (existing) throw ApiError.conflict("Email already registered");

  const role = input.role ?? Role.CUSTOMER;
  const passwordHash = await hashPassword(input.password);
  const user = await UserModel.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
    role,
    businessId: input.businessId ? new Types.ObjectId(input.businessId) : null,
  });

  // A customer with portal login also gets a Customer profile under the business.
  if (role === Role.CUSTOMER && input.businessId) {
    await CustomerModel.create({ businessId: user.businessId, userId: user._id, name: user.name, email: user.email });
  }

  return { token: tokenFor(user), user: publicUser(user) };
}

/**
 * Verify a Google ID token (issued by Google Identity Services on the client) and sign the user in,
 * creating a CUSTOMER account on first use. Only the public Client ID is needed — no client secret.
 */
export async function loginWithGoogle(idToken: string) {
  if (!env.googleClientId) throw ApiError.badRequest("Google sign-in is not configured");
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: env.googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw ApiError.unauthorized("Invalid Google token");
  }
  if (!payload?.email || payload.email_verified === false) throw ApiError.unauthorized("Google account email not verified");

  const email = payload.email.toLowerCase();
  let user = await UserModel.findOne({ email });
  if (!user) {
    user = await UserModel.create({
      name: payload.name || email, email, passwordHash: await hashPassword(randomUUID()),
      role: Role.CUSTOMER, googleId: payload.sub, avatarUrl: payload.picture,
    });
  } else if (payload.sub && (!user.googleId || (payload.picture && user.avatarUrl !== payload.picture))) {
    user.googleId = payload.sub;
    if (payload.picture) user.avatarUrl = payload.picture;
    await user.save();
  }
  if (!user.isActive) throw ApiError.forbidden("Account disabled");
  return { token: tokenFor(user), user: publicUser(user) };
}

export async function login(input: LoginInput) {
  const user = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (!user) throw ApiError.unauthorized("Invalid credentials");
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw ApiError.unauthorized("Invalid credentials");
  if (!user.isActive) throw ApiError.forbidden("Account disabled");
  return { token: tokenFor(user), user: publicUser(user) };
}
