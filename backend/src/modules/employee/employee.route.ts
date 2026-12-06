import { z } from "zod";
import { EmployeeModel } from "@/models";
import { crudRouter } from "@/utils/crudRouter";
import { MANAGER_ROLES } from "@/constants/roles";

const schedule = z.object({ branchId: z.string(), weekday: z.number().min(0).max(6), start: z.string(), end: z.string() });
const brk = z.object({ branchId: z.string().optional(), weekday: z.number().min(0).max(6).optional(), start: z.string(), end: z.string() });
const leave = z.object({ start: z.coerce.date(), end: z.coerce.date(), approved: z.boolean().optional() });

const createSchema = z.object({
  name: z.string().min(1),
  userId: z.string().optional(),
  branchIds: z.array(z.string()).min(1),
  skills: z.array(z.string()).optional(),
  serviceIds: z.array(z.string()).optional(),
  schedules: z.array(schedule).optional(),
  breaks: z.array(brk).optional(),
  leaves: z.array(leave).optional(),
});

export default crudRouter({
  model: EmployeeModel,
  createSchema,
  updateSchema: createSchema.partial(),
  options: { searchFields: ["name"], filterFields: ["isActive"], branchField: "branchIds" },
  writeRoles: MANAGER_ROLES,
});
