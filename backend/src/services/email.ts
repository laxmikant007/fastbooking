import { Resend } from "resend";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";

let client: Resend | null = null;

/** Send an email via Resend. No-op (logged) when no API key is configured — safe in dev/test. */
export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!env.resendApiKey) {
    logger.info({ to, subject }, "[email simulated] no RESEND_API_KEY");
    return false;
  }
  try {
    client ??= new Resend(env.resendApiKey);
    await client.emails.send({ from: env.resendFrom, to, subject, html });
    return true;
  } catch (err) {
    logger.error({ err }, "Resend send failed");
    return false;
  }
}
