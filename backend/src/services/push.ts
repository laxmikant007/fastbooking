import admin from "firebase-admin";
import { logger } from "@/utils/logger";

let app: admin.app.App | null | undefined;

/** Lazy-init firebase-admin from a service-account JSON in env. Returns null (no-op) when unconfigured. */
function getApp(): admin.app.App | null {
  if (app !== undefined) return app;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    app = null;
    return app;
  }
  try {
    const credential = admin.credential.cert(JSON.parse(raw) as admin.ServiceAccount);
    app = admin.apps.length ? admin.apps[0]! : admin.initializeApp({ credential });
  } catch (err) {
    logger.error({ err }, "firebase-admin init failed");
    app = null;
  }
  return app;
}

/** Send a web push to the given FCM tokens. Safe no-op when Firebase isn't configured. */
export async function sendPush(tokens: string[], title: string, body: string, data: Record<string, string> = {}): Promise<number> {
  const a = getApp();
  if (!a || !tokens.length) {
    if (tokens.length) logger.info({ title, count: tokens.length }, "[push simulated] no FIREBASE_SERVICE_ACCOUNT");
    return 0;
  }
  try {
    const res = await a.messaging().sendEachForMulticast({ tokens, notification: { title, body }, data });
    return res.successCount;
  } catch (err) {
    logger.error({ err }, "push send failed");
    return 0;
  }
}
