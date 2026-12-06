import { JwtPayload } from "@/utils/jwt";

declare global {
  namespace Express {
    interface Request {
      /** Decoded JWT, set by authGuard. */
      auth?: JwtPayload;
    }
  }
}

export {};
