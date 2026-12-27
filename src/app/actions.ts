"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { createSession, currentUserId, destroySession } from "@/lib/auth";
import { one, run, UPLOAD_DIR } from "@/lib/db";
import { conversationFor, getListing } from "@/lib/repo";
import { DEMO_EMAIL } from "@/lib/seed";
import { CONDITIONS, DELIVERY, FUELS, PART_CATEGORIES, VEHICLE_TYPES } from "@/data/vehicles";

export type FormState = { error?: string; ok?: boolean; message?: string } | undefined;

const s = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};
const opt = (fd: FormData, k: string) => s(fd, k) || null;
const int = (fd: FormData, k: string) => {
  const n = parseInt(s(fd, k), 10);
  return Number.isFinite(n) ? n : null;
};
const money = (fd: FormData, k: string) => {
  const n = Number(s(fd, k).replace(",", "."));
  return s(fd, k) && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};
const oneOf = <T extends string>(v: string | null, list: readonly T[]): T | null => (v && (list as readonly string[]).includes(v) ? (v as T) : null);

function safeNext(next: string | null | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

// ---------------------------------------------------------------- auth

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = s(fd, "email").toLowerCase();
  const user = one<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = ?", email);
  if (!user || !(await bcrypt.compare(s(fd, "password"), user.password_hash))) return { error: "invalid" };
  await createSession(user.id);
  redirect(safeNext(s(fd, "next")));
}

