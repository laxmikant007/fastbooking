import jwt from "jsonwebtoken";
import { env } from "@/config/env";
import { Role } from "@/constants/roles";

export interface JwtPayload {
  userId: string;
  businessId: string | null;
  role: Role;
  allowedBranchIds: string[];
  // Display claims so the client can render the user after a reload (decoded from the token).
  name?: string;
  email?: string;
  avatarUrl?: string;
}

export function signToken(payload: JwtPayload): string {
  const options: jwt.SignOptions = { expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.jwtSecret) as JwtPayload;
}
