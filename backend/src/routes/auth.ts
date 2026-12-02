import { Router } from "express";
import argon2 from "argon2";
import { z } from "zod";
import { pool } from "../db.js";
import { AppError } from "../errors.js";
import { asyncHandler } from "../middleware/async.js";
import { requireAuth } from "../middleware/auth.js";
import { createToken } from "../auth-token.js";

const router = Router();
const email = z.string().trim().email().max(255).transform(v => v.toLowerCase());
const registerSchema = z.object({ full_name: z.string().trim().min(2).max(100), email, password: z.string().min(12).max(128), role: z.enum(["student", "tutor"]), phone: z.string().trim().max(20).optional(), hourly_rate: z.coerce.number().min(0).max(100000).optional() }).strict().superRefine((v, ctx) => { if (v.role === "tutor" && v.hourly_rate === undefined) ctx.addIssue({ code: "custom", path: ["hourly_rate"], message: "Required for tutor accounts" }); });
const loginSchema = z.object({ email, password: z.string().min(1).max(128) }).strict();

router.post("/register", asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const passwordHash = await argon2.hash(data.password, { type: argon2.argon2id });
  const client = await pool.connect();
  let user: { id: string; email: string; role: string; created_at: Date };
  try {
    await client.query("BEGIN");
    const created = await client.query("INSERT INTO public.users(email,password_hash,role) VALUES($1,$2,$3) RETURNING id,email,role,created_at", [data.email,passwordHash,data.role]);
    user = created.rows[0];
    if (data.role === "student") await client.query("INSERT INTO public.students(user_id,full_name,email,phone) VALUES($1,$2,$3,$4)", [user.id,data.full_name,data.email,data.phone ?? null]);
    else await client.query("INSERT INTO public.tutors(user_id,full_name,email,hourly_rate) VALUES($1,$2,$3,$4)", [user.id,data.full_name,data.email,data.hourly_rate]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK").catch(() => undefined); throw error; }
  finally { client.release(); }
  res.status(201).json({ message: "Account created successfully.", token: await createToken(user), user: { id: user.id, email: user.email, role: user.role, full_name: data.full_name } });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);
  const result = await pool.query("SELECT id,email,password_hash,role FROM public.users WHERE email=$1", [data.email]);
  const user = result.rows[0];
  if (!user || !(await argon2.verify(user.password_hash, data.password))) throw new AppError(401, "Email or password is incorrect.");
  res.json({ message: "Login successful.", token: await createToken(user), user: { id: user.id, email: user.email, role: user.role } });
}));

router.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const result = await pool.query("SELECT id,email,role,created_at FROM public.users WHERE id=$1", [req.user!.id]);
  if (!result.rowCount) throw new AppError(401, "Account no longer exists.");
  res.json({ user: result.rows[0] });
}));
export default router;
