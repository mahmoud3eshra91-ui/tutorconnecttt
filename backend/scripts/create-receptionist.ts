import "dotenv/config";
import argon2 from "argon2";
import { z } from "zod";
import { Pool } from "pg";
const input = z.object({ DATABASE_URL: z.string().min(1), RECEPTIONIST_EMAIL: z.string().email().transform(v => v.toLowerCase()), RECEPTIONIST_PASSWORD: z.string().min(12).max(128) }).parse(process.env);
const pool = new Pool({ connectionString: input.DATABASE_URL });
try {
  const hash = await argon2.hash(input.RECEPTIONIST_PASSWORD, { type: argon2.argon2id });
  const result = await pool.query("INSERT INTO public.users(email,password_hash,role) VALUES($1,$2,'receptionist') ON CONFLICT(email) DO NOTHING RETURNING id,email,role", [input.RECEPTIONIST_EMAIL,hash]);
  if (!result.rowCount) throw new Error("That email is already registered; no account was changed.");
  console.log(`Created receptionist account: ${result.rows[0].email}.`);
} finally { await pool.end(); }
