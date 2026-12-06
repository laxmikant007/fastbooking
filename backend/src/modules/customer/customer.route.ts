import { z } from "zod";
import { CustomerModel } from "@/models";
import { crudRouter } from "@/utils/crudRouter";
import { STAFF_ROLES } from "@/constants/roles";

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  notes: z.string().optional(),
  preferences: z.record(z.unknown()).optional(),
});

// Receptionists and up manage customers.
export default crudRouter({
  model: CustomerModel,
  createSchema,
  updateSchema: createSchema.partial(),
  options: { searchFields: ["name", "email", "phone"] },
  writeRoles: STAFF_ROLES,
});
