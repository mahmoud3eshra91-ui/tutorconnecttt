import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { AppError } from "../errors.js";
import { asyncHandler } from "../middleware/async.js";
const router = Router();
const filters = z.object({ subject: z.string().trim().min(1).max(100).optional(), min_rate: z.coerce.number().min(0).optional(), max_rate: z.coerce.number().min(0).optional() }).strict();
const uuid = z.string().uuid();
router.get("/", asyncHandler(async (req, res) => {
  const q = filters.parse(req.query);
  if (q.min_rate !== undefined && q.max_rate !== undefined && q.min_rate > q.max_rate) throw new AppError(400, "min_rate cannot be greater than max_rate.");
  const result = await pool.query(`SELECT t.id,t.full_name,t.bio,t.qualifications,t.hourly_rate,t.experience_years,t.languages,t.profile_image_url,t.created_at,
    COALESCE(json_agg(json_build_object('id',s.id,'name',s.name)) FILTER (WHERE s.id IS NOT NULL),'[]'::json) AS subjects
    FROM public.tutors t LEFT JOIN public.tutor_subjects ts ON ts.tutor_id=t.id LEFT JOIN public.subjects s ON s.id=ts.subject_id
    WHERE ($1::text IS NULL OR EXISTS (SELECT 1 FROM public.tutor_subjects x JOIN public.subjects sx ON sx.id=x.subject_id WHERE x.tutor_id=t.id AND lower(sx.name)=lower($1)))
    AND ($2::numeric IS NULL OR t.hourly_rate >= $2) AND ($3::numeric IS NULL OR t.hourly_rate <= $3)
    GROUP BY t.id ORDER BY t.full_name LIMIT 100`, [q.subject ?? null,q.min_rate ?? null,q.max_rate ?? null]);
  res.json({ tutors: result.rows });
}));
router.get("/:id", asyncHandler(async (req, res) => {
  const id = uuid.parse(req.params.id);
  const result = await pool.query(`SELECT t.id,t.full_name,t.bio,t.qualifications,t.hourly_rate,t.experience_years,t.languages,t.profile_image_url,t.created_at,
    COALESCE(json_agg(json_build_object('id',s.id,'name',s.name)) FILTER (WHERE s.id IS NOT NULL),'[]'::json) AS subjects
    FROM public.tutors t LEFT JOIN public.tutor_subjects ts ON ts.tutor_id=t.id LEFT JOIN public.subjects s ON s.id=ts.subject_id WHERE t.id=$1 GROUP BY t.id`, [id]);
  if (!result.rowCount) throw new AppError(404, "Tutor not found.");
  res.json({ tutor: result.rows[0] });
}));
export default router;
