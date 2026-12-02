import { Pool } from "pg";
import { env } from "./config.js";

export const pool = new Pool({ connectionString: env.DATABASE_URL, max: 5, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 30_000, ssl: env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined });
pool.on("error", (error) => console.error("Unexpected database pool error:", error.message));
