-- Fix volunteers -> profiles relationship so Supabase client can use nested selects
-- 1) Adds a `profile_id` column to `public.volunteers` (if missing)
-- 2) Populates it from `user_id` where a matching profile exists
-- 3) Adds a foreign-key constraint referencing public.profiles(id)
-- Run this in Supabase SQL Editor for your project.

BEGIN;

-- add column if missing
ALTER TABLE public.volunteers
  ADD COLUMN IF NOT EXISTS profile_id UUID;

-- populate profile_id from existing user_id where a profile exists
UPDATE public.volunteers v
SET profile_id = v.user_id
WHERE v.profile_id IS NULL
  AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v.user_id);

-- add foreign key constraint (safe; will fail if a value doesn't match)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    WHERE t.relname = 'volunteers' AND c.conname = 'fk_volunteers_profiles'
  ) THEN
    ALTER TABLE public.volunteers
      ADD CONSTRAINT fk_volunteers_profiles FOREIGN KEY (profile_id)
      REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END$$;

COMMIT;

-- After running: go to Supabase Dashboard -> Database -> Schema -> Refresh
-- Then retry the Admin page; nested selects like `profiles (...)` should work.
