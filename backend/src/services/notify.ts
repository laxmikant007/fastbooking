import { NotificationModel } from "@/models";
import { emitToUser } from "@/sockets";
import { sendEmail } from "@/services/email";

export interface NotifyInput {
  userId: unknown;
  businessId?: unknown;
  type: string;
  title: string;
  body?: string;
  payload?: Record<string, unknown>;
  email?: { to: string; subject: string; html: string };
}

/** Persist an in-app notification, push it over the socket, and optionally send an email. */
export async function notify(input: NotifyInput) {
  const n = await NotificationModel.create({
    userId: input.userId, businessId: input.businessId, type: input.type,
    title: input.title, body: input.body, payload: input.payload ?? {},
  });
  emitToUser(input.userId, "notification", n);
  if (input.email) await sendEmail(input.email.to, input.email.subject, input.email.html);
  return n;
}
