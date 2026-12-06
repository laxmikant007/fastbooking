import { z } from "zod";
import { ResourceModel } from "@/models";
import { crudRouter } from "@/utils/crudRouter";
import { MANAGER_ROLES } from "@/constants/roles";
import { ResourceType } from "@/constants/enums";

const createSchema = z.object({
  branchId: z.string(),
  type: z.nativeEnum(ResourceType),
  name: z.string().min(1),
});

export default crudRouter({
  model: ResourceModel,
  createSchema,
  updateSchema: createSchema.partial(),
  options: { searchFields: ["name"], filterFields: ["branchId", "type", "isActive"], branchField: "branchId" },
  writeRoles: MANAGER_ROLES,
});
