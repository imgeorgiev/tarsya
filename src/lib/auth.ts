import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, one } from "./db";
import type { User } from "./types";

const COOKIE = "session";
let secret: Uint8Array | null = null;

function getSecret(): Uint8Array {
  if (secret) return secret;
  if (process.env.SESSION_SECRET) {
    secret = new TextEncoder().encode(process.env.SESSION_SECRET);
    return secret;
  }
  const file = path.join(/*turbopackIgnore: true*/ DATA_DIR, "session.key");
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString("hex"), { mode: 0o600 });
  secret = new TextEncoder().encode(fs.readFileSync(file, "utf8").trim());
  return secret;
}

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUserId(): Promise<number | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return typeof payload.uid === "number" ? payload.uid : null;
  } catch {
    return null;
  }
}

export async function currentUser(): Promise<User | null> {
  const id = await currentUserId();
  if (!id) return null;
  return one<User>("SELECT id, email, name, phone, city, is_business, company_name, created_at FROM users WHERE id = ?", id) ?? null;
}

export async function requireUser(next: string): Promise<User> {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}
