-- Additive migration for the existing TutorConnect schema; safe to re-run.
-- Does not drop tables, delete data, or overwrite existing password hashes.

-- 1. Central login records and role constraints.
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'tutor', 'receptionist')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Nullable student relationship keeps existing rows valid.
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS user_id UUID;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='students_user_id_fkey' AND conrelid='public.students'::regclass) THEN
    ALTER TABLE public.students ADD CONSTRAINT students_user_id_fkey FOREIGN KEY(user_id) REFERENCES public.users(id) ON DELETE CASCADE;
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS idx_students_user_id_unique ON public.students(user_id) WHERE user_id IS NOT NULL;

-- 3. Booking phone collected by the booking page.
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS student_phone VARCHAR(20);

-- 4. Tutor login relationship, matching the student relationship.
ALTER TABLE public.tutors ADD COLUMN IF NOT EXISTS user_id UUID;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='tutors_user_id_fkey' AND conrelid='public.tutors'::regclass) THEN
    ALTER TABLE public.tutors ADD CONSTRAINT tutors_user_id_fkey FOREIGN KEY(user_id) REFERENCES public.users(id) ON DELETE CASCADE;
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS idx_tutors_user_id_unique ON public.tutors(user_id) WHERE user_id IS NOT NULL;

-- 5. New credentials live only in users; retain old values while allowing new linked records.
ALTER TABLE public.students ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE public.tutors ALTER COLUMN password_hash DROP NOT NULL;

-- Existing records are not automatically linked. Review and link them deliberately.
