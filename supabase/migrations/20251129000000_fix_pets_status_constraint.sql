-- Fix pets status constraint to allow all valid status values
-- This fixes the adoption application submission error

-- Step 1: Drop all existing constraints first to avoid conflicts
ALTER TABLE public.pets DROP CONSTRAINT IF EXISTS table_status_check_constraint;
ALTER TABLE public.pets DROP CONSTRAINT IF EXISTS pets_status_check;

-- Step 2: Update any pets with invalid or null status to 'available'
UPDATE public.pets 
SET status = 'available' 
WHERE status IS NULL 
   OR status NOT IN ('available', 'under_review', 'adopted', 'in_care', 'pending');

-- Step 3: Ensure status column has a default value BEFORE setting NOT NULL
ALTER TABLE public.pets 
  ALTER COLUMN status SET DEFAULT 'available';

-- Step 4: Update any remaining null values (just in case)
UPDATE public.pets 
SET status = 'available' 
WHERE status IS NULL;

-- Step 5: Set NOT NULL constraint
ALTER TABLE public.pets 
  ALTER COLUMN status SET NOT NULL;

-- Step 6: Add the check constraint with all valid status values
ALTER TABLE public.pets ADD CONSTRAINT pets_status_check 
  CHECK (status IN ('available', 'under_review', 'adopted', 'in_care', 'pending'));
