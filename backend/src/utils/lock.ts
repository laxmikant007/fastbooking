import { randomUUID } from "crypto";
import { getRedis } from "@/connections/redis";

const RELEASE = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`;

/** Acquire a single lock (SET NX PX). Returns a token on success, null if already held. */
async function acquire(key: string, ttlMs: number): Promise<string | null> {
  const token = randomUUID();
  const ok = await getRedis().set(key, token, "PX", ttlMs, "NX");
  return ok === "OK" ? token : null;
}

async function release(key: string, token: string): Promise<void> {
  try {
    await getRedis().eval(RELEASE, 1, key, token);
  } catch {
    /* best-effort: lock also expires via PX */
  }
}

/**
 * Acquire ALL keys (sorted, to avoid deadlock) then run fn; always release.
 * Throws if any key is already locked — the caller maps that to 409.
 */
export async function withLocks<T>(keys: string[], ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const ordered = [...new Set(keys)].sort();
  const held: Array<{ key: string; token: string }> = [];
  try {
    for (const key of ordered) {
      const token = await acquire(key, ttlMs);
      if (!token) throw Object.assign(new Error("Resource is locked"), { locked: true });
      held.push({ key, token });
    }
    return await fn();
  } finally {
    await Promise.all(held.map((h) => release(h.key, h.token)));
  }
}

/** Coarse lock per entity (employee/resource): all overlapping holds for it serialize. */
export const entityKey = (kind: "emp" | "res", id: string) => `lock:${kind}:${id}`;
