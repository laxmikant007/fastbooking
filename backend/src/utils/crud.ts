import { Model } from "mongoose";
import { RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import { asyncHandler } from "@/utils/asyncHandler";
import { sendResponse } from "@/utils/apiResponse";
import { scopeFilter, assertBranchAllowed } from "@/utils/scopedQuery";
import { ApiError } from "@/utils/apiError";
import { Role } from "@/constants/roles";

export interface CrudOptions {
  searchFields?: string[]; // regex-matched on ?search=
  filterFields?: string[]; // query params copied verbatim into the filter
  branchField?: "branchId" | "branchIds"; // enforced on create
}

function listFilter(req: Parameters<RequestHandler>[0], opts: CrudOptions, base: Record<string, unknown>) {
  const q = req.query;
  if (typeof q.search === "string" && q.search && opts.searchFields?.length) {
    base.$or = opts.searchFields.map((f) => ({ [f]: { $regex: q.search as string, $options: "i" } }));
  }
  for (const f of opts.filterFields ?? []) {
    if (q[f] !== undefined) base[f] = q[f];
  }
  return base;
}

/** Scoped, paginated list: ?page&pageSize&search&sortBy&sortDir plus whitelisted filter fields. */
export const makeList = <T>(model: Model<T>, opts: CrudOptions = {}): RequestHandler =>
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize ?? 20)));
    const filter = listFilter(req, opts, scopeFilter(model, req) as Record<string, unknown>);
    const sortBy = (req.query.sortBy as string) || "createdAt";
    const sortDir = req.query.sortDir === "asc" ? 1 : -1;
    const [data, total] = await Promise.all([
      model.find(filter).sort({ [sortBy]: sortDir }).skip((page - 1) * pageSize).limit(pageSize).lean(),
      model.countDocuments(filter),
    ]);
    sendResponse(res, { data, total, page, pageSize });
  });

export const makeGet = <T>(model: Model<T>): RequestHandler =>
  asyncHandler(async (req, res) => {
    const doc = await model.findOne({ _id: req.params.id, ...scopeFilter(model, req) }).lean();
    if (!doc) throw ApiError.notFound();
    sendResponse(res, doc);
  });

export const makeCreate = <T>(model: Model<T>, opts: CrudOptions = {}): RequestHandler =>
  asyncHandler(async (req, res) => {
    const body = { ...req.body } as Record<string, unknown>;
    if (req.auth!.role !== Role.SUPER_ADMIN && model.schema.path("businessId")) {
      body.businessId = req.auth!.businessId;
    }
    if (opts.branchField === "branchId" && body.branchId) assertBranchAllowed(req, body.branchId as string);
    if (opts.branchField === "branchIds" && Array.isArray(body.branchIds)) {
      for (const b of body.branchIds as string[]) assertBranchAllowed(req, b);
    }
    const doc = await model.create(body);
    sendResponse(res, doc, StatusCodes.CREATED);
  });

export const makeUpdate = <T>(model: Model<T>, opts: CrudOptions = {}): RequestHandler =>
  asyncHandler(async (req, res) => {
    const body = { ...req.body } as Record<string, unknown>;
    // Never allow reassigning the tenant; guard any attempt to move the record to another branch.
    delete body.businessId;
    if (opts.branchField === "branchId" && body.branchId) assertBranchAllowed(req, body.branchId as string);
    if (opts.branchField === "branchIds" && Array.isArray(body.branchIds)) {
      for (const b of body.branchIds as string[]) assertBranchAllowed(req, b);
    }
    const doc = await model.findOneAndUpdate({ _id: req.params.id, ...scopeFilter(model, req) }, body, { new: true });
    if (!doc) throw ApiError.notFound();
    sendResponse(res, doc);
  });

export const makeRemove = <T>(model: Model<T>): RequestHandler =>
  asyncHandler(async (req, res) => {
    const doc = await model.findOneAndDelete({ _id: req.params.id, ...scopeFilter(model, req) });
    if (!doc) throw ApiError.notFound();
    sendResponse(res, { deleted: true });
  });
