-- ============================================
-- CREATE ADMIN ACCOUNT
-- ============================================
-- This script assigns admin role to a user
-- Run AFTER signing up through the website
-- ============================================

-- STEP 1: Sign up on the website with these credentials:
--   Email: admin@pawhaven.com
--   Password: Admin@123456
--   First Name: Admin
--   Last Name: User

-- STEP 2: After signing up, find the user ID:
--   Go to: Supabase Dashboard > Authentication > Users
--   Find: admin@pawhaven.com
--   Copy: The UUID (it will look like: 12345678-1234-1234-1234-123456789abc)

-- STEP 3: Replace 'YOUR_USER_ID_HERE' below with the actual UUID and run this query:

-- NOTE: removed hard-coded INSERT by UUID to avoid foreign-key errors when
-- the UUID does not exist in `auth.users`. Use the email-based block further
-- down in this file (or replace the UUID with a valid one from your
-- Supabase Auth users list) and then run the verification query.

-- Example (replace the UUID with your actual user ID):
-- INSERT INTO public.user_roles (user_id, role)
-- VALUES ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'admin')
-- ON CONFLICT (user_id, role) DO NOTHING;

-- ============================================
-- VERIFICATION QUERY
-- ============================================
-- Run this to verify the admin role was assigned:

SELECT 
  u.id,
  u.email,
  u.created_at,
  p.first_name,
  p.last_name,
  ur.role
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email = 'admin@pawhaven.com';


-- ============================================================
-- SIMPLE (one-step): Assign admin role and ensure profile exists
-- Paste and run this entire block in Supabase SQL Editor.
-- It will: assign the 'admin' role, create a basic profile if missing,
-- and populate names if they are NULL.
-- ============================================================

-- Assign admin role (no UUID lookup required)
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'
FROM auth.users
WHERE email = 'admin@pawhaven.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- Update profile names if the row exists but names are NULL
UPDATE public.profiles p
SET
  first_name = COALESCE(p.first_name, 'Admin'),
  last_name  = COALESCE(p.last_name, 'User'),
  email      = COALESCE(p.email, 'admin@pawhaven.com')
WHERE p.id = (SELECT id FROM auth.users WHERE email = 'admin@pawhaven.com');

-- Insert a basic profile if it does not exist
INSERT INTO public.profiles (id, email, first_name, last_name)
SELECT id, email, 'Admin', 'User'
FROM auth.users
WHERE email = 'admin@pawhaven.com'
  AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.users.id);

-- Final verification
SELECT u.id, u.email, p.first_name, p.last_name, array_agg(ur.role) AS roles
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email = 'admin@pawhaven.com'
GROUP BY u.id, u.email, p.first_name, p.last_name;


-- Ensure profile exists (creates a basic profile if missing)
INSERT INTO public.profiles (id, email, first_name, last_name)
SELECT u.id, u.email, 'Admin', 'User'
FROM auth.users u
WHERE u.email = 'admin@pawhaven.com'
  AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);

-- Quick verification
SELECT u.id, u.email, p.first_name, p.last_name, ur.role
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email = 'admin@pawhaven.com';

-- ============================================================
-- OPTIONAL: remove default 'user' role for admin (safe)
-- The auth trigger may add a default 'user' role on signup. If you
-- want the admin to have ONLY the 'admin' role, run this block.
-- ============================================================

DELETE FROM public.user_roles
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'admin@pawhaven.com'
)
AND role = 'user';

-- Verify final roles
SELECT u.id, u.email, array_agg(ur.role) AS roles
FROM auth.users u
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email = 'admin@pawhaven.com'
GROUP BY u.id, u.email;

-- If login still fails after running the above:
-- 1) In Supabase Dashboard -> Authentication -> Users -> find admin@pawhaven.com
-- 2) Click the user and choose 'Send reset password' or 'Set new password'
-- 3) Try logging in again with the new password

