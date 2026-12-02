import { Router } from "express";
import { z } from "zod";
import { pool } from "../db.js";
import { AppError } from "../errors.js";
import { asyncHandler } from "../middleware/async.js";
import { allowRoles, requireAuth } from "../middleware/auth.js";
const router = Router();
router.use(requireAuth);
const uuid = z.string().uuid();
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0,10) === v, "Use a real date in YYYY-MM-DD format.");
const createSchema = z.object({ tutor_id: uuid, subject_id: uuid, lesson_date: dateSchema, start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/), duration_minutes: z.number().int().min(15).max(480).default(60), student_phone: z.string().trim().min(3).max(20) }).strict();
router.post("/", allowRoles("student"), asyncHandler(async (req, res) => {
  const data = createSchema.parse(req.body);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const student = await client.query("SELECT id,phone FROM public.students WHERE user_id=$1 FOR UPDATE", [req.user!.id]);
    if (!student.rowCount) throw new AppError(404, "Student profile not found.");
    const tutor = await client.query("SELECT hourly_rate FROM public.tutors WHERE id=$1", [data.tutor_id]);
    if (!tutor.rowCount) throw new AppError(404, "Tutor not found.");
    const subject = await client.query("SELECT 1 FROM public.tutor_subjects WHERE tutor_id=$1 AND subject_id=$2", [data.tutor_id,data.subject_id]);
    if (!subject.rowCount) throw new AppError(400, "This tutor does not teach the selected subject.");
    const price = Number(tutor.rows[0].hourly_rate) * data.duration_minutes / 60;
    const result = await client.query(`INSERT INTO public.bookings(student_id,tutor_id,subject_id,lesson_date,start_time,duration_minutes,status,price,student_phone)
      VALUES($1,$2,$3,$4,$5,$6,'pending',$7,$8) RETURNING id,student_id,tutor_id,subject_id,lesson_date,start_time,duration_minutes,status,price,student_phone,created_at`,
      [student.rows[0].id,data.tutor_id,data.subject_id,data.lesson_date,data.start_time,data.duration_minutes,price,data.student_phone]);
    await client.query("COMMIT");
    res.status(201).json({ booking: result.rows[0] });
  } catch (error) { await client.query("ROLLBACK").catch(() => undefined); throw error; }
  finally { client.release(); }
}));
router.get("/", asyncHandler(async (req, res) => {
  const values: unknown[] = [];
  let scope = "";
  if (req.user!.role === "student") { values.push(req.user!.id); scope = "WHERE s.user_id=$1"; }
  else if (req.user!.role === "tutor") { values.push(req.user!.id); scope = "WHERE t.user_id=$1"; }
  const result = await pool.query(`SELECT b.id,b.lesson_date,b.start_time,b.duration_minutes,b.status,b.price,b.student_phone,b.created_at,
    s.id AS student_id,s.full_name AS student_name,s.email AS student_email,t.id AS tutor_id,t.full_name AS tutor_name,sub.id AS subject_id,sub.name AS subject_name
    FROM public.bookings b JOIN public.students s ON s.id=b.student_id JOIN public.tutors t ON t.id=b.tutor_id JOIN public.subjects sub ON sub.id=b.subject_id
    ${scope} ORDER BY b.lesson_date DESC,b.start_time DESC LIMIT 500`, values);
  res.json({ bookings: result.rows });
}));
const statusSchema = z.object({ status: z.enum(["confirmed","declined","cancelled","completed"]) }).strict();
router.patch("/:id/status", allowRoles("tutor","receptionist"), asyncHandler(async (req, res) => {
  const id = uuid.parse(req.params.id); const { status } = statusSchema.parse(req.body);
  const values: unknown[] = [id,status];
  let ownerCheck = "";
  if (req.user!.role === "tutor") { values.push(req.user!.id); ownerCheck = "AND t.user_id=$3"; }
  const result = await pool.query(`UPDATE public.bookings b SET status=$2 FROM public.tutors t WHERE b.id=$1 AND t.id=b.tutor_id ${ownerCheck}
    AND (b.status='pending' OR ($2='cancelled' AND b.status='confirmed') OR ($2='completed' AND b.status='confirmed'))
    RETURNING b.id,b.status,b.lesson_date,b.start_time,b.tutor_id,b.student_id`, values);
  if (!result.rowCount) throw new AppError(404, "Booking not found, not assigned to you, or status transition is not allowed.");
  res.json({ booking: result.rows[0] });
}));
export default router;
