import { Router } from "express";
import { z } from "zod";
import { ServiceModel, ServiceCategoryModel } from "@/models";
import { crudRouter } from "@/utils/crudRouter";
import { MANAGER_ROLES } from "@/constants/roles";
import { ResourceType } from "@/constants/enums";

const categorySchema = z.object({ name: z.string().min(1) });
const serviceSchema = z.object({
  name: z.string().min(1),
  categoryId: z.string().optional(),
  basePrice: z.number().nonnegative(),
  durationMin: z.number().positive(),
  prepTimeMin: z.number().min(0).optional(),
  cleanupTimeMin: z.number().min(0).optional(),
  requiredSkills: z.array(z.string()).optional(),
  requiredResourceTypes: z.array(z.nativeEnum(ResourceType)).optional(),
  branchPricing: z.array(z.object({ branchId: z.string(), price: z.number() })).optional(),
  availableBranchIds: z.array(z.string()).optional(),
});

const router = Router();
router.use(
  "/categories",
  crudRouter({ model: ServiceCategoryModel, createSchema: categorySchema, updateSchema: categorySchema.partial(), options: { searchFields: ["name"] }, writeRoles: MANAGER_ROLES }),
);
router.use(
  "/",
  crudRouter({ model: ServiceModel, createSchema: serviceSchema, updateSchema: serviceSchema.partial(), options: { searchFields: ["name"], filterFields: ["categoryId", "isActive"] }, writeRoles: MANAGER_ROLES }),
);
export default router;
