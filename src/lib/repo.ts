import "server-only";
import { all, one } from "./db";
import type { ListingWithSeller, Offer, User } from "./types";

const LISTING_SELECT = `
  SELECT l.*, u.name AS seller_name, u.is_business AS seller_is_business, u.company_name AS seller_company,
    (SELECT COUNT(*) FROM offers o WHERE o.listing_id = l.id) AS offer_count
  FROM listings l JOIN users u ON u.id = l.user_id`;

export function getListing(id: number) {
  return one<ListingWithSeller>(`${LISTING_SELECT} WHERE l.id = ?`, id);
}

export function activeListings() {
  return all<ListingWithSeller>(`${LISTING_SELECT} WHERE l.status = 'ACTIVE' ORDER BY l.created_at DESC`);
}

export function latestListings(kind: "WANTED" | "FOR_SALE", limit: number) {
  return all<ListingWithSeller>(
    `${LISTING_SELECT} WHERE l.status = 'ACTIVE' AND l.kind = ? ORDER BY l.created_at DESC LIMIT ?`,
    kind,
    limit,
  );
}

export function listingsByUser(userId: number, includeClosed = false) {
  return all<ListingWithSeller>(
    `${LISTING_SELECT} WHERE l.user_id = ? ${includeClosed ? "" : "AND l.status = 'ACTIVE'"} ORDER BY l.created_at DESC`,
    userId,
  );
}

export function countsByVehicleType(): Record<string, number> {
  const rows = all<{ vehicle_type: string; n: number }>(
    "SELECT vehicle_type, COUNT(*) AS n FROM listings WHERE status = 'ACTIVE' GROUP BY vehicle_type",
  );
  return Object.fromEntries(rows.map((r) => [r.vehicle_type, r.n]));
}

export function countActive(): number {
  return one<{ n: number }>("SELECT COUNT(*) AS n FROM listings WHERE status = 'ACTIVE'")?.n ?? 0;
}

export type PublicUser = Pick<User, "id" | "name" | "city" | "is_business" | "company_name" | "created_at" | "phone">;

export function getUserPublic(id: number) {
  return one<PublicUser>("SELECT id, name, city, is_business, company_name, created_at, phone FROM users WHERE id = ?", id);
}

export type OfferRow = Offer & {
  seller_name: string;
  seller_company: string | null;
  seller_is_business: number;
  seller_phone: string | null;
  listing_title: string;
  listing_user_id: number;
};

const OFFER_SELECT = `
  SELECT o.*, u.name AS seller_name, u.company_name AS seller_company, u.is_business AS seller_is_business, u.phone AS seller_phone,
    l.title AS listing_title, l.user_id AS listing_user_id
  FROM offers o JOIN users u ON u.id = o.seller_id JOIN listings l ON l.id = o.listing_id`;

export function offersForListing(listingId: number) {
  return all<OfferRow>(`${OFFER_SELECT} WHERE o.listing_id = ? ORDER BY o.price ASC`, listingId);
}

export function offersReceived(userId: number) {
  return all<OfferRow>(`${OFFER_SELECT} WHERE l.user_id = ? ORDER BY o.created_at DESC`, userId);
}

export function offersSent(userId: number) {
  return all<OfferRow>(`${OFFER_SELECT} WHERE o.seller_id = ? ORDER BY o.created_at DESC`, userId);
}

export function myOffer(listingId: number, userId: number) {
  return one<Offer>("SELECT * FROM offers WHERE listing_id = ? AND seller_id = ?", listingId, userId);
}

export function favoriteListings(userId: number) {
  return all<ListingWithSeller>(
    `${LISTING_SELECT} JOIN favorites f ON f.listing_id = l.id WHERE f.user_id = ? ORDER BY f.created_at DESC`,
    userId,
  );
}

export function isFavorite(userId: number, listingId: number) {
  return !!one("SELECT 1 AS x FROM favorites WHERE user_id = ? AND listing_id = ?", userId, listingId);
}

export function favoriteIds(userId: number): Set<number> {
  return new Set(all<{ listing_id: number }>("SELECT listing_id FROM favorites WHERE user_id = ?", userId).map((r) => r.listing_id));
}

export type ConversationRow = {
  id: number;
  listing_id: number;
  owner_id: number;
  other_id: number;
  updated_at: string;
  listing_title: string;
  listing_kind: "WANTED" | "FOR_SALE";
  partner_id: number;
  partner_name: string;
  partner_company: string | null;
  last_body: string | null;
  last_sender: number | null;
  unread: number;
};

const CONV_SELECT = (meParam: string) => `
  SELECT c.*, l.title AS listing_title, l.kind AS listing_kind,
    p.id AS partner_id, p.name AS partner_name, p.company_name AS partner_company,
    (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_body,
    (SELECT sender_id FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_sender,
    (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != ${meParam} AND m.read_at IS NULL) AS unread
  FROM conversations c
  JOIN listings l ON l.id = c.listing_id
  JOIN users p ON p.id = CASE WHEN c.owner_id = ${meParam} THEN c.other_id ELSE c.owner_id END`;

export function conversationsFor(userId: number) {
  return all<ConversationRow>(
    `${CONV_SELECT("$me")} WHERE c.owner_id = $me OR c.other_id = $me ORDER BY c.updated_at DESC`.replaceAll("$me", String(Number(userId))),
  );
}

export function conversationFor(id: number, userId: number) {
  const me = String(Number(userId));
  return one<ConversationRow>(`${CONV_SELECT(me)} WHERE c.id = ? AND (c.owner_id = ${me} OR c.other_id = ${me})`, id);
}

export type MessageRow = { id: number; conversation_id: number; sender_id: number; body: string; created_at: string; read_at: string | null };

export function messagesIn(conversationId: number) {
  return all<MessageRow>("SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC, id ASC", conversationId);
}

export function unreadCount(userId: number): number {
  return (
    one<{ n: number }>(
      `SELECT COUNT(*) AS n FROM messages m JOIN conversations c ON c.id = m.conversation_id
       WHERE (c.owner_id = ? OR c.other_id = ?) AND m.sender_id != ? AND m.read_at IS NULL`,
      userId,
      userId,
      userId,
    )?.n ?? 0
  );
}

export function pendingOffersCount(userId: number): number {
  return (
    one<{ n: number }>(
      "SELECT COUNT(*) AS n FROM offers o JOIN listings l ON l.id = o.listing_id WHERE l.user_id = ? AND o.status = 'PENDING'",
      userId,
    )?.n ?? 0
  );
}
