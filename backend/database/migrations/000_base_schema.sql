-- Base schema for a new TutorConnect database.
-- Safe to run before 001_auth_and_booking_additions.sql. This creates missing
-- tables only; it does not alter or delete existing tables or records.

CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone VARCHAR(20),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tutors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  bio TEXT,
  qualifications TEXT,
  hourly_rate NUMERIC(10, 2) NOT NULL CHECK (hourly_rate >= 0),
  experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
  languages TEXT[] NOT NULL DEFAULT '{}',
  profile_image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tutor_subjects (
  tutor_id UUID NOT NULL REFERENCES public.tutors(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  PRIMARY KEY (tutor_id, subject_id)
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id),
  tutor_id UUID NOT NULL REFERENCES public.tutors(id),
  subject_id UUID NOT NULL REFERENCES public.subjects(id),
  lesson_date DATE NOT NULL,
  start_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 15 AND 480),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'declined', 'cancelled', 'completed')),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  student_phone VARCHAR(20),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tutor_subjects_subject_id
  ON public.tutor_subjects(subject_id);
CREATE INDEX IF NOT EXISTS idx_bookings_student_id
  ON public.bookings(student_id);
CREATE INDEX IF NOT EXISTS idx_bookings_tutor_id
  ON public.bookings(tutor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_lesson_date
  ON public.bookings(lesson_date);