export async function demoLogin(fd: FormData) {
  const user = one<{ id: number }>("SELECT id FROM users WHERE email = ?", DEMO_EMAIL);
  if (user) await createSession(user.id);
  redirect(safeNext(s(fd, "next")) === "/" ? "/account" : safeNext(s(fd, "next")));
}

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const email = s(fd, "email").toLowerCase();
  const name = s(fd, "name");
  const password = s(fd, "password");
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 6) return { error: "weak" };
  if (one("SELECT 1 AS x FROM users WHERE email = ?", email)) return { error: "exists" };
  const business = fd.get("is_business") === "on";
  const r = run(
    "INSERT INTO users (email, password_hash, name, phone, city, is_business, company_name) VALUES (?,?,?,?,?,?,?)",
    email,
    await bcrypt.hash(password, 10),
    name,
    opt(fd, "phone"),
    opt(fd, "city"),
    business ? 1 : 0,
    business ? opt(fd, "company_name") : null,
  );
  await createSession(Number(r.lastInsertRowid));
  redirect(safeNext(s(fd, "next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

async function mustUser(next = "/") {
  const id = await currentUserId();
  if (!id) redirect(`/login?next=${encodeURIComponent(next)}`);
  return id;
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const uid = await mustUser("/account");
  const name = s(fd, "name");
  if (!name) return { error: "weak" };
  const business = fd.get("is_business") === "on";
  run(
    "UPDATE users SET name = ?, phone = ?, city = ?, is_business = ?, company_name = ? WHERE id = ?",
    name,
    opt(fd, "phone"),
    opt(fd, "city"),
    business ? 1 : 0,
    business ? opt(fd, "company_name") : null,
    uid,
  );
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------------------------------------------------------------- listings

const MAX_IMAGES = 6;
const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

async function saveImages(fd: FormData): Promise<string[]> {
  const files = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const out: string[] = [];
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  for (const f of files.slice(0, MAX_IMAGES)) {
    const ext = IMAGE_TYPES[f.type];
    if (!ext || f.size > 12 * 1024 * 1024) continue;
    const name = `${crypto.randomUUID()}.${ext}`;
    await fs.writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), Buffer.from(await f.arrayBuffer()));
    out.push(name);
  }
  return out;
}

function listingFields(fd: FormData) {
  const kind = s(fd, "kind") === "FOR_SALE" ? "FOR_SALE" : "WANTED";
  const price = money(fd, "price");
  let yf = int(fd, "year_from");
  let yt = int(fd, "year_to");
  if (yf && yt && yf > yt) [yf, yt] = [yt, yf];
  const delivery = fd.getAll("delivery").filter((d): d is string => typeof d === "string" && (DELIVERY as readonly string[]).includes(d));
  const title = s(fd, "title").slice(0, 140);
  return {
    kind,
    title,
    description: s(fd, "description").slice(0, 5000),
    lang: /[а-яА-Я]/.test(title) ? "bg" : "en",
    vehicle_type: oneOf(opt(fd, "vt"), VEHICLE_TYPES),
    make: opt(fd, "make"),
    model: opt(fd, "model"),
    year_from: yf,
    year_to: yt,
    engine: opt(fd, "engine"),
    fuel: oneOf(opt(fd, "fuel"), FUELS),
    part_category: oneOf(opt(fd, "cat"), PART_CATEGORIES),
    oem_number: opt(fd, "oem"),
    condition: oneOf(opt(fd, "cond"), CONDITIONS) ?? "ANY",
    price: kind === "FOR_SALE" ? price : null,
    budget_max: kind === "WANTED" ? price : null,
    negotiable: fd.get("negotiable") === "on" ? 1 : 0,
    city: opt(fd, "city"),
    delivery: JSON.stringify(delivery),
  };
}

export async function saveListing(_: FormState, fd: FormData): Promise<FormState> {
  const id = int(fd, "id");
  const uid = await mustUser(id ? `/listings/${id}/edit` : "/post");
  const f = listingFields(fd);
  if (f.title.length < 5 || !f.vehicle_type) return { error: "required" };

  const newImages = await saveImages(fd);
  if (id) {
    const existing = getListing(id);
    if (!existing || existing.user_id !== uid) return { error: "required" };
    const keep = fd.getAll("keep").filter((k): k is string => typeof k === "string");
    const current: string[] = JSON.parse(existing.images);
    const images = [...current.filter((c) => keep.includes(c)), ...newImages].slice(0, MAX_IMAGES);
    run(
      `UPDATE listings SET kind=?, title=?, description=?, lang=?, vehicle_type=?, make=?, model=?, year_from=?, year_to=?, engine=?, fuel=?,
        part_category=?, oem_number=?, condition=?, price=?, budget_max=?, negotiable=?, city=?, delivery=?, images=?,
        updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND user_id=?`,
      f.kind, f.title, f.description, f.lang, f.vehicle_type, f.make, f.model, f.year_from, f.year_to, f.engine, f.fuel,
      f.part_category, f.oem_number, f.condition, f.price, f.budget_max, f.negotiable, f.city, f.delivery, JSON.stringify(images), id, uid,
    );
    revalidatePath("/", "layout");
    redirect(`/listings/${id}`);
  }

  const r = run(
    `INSERT INTO listings (user_id, kind, title, description, lang, vehicle_type, make, model, year_from, year_to, engine, fuel,
      part_category, oem_number, condition, price, budget_max, negotiable, city, delivery, images)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    uid, f.kind, f.title, f.description, f.lang, f.vehicle_type, f.make, f.model, f.year_from, f.year_to, f.engine, f.fuel,
    f.part_category, f.oem_number, f.condition, f.price, f.budget_max, f.negotiable, f.city, f.delivery, JSON.stringify(newImages),
  );
  revalidatePath("/", "layout");
  redirect(`/listings/${Number(r.lastInsertRowid)}?new=1`);
}

export async function setListingStatus(fd: FormData) {
  const id = int(fd, "id");
  const uid = await mustUser(`/listings/${id}`);
  const status = s(fd, "status") === "CLOSED" ? "CLOSED" : "ACTIVE";
  run("UPDATE listings SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND user_id = ?", status, id, uid);
  revalidatePath("/", "layout");
}

export async function toggleFavorite(fd: FormData) {
  const id = int(fd, "id");
  const uid = await mustUser(`/listings/${id}`);
  const exists = one("SELECT 1 AS x FROM favorites WHERE user_id = ? AND listing_id = ?", uid, id);
  if (exists) run("DELETE FROM favorites WHERE user_id = ? AND listing_id = ?", uid, id);
  else run("INSERT INTO favorites (user_id, listing_id) VALUES (?, ?)", uid, id);
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------- offers

export async function makeOffer(_: FormState, fd: FormData): Promise<FormState> {
  const listingId = int(fd, "listing_id");
  const uid = await mustUser(`/listings/${listingId}`);
  const listing = listingId ? getListing(listingId) : undefined;
  const price = money(fd, "price");
  if (!listing || listing.kind !== "WANTED" || listing.user_id === uid || listing.status !== "ACTIVE" || price == null) {
    return { error: "invalid" };
  }
  const message = s(fd, "message").slice(0, 2000);
  const cond = oneOf(opt(fd, "cond"), CONDITIONS);
  const existing = one<{ id: number }>("SELECT id FROM offers WHERE listing_id = ? AND seller_id = ?", listingId, uid);
  if (existing) {
    run("UPDATE offers SET price = ?, condition = ?, message = ?, status = 'PENDING', created_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?", price, cond, message, existing.id);
  } else {
    run("INSERT INTO offers (listing_id, seller_id, price, condition, message) VALUES (?,?,?,?,?)", listingId, uid, price, cond, message);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function respondOffer(fd: FormData) {
  const offerId = int(fd, "offer_id");
  const uid = await mustUser("/account?tab=received");
  const offer = one<{ id: number; listing_id: number; owner: number }>(
    "SELECT o.id, o.listing_id, l.user_id AS owner FROM offers o JOIN listings l ON l.id = o.listing_id WHERE o.id = ?",
    offerId,
  );
  if (!offer || offer.owner !== uid) return;
  const status = s(fd, "status") === "ACCEPTED" ? "ACCEPTED" : "DECLINED";
  run("UPDATE offers SET status = ? WHERE id = ?", status, offer.id);
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------- messages

/** Opens (or reuses) the conversation about a listing between its owner and the current user. */
export async function startConversation(fd: FormData) {
  const listingId = int(fd, "listing_id");
  const uid = await mustUser(`/listings/${listingId}`);
  const listing = listingId ? getListing(listingId) : undefined;
  if (!listing) redirect("/");
  // the owner can message someone who made them an offer
  const otherParam = int(fd, "other_id");
  const ownerId = listing.user_id;
  const otherId = uid === ownerId ? otherParam : uid;
  if (!otherId || otherId === ownerId) redirect(`/listings/${listing.id}`);
  run("INSERT OR IGNORE INTO conversations (listing_id, owner_id, other_id) VALUES (?,?,?)", listing.id, ownerId, otherId);
  const conv = one<{ id: number }>("SELECT id FROM conversations WHERE listing_id = ? AND other_id = ?", listing.id, otherId)!;
  redirect(`/messages/${conv.id}`);
}

export async function sendMessage(_: FormState, fd: FormData): Promise<FormState> {
  const convId = int(fd, "conversation_id");
  const uid = await mustUser(`/messages/${convId}`);
  const body = s(fd, "body").slice(0, 4000);
  if (!convId || !body) return { error: "empty" };
  const conv = conversationFor(convId, uid);
  if (!conv) return { error: "invalid" };
  run("INSERT INTO messages (conversation_id, sender_id, body) VALUES (?,?,?)", convId, uid, body);
  run("UPDATE conversations SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?", convId);
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------------------------------------------------------------- language

export async function setLocale(locale: "bg" | "en") {
  const { cookies } = await import("next/headers");
  (await cookies()).set("lang", locale === "en" ? "en" : "bg", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
