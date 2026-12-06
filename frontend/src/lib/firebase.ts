"use client";
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported, Messaging } from "firebase/messaging";
import { api } from "./api";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};
const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

function app(): FirebaseApp | null {
  if (!config.apiKey || !config.projectId) return null;
  return getApps()[0] ?? initializeApp(config);
}

async function messaging(): Promise<Messaging | null> {
  if (typeof window === "undefined" || !(await isSupported())) return null;
  const a = app();
  return a ? getMessaging(a) : null;
}

/**
 * Ask for notification permission, obtain the FCM token, and register it with the API.
 * Safe no-op when Firebase/VAPID aren't configured or the browser doesn't support FCM.
 */
export async function enableWebPush(): Promise<string | null> {
  try {
    const m = await messaging();
    if (!m || !VAPID_KEY) return null;
    if (Notification.permission === "denied") return null;
    const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permission !== "granted") return null;

    const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    const token = await getToken(m, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
    if (token) {
      await api.post("/me/device-token", { token }).catch(() => {});
      onMessage(m, (payload) => {
        const { title, body } = payload.notification ?? {};
        if (title) new Notification(title, { body });
      });
    }
    return token;
  } catch {
    return null;
  }
}
