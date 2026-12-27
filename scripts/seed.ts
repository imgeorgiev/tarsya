// Resets the local database and fills it with demo data: `npm run seed`
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { SCHEMA } from "../src/lib/schema";
import { seed, DEMO_EMAIL, DEMO_PASSWORD } from "../src/lib/seed";

const dir = process.env.TARSYA_DATA_DIR ?? path.join(process.cwd(), "data");
for (const f of ["tarsya.db", "tarsya.db-wal", "tarsya.db-shm", "uploads"]) fs.rmSync(path.join(dir, f), { force: true, recursive: true });
fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
const conn = new DatabaseSync(path.join(dir, "tarsya.db"));
conn.exec(SCHEMA);
seed(conn);
const n = (conn.prepare("SELECT COUNT(*) AS n FROM listings").get() as { n: number }).n;
conn.close();
console.log(`Seeded ${n} listings. Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
