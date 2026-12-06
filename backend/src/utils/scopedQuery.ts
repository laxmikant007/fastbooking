import { Model, FilterQuery, Types } from "mongoose";
import { Request } from "express";
import { Role, BRANCH_SCOPED_ROLES } from "@/constants/roles";
import { ApiError } from "@/utils/apiError";

const isBranchScoped = (role: Role) => (BRANCH_SCOPED_ROLES as readonly Role[]).includes(role);

/** Pick the field that identifies a model's branch, if any. The Branch model is its own id. */
function branchField<T>(model: Model<T>): "_id" | "branchId" | "branchIds" | null {
  if (model.modelName === "Branch") return "_id";
  if (model.schema.path("branchId")) return "branchId";
  if (model.schema.path("branchIds")) return "branchIds";
  return null;
}

/**
 * Build the tenant+branch filter for the authenticated requester.
 * - SUPER_ADMIN: no constraint (all businesses)
 * - BUSINESS_OWNER: their business, all branches
 * - BRANCH_SCOPED roles: their business AND only allowedBranchIds
 */
export function scopeFilter<T>(model: Model<T>, req: Request, extra: FilterQuery<T> = {}): FilterQuery<T> {
  const auth = req.auth;
  if (!auth) throw ApiError.unauthorized();
  if (auth.role === Role.SUPER_ADMIN) return { ...extra };

  const filter: Record<string, unknown> = { ...extra };
  // The Business collection is identified by its own _id (it has no businessId field).
  if (model.modelName === "Business") {
    if (auth.businessId) filter._id = new Types.ObjectId(auth.businessId);
    return filter as FilterQuery<T>;
  }
  if (model.schema.path("businessId") && auth.businessId) {
    filter.businessId = new Types.ObjectId(auth.businessId);
  }

  if (isBranchScoped(auth.role)) {
    const bf = branchField(model);
    const ids = (auth.allowedBranchIds ?? []).map((id) => new Types.ObjectId(id));
    if (bf === "_id") filter._id = { $in: ids };
    else if (bf === "branchId") filter.branchId = { $in: ids };
    else if (bf === "branchIds") filter.branchIds = { $in: ids };
  }
  return filter as FilterQuery<T>;
}

/** A find() already narrowed to what the requester may see. */
export function scopedQuery<T>(model: Model<T>, req: Request, filter: FilterQuery<T> = {}) {
  return model.find(scopeFilter(model, req, filter));
}

/** Throw 403 unless the requester may act on the given branch. */
export function assertBranchAllowed(req: Request, branchId: string | Types.ObjectId): void {
  const auth = req.auth;
  if (!auth) throw ApiError.unauthorized();
  if (auth.role === Role.SUPER_ADMIN || auth.role === Role.BUSINESS_OWNER) return;
  if (!isBranchScoped(auth.role)) return;
  if (!(auth.allowedBranchIds ?? []).map(String).includes(String(branchId))) {
    throw ApiError.forbidden("Branch not permitted");
  }
}
