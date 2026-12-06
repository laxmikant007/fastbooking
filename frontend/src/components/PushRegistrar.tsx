"use client";
import { useEffect } from "react";
import { enableWebPush } from "@/lib/firebase";
import { useAuth } from "@/lib/auth";

/** Requests notification permission and registers the FCM token once the user is authenticated. */
export function PushRegistrar() {
  const { user } = useAuth();
  useEffect(() => {
    if (user) void enableWebPush();
  }, [user]);
  return null;
}
