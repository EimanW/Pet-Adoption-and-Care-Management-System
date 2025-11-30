-- Fix vaccination reminders RLS policies to allow vets to create reminders

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their pet vaccination reminders" ON public.vaccination_reminders;
DROP POLICY IF EXISTS "Vets can manage vaccination reminders" ON public.vaccination_reminders;
DROP POLICY IF EXISTS "Admins can manage vaccination reminder
s" ON public.vaccination_reminders;
DROP POLICY IF EXISTS "Vets can view vaccination reminders" ON public.vaccination_reminders;
DROP POLICY IF EXISTS "Vets can create vaccination reminders" ON public.vaccination_reminders;
DROP POLICY IF EXISTS "Vets can update vaccination reminders" ON public.vaccination_reminders;
DROP POLICY IF EXISTS "Vets can delete vaccination reminders" ON public.vaccination_reminders;

-- Allow users to view their own pet vaccination reminders
CREATE POLICY "Users can view their pet vaccination reminders"
  ON public.vaccination_reminders FOR SELECT
  USING (auth.uid() = user_id);

-- Allow vets to view all vaccination reminders
CREATE POLICY "Vets can view vaccination reminders"
  ON public.vaccination_reminders FOR SELECT
  USING (public.has_role(auth.uid(), 'vet'));

-- Allow vets to create vaccination reminders for any user (using WITH CHECK instead of USING)
CREATE POLICY "Vets can create vaccination reminders"
  ON public.vaccination_reminders FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'vet'));

-- Allow vets to update vaccination reminders
CREATE POLICY "Vets can update vaccination reminders"
  ON public.vaccination_reminders FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'vet'))
  WITH CHECK (public.has_role(auth.uid(), 'vet'));

-- Allow vets to delete vaccination reminders (for marking as received)
CREATE POLICY "Vets can delete vaccination reminders"
  ON public.vaccination_reminders FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'vet'));

-- Allow admins full access
CREATE POLICY "Admins can view vaccination reminders"
  ON public.vaccination_reminders FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can create vaccination reminders"
  ON public.vaccination_reminders FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update vaccination reminders"
  ON public.vaccination_reminders FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete vaccination reminders"
  ON public.vaccination_reminders FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
