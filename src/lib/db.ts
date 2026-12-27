import "server-only";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { seed } from "./seed";
import { SCHEMA } from "./schema";

export const DATA_DIR = process.env.TARSYA_DATA_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
export const UPLOAD_DIR = path.join(/*turbopackIgnore: true*/ DATA_DIR, "uploads");


const g = globalThis as unknown as { __tarsyaDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (g.__tarsyaDb) return g.__tarsyaDb;
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const conn = new DatabaseSync(path.join(/*turbopackIgnore: true*/ DATA_DIR, "tarsya.db"));
  conn.exec(SCHEMA);
  const { n } = conn.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (n === 0) seed(conn);
  g.__tarsyaDb = conn;
  return conn;
}

type Params = SQLInputValue[];

/** Rows from node:sqlite have a null prototype; copy them into plain objects. */
export function all<T>(sql: string, ...params: Params): T[] {
  return db().prepare(sql).all(...params).map((r) => ({ ...r }) as T);
}

export function one<T>(sql: string, ...params: Params): T | undefined {
  const r = db().prepare(sql).get(...params);
  return r ? ({ ...r } as T) : undefined;
}

export function run(sql: string, ...params: Params) {
  return db().prepare(sql).run(...params);
}
