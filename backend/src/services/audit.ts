import { AuditLogModel } from "@/models";

/** Record a sensitive mutation in the audit trail. */
export async function audit(entry: {
  businessId?: unknown;
  actorId?: unknown;
  actorRole?: string;
  action: string;
  resource: string;
  resourceId?: unknown;
  before?: unknown;
  after?: unknown;
}) {
  return AuditLogModel.create(entry);
}
