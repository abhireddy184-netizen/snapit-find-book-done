CREATE TABLE public.launch_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (char_length(email) <= 254),
  email_normalized text NOT NULL,
  zip text NOT NULL CHECK (zip ~ '^\d{5}$'),
  category_slug text NOT NULL CHECK (char_length(category_slug) <= 80),
  service_slug text CHECK (char_length(service_slug) <= 120),
  service_label text CHECK (char_length(service_label) <= 160),
  user_id uuid,
  consent_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'launch_modal',
  notified_at timestamptz,
  notify_attempts integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email_normalized, zip, category_slug)
);
GRANT SELECT ON public.launch_waitlist TO authenticated;
GRANT ALL ON public.launch_waitlist TO service_role;
ALTER TABLE public.launch_waitlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read launch waitlist" ON public.launch_waitlist FOR SELECT TO authenticated USING (public.is_admin());
CREATE INDEX launch_waitlist_pending_idx ON public.launch_waitlist (zip, category_slug) WHERE notified_at IS NULL;