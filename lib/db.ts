import "server-only";
import mongoose from "mongoose";

/**
 * App data goes through Mongoose. One cached connection per server process,
 * so hot reload and serverless functions don't open a new pool every time.
 * Better Auth uses its own native client (lib/mongo-client.ts) because it needs
 * a newer MongoDB driver than the one Mongoose bundles.
 */
type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as typeof globalThis & { __mongoose?: Cache };
const cache: Cache = (g.__mongoose ??= { conn: null, promise: null });

export function mongoUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.");
  return uri;
}

export async function connectDb(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  cache.promise ??= mongoose.connect(mongoUri(), { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 });
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  return cache.conn;
}
