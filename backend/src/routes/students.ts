import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { AppError } from "../errors.js";
import { asyncHandler } from "../middleware/async.js";
import { allowRoles, requireAuth } from "../middleware/auth.js";
const router = Router();
router.use(requireAuth, allowRoles("student"));
router.get("/me", asyncHandler(async (req, res) => {
  const result = await pool.query("SELECT id,full_name,email,phone,created_at FROM public.students WHERE user_id=$1", [req.user!.id]);
  if (!result.rowCount) throw new AppError(404, "Student profile not found.");
  res.json({ student: result.rows[0] });
}));
const updateSchema = z.object({ full_name: z.string().trim().min(2).max(100).optional(), phone: z.string().trim().max(20).nullable().optional() }).strict().refine(v => Object.keys(v).length > 0, "Provide at least one field to update.");
router.patch("/me", asyncHandler(async (req, res) => {
  const data = updateSchema.parse(req.body);
  const result = await pool.query("UPDATE public.students SET full_name=COALESCE($2,full_name), phone=CASE WHEN $3 THEN $4 ELSE phone END WHERE user_id=$1 RETURNING id,full_name,email,phone,created_at", [req.user!.id,data.full_name ?? null,data.phone !== undefined,data.phone ?? null]);
  if (!result.rowCount) throw new AppError(404, "Student profile not found.");
  res.json({ student: result.rows[0] });
}));
export default router;
