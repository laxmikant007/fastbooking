// Generate public/firebase-messaging-sw.js at build time from env (.env.local or process.env),
// so the public Firebase config is never committed to git. Writes empty config (harmless no-op) if absent.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnv() {
  const env = { ...process.env };
  for (const f of [".env.local", ".env.production", ".env"]) {
    const p = join(root, f);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
  return env;
}

const e = loadEnv();
const cfg = {
  apiKey: e.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: e.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: e.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: e.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: e.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: e.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

const sw = `importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");
firebase.initializeApp(${JSON.stringify(cfg)});
const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  const n = payload.notification || {};
  self.registration.showNotification(n.title || "FastBooking", { body: n.body });
});
`;

writeFileSync(join(root, "public", "firebase-messaging-sw.js"), sw);
console.log("generated public/firebase-messaging-sw.js (project:", cfg.projectId || "<none>", ")");
