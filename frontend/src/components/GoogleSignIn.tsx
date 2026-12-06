"use client";
import { useCallback, useEffect, useRef } from "react";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { google?: any }
}

/** Renders Google's official Identity Services button and returns the ID token on sign-in. */
export function GoogleSignIn({ onToken }: { onToken: (idToken: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  const render = useCallback(() => {
    const g = window.google;
    if (!g?.accounts?.id || !ref.current || !CLIENT_ID) return;
    g.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: (resp: { credential?: string }) => { if (resp.credential) onToken(resp.credential); },
    });
    ref.current.innerHTML = "";
    g.accounts.id.renderButton(ref.current, { theme: "outline", size: "large", width: 352, text: "continue_with", shape: "rectangular", logo_alignment: "center" });
  }, [onToken]);

  useEffect(() => {
    if (!CLIENT_ID) return;
    if (window.google?.accounts?.id) { render(); return; }
    const existing = document.getElementById("gsi-client");
    if (existing) { existing.addEventListener("load", render); return; }
    const s = document.createElement("script");
    s.id = "gsi-client";
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true; s.defer = true;
    s.onload = render;
    document.head.appendChild(s);
  }, [render]);

  if (!CLIENT_ID) return null;
  return <div ref={ref} className="flex min-h-[44px] justify-center" />;
}
