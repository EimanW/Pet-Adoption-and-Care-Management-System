-- ============================================
-- CREATE VET ACCOUNTS (assign 'vet' role by email)
-- Usage:
-- 1) Invite or create vet accounts in Supabase Auth (Dashboard -> Authentication -> Users)
--    Example emails used below: vet1@pawhaven.com, vet2@pawhaven.com
-- 2) Run this script in Supabase SQL Editor to assign roles and ensure profiles exist
-- ============================================

-- EDIT THIS LIST: add or remove vet emails and names as needed
-- Modify the VALUES list below to add/remove vets.
-- Note: the VALUES() subquery is repeated per statement because a
-- CTE only applies to the immediately following statement in Postgres.

-- Assign `vet` role to matching auth.users rows
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'vet'
FROM auth.users u
JOIN (
  VALUES
    ('vet1@pawhaven.com', 'Dr. Alice', 'Miller'),
    ('vet2@pawhaven.com', 'Dr. Ben', 'Lopez')
) AS v(email, first_name, last_name)
  ON u.email = v.email
ON CONFLICT (user_id, role) DO NOTHING;

-- Create basic profile rows for vets if missing
INSERT INTO public.profiles (id, email, first_name, last_name)
SELECT u.id, u.email, v.first_name, v.last_name
FROM auth.users u
JOIN (
  VALUES
    ('vet1@pawhaven.com', 'Dr. Alice', 'Miller'),
    ('vet2@pawhaven.com', 'Dr. Ben', 'Lopez')
) AS v(email, first_name, last_name)
  ON u.email = v.email
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);

-- Verification
SELECT u.id, u.email, p.first_name, p.last_name, ur.role
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email IN (
  'vet1@pawhaven.com',
  'vet2@pawhaven.com'
);

-- NOTES:
-- - If you haven't created the auth.users entries for those emails yet, create/invite them in the Supabase Dashboard first.
-- - If signups are disabled, use the Dashboard -> Invite user flow and provide a temporary password.
-- - To change vet emails or names, edit the VALUES list at the top and re-run the script.

-- ============================================================
-- SIMPLE (one-step): Assign `vet` role and ensure profiles exist
-- Paste and run this entire block in Supabase SQL Editor.
-- It will: assign the 'vet' role to listed emails and create/update profiles.
-- ============================================================

-- Assign vet role for listed emails
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'vet'
FROM auth.users u
JOIN (
  VALUES
    ('vet1@pawhaven.com', 'Dr. Alice', 'Miller'),
    ('vet2@pawhaven.com', 'Dr. Ben', 'Lopez')
) AS v(email, first_name, last_name)
  ON u.email = v.email
ON CONFLICT (user_id, role) DO NOTHING;

-- Update profile names when present but NULL
UPDATE public.profiles p
SET
  first_name = COALESCE(p.first_name, v.first_name),
  last_name  = COALESCE(p.last_name, v.last_name),
  email      = COALESCE(p.email, v.email)
FROM (
  VALUES
    ('vet1@pawhaven.com', 'Dr. Alice', 'Miller'),
    ('vet2@pawhaven.com', 'Dr. Ben', 'Lopez')
) AS v(email, first_name, last_name)
WHERE p.id = (SELECT id FROM auth.users WHERE email = v.email)
  AND (p.first_name IS NULL OR p.last_name IS NULL OR p.email IS NULL);

-- Insert profiles if missing
INSERT INTO public.profiles (id, email, first_name, last_name)
SELECT u.id, u.email, v.first_name, v.last_name
FROM auth.users u
JOIN (
  VALUES
    ('vet1@pawhaven.com', 'Dr. Alice', 'Miller'),
    ('vet2@pawhaven.com', 'Dr. Ben', 'Lopez')
) AS v(email, first_name, last_name)
  ON u.email = v.email
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);

-- Final verification
SELECT u.id, u.email, p.first_name, p.last_name, array_agg(ur.role) AS roles
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email IN ('vet1@pawhaven.com','vet2@pawhaven.com')
GROUP BY u.id, u.email, p.first_name, p.last_name;
