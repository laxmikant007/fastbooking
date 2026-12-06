import { z } from "zod";
import { BusinessModel } from "@/models";
import { crudRouter } from "@/utils/crudRouter";
import { Role } from "@/constants/roles";

const createSchema = z.object({
  name: z.string().min(1),
  ownerId: z.string(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  settings: z
    .object({
      cancellationWindowHours: z.number().min(0).optional(),
      cancellationFeePercent: z.number().min(0).max(100).optional(),
      rescheduleWindowHours: z.number().min(0).optional(),
    })
    .optional(),
});

// Super admin onboards businesses; owners update their own (scoped by _id).
export default crudRouter({
  model: BusinessModel,
  createSchema,
  updateSchema: createSchema.partial(),
  options: { searchFields: ["name"] },
  readRoles: [Role.SUPER_ADMIN, Role.BUSINESS_OWNER],
  writeRoles: [Role.SUPER_ADMIN, Role.BUSINESS_OWNER],
});
