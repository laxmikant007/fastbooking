import { Types } from "mongoose";
import { signToken } from "@/utils/jwt";
import { Role } from "@/constants/roles";

/** Mint a bearer header for a synthetic user of the given role/scope. */
export function authHeader(opts: { role: Role; businessId?: string; allowedBranchIds?: string[]; userId?: string }) {
  const token = signToken({
    userId: opts.userId ?? String(new Types.ObjectId()),
    businessId: opts.businessId ?? null,
    role: opts.role,
    allowedBranchIds: opts.allowedBranchIds ?? [],
  });
  return `Bearer ${token}`;
}

export const oid = () => String(new Types.ObjectId());
