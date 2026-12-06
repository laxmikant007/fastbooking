import { z } from "zod";
import { BranchModel } from "@/models";
import { crudRouter } from "@/utils/crudRouter";
import { MANAGER_ROLES } from "@/constants/roles";

const hours = z.object({ weekday: z.number().min(0).max(6), open: z.string(), close: z.string(), isClosed: z.boolean().optional() });

const createSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
  contactPhone: z.string().optional(),
  timezone: z.string().optional(),
  operatingHours: z.array(hours).optional(),
  holidays: z.array(z.string()).optional(),
  facilities: z.array(z.string()).optional(),
});

export default crudRouter({
  model: BranchModel,
  createSchema,
  updateSchema: createSchema.partial(),
  options: { searchFields: ["name", "address"], filterFields: ["isActive"] },
  writeRoles: MANAGER_ROLES,
});
