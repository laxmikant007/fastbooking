import { Types } from "mongoose";
import { UserModel, CustomerModel } from "@/models";
import { Role } from "@/constants/roles";
import { hashPassword, verifyPassword } from "@/utils/password";
import { signToken, JwtPayload } from "@/utils/jwt";
import { ApiError } from "@/utils/apiError";
import { RegisterInput, LoginInput } from "./auth.validator";

function tokenFor(user: {
  _id: Types.ObjectId; businessId?: Types.ObjectId | null; role: string; allowedBranchIds?: Types.ObjectId[];
}): string {
  const payload: JwtPayload = {
    userId: String(user._id),
    businessId: user.businessId ? String(user.businessId) : null,
    role: user.role as Role,
    allowedBranchIds: (user.allowedBranchIds ?? []).map(String),
  };
  return signToken(payload);
}

function publicUser(u: { _id: Types.ObjectId; name: string; email: string; role: string; businessId?: Types.ObjectId | null }) {
  return { id: String(u._id), name: u.name, email: u.email, role: u.role, businessId: u.businessId ? String(u.businessId) : null };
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

export async function login(input: LoginInput) {
  const user = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (!user) throw ApiError.unauthorized("Invalid credentials");
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw ApiError.unauthorized("Invalid credentials");
  if (!user.isActive) throw ApiError.forbidden("Account disabled");
  return { token: tokenFor(user), user: publicUser(user) };
}
