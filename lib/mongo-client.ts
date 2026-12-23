import "server-only";
import { MongoClient, type Db } from "mongodb";

/** Native MongoDB client used only by Better Auth (auth collections). Cached per process. */
const g = globalThis as typeof globalThis & { __authMongo?: MongoClient };

function client(): MongoClient {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.");
  // The driver connects lazily on the first operation.
  g.__authMongo ??= new MongoClient(uri, { maxPoolSize: 5 });
  return g.__authMongo;
}

export function authDb(): Db {
  return client().db();
}
