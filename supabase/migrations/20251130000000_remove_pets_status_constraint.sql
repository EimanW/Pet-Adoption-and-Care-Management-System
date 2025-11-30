-- EMERGENCY FIX: Remove the pets status constraint entirely
-- This allows adoption applications to work immediately

-- Drop the problematic constraint
ALTER TABLE public.pets DROP CONSTRAINT IF EXISTS pets_status_check;

-- Update any pets with null status
UPDATE public.pets SET status = 'available' WHERE status IS NULL;

-- Set default for new pets
ALTER TABLE public.pets ALTER COLUMN status SET DEFAULT 'available';
