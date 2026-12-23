import { rm } from "node:fs/promises";
import { MongoClient } from "mongodb";
import { E2E_MONGODB_URI, E2E_OUTBOX_DIR } from "../../playwright.config";

/** Start every run from an empty e2e database. Refuses anything that isn't a local *_e2e database. */
export default async function globalSetup() {
  const url = new URL(E2E_MONGODB_URI);
  const dbName = url.pathname.slice(1);
  if (!["localhost", "127.0.0.1"].includes(url.hostname) || !dbName.endsWith("_e2e")) {
    throw new Error(`Refusing to wipe ${url.hostname}/${dbName}: e2e needs a local *_e2e database.`);
  }
  const client = new MongoClient(E2E_MONGODB_URI);
  await client.connect();
  await client.db().dropDatabase();
  await client.close();
  await rm(E2E_OUTBOX_DIR, { recursive: true, force: true });
}
