import { Router } from "express";
import { Model } from "mongoose";
import { ZodSchema } from "zod";
import { authGuard, requireRole } from "@/middlewares/auth";
import { validateBody } from "@/middlewares/validate";
import { Role, STAFF_ROLES } from "@/constants/roles";
import { makeList, makeGet, makeCreate, makeUpdate, makeRemove, CrudOptions } from "@/utils/crud";

export interface CrudRouterConfig<T> {
  model: Model<T>;
  createSchema: ZodSchema;
  updateSchema: ZodSchema;
  options?: CrudOptions;
  readRoles?: Role[]; // who can list/get (default: all staff)
  writeRoles: Role[]; // who can create/update/delete
}

/** Standard scoped CRUD router: GET /, GET /:id, POST /, PATCH /:id, DELETE /:id. */
export function crudRouter<T>(cfg: CrudRouterConfig<T>): Router {
  const r = Router();
  const read = requireRole(...(cfg.readRoles ?? STAFF_ROLES));
  const write = requireRole(...cfg.writeRoles);
  r.use(authGuard);
  r.get("/", read, makeList(cfg.model, cfg.options));
  r.get("/:id", read, makeGet(cfg.model));
  r.post("/", write, validateBody(cfg.createSchema), makeCreate(cfg.model, cfg.options));
  r.patch("/:id", write, validateBody(cfg.updateSchema), makeUpdate(cfg.model, cfg.options));
  r.delete("/:id", write, makeRemove(cfg.model));
  return r;
}
