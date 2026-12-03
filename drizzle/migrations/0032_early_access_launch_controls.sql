CREATE TABLE public.launch_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  mode text NOT NULL DEFAULT 'prelaunch' CHECK (mode IN ('prelaunch', 'selected', 'live')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
INSERT INTO public.launch_settings (id, mode) VALUES (true, 'prelaunch');
GRANT SELECT, INSERT, UPDATE ON public.launch_settings TO authenticated;
GRANT ALL ON public.launch_settings TO service_role;
ALTER TABLE public.launch_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read launch settings" ON public.launch_settings FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins add launch settings" ON public.launch_settings FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update launch settings" ON public.launch_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE TABLE public.launch_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zip text NOT NULL CHECK (zip ~ '^\d{5}$'),
  city text,
  state text,
  category_slug text NOT NULL CHECK (char_length(category_slug) <= 80),
  service_slug text CHECK (char_length(service_slug) <= 120),
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX launch_areas_unique_idx ON public.launch_areas (zip, category_slug, COALESCE(service_slug, ''));
CREATE INDEX launch_areas_lookup_idx ON public.launch_areas (zip, category_slug, service_slug) WHERE active = true;
GRANT SELECT, INSERT, UPDATE ON public.launch_areas TO authenticated;
GRANT ALL ON public.launch_areas TO service_role;
ALTER TABLE public.launch_areas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read launch areas" ON public.launch_areas FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins add launch areas" ON public.launch_areas FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins update launch areas" ON public.launch_areas FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

ALTER TABLE public.launch_waitlist ADD COLUMN city text;
ALTER TABLE public.launch_waitlist ADD COLUMN state text;
ALTER TABLE public.launch_waitlist DROP CONSTRAINT IF EXISTS launch_waitlist_email_normalized_zip_category_slug_key;
CREATE UNIQUE INDEX launch_waitlist_service_unique_idx ON public.launch_waitlist (email_normalized, zip, category_slug, COALESCE(service_slug, ''));
REVOKE ALL ON public.launch_waitlist FROM PUBLIC, anon;

CREATE TABLE public.launch_rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 1 CHECK (attempts > 0)
);
GRANT ALL ON public.launch_rate_limits TO service_role;
ALTER TABLE public.launch_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.consume_launch_waitlist_attempt(_key text, _window_start timestamptz, _limit integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE seen integer;
BEGIN
  IF char_length(_key) < 16 OR _limit < 1 OR _limit > 100 THEN RETURN false; END IF;
  INSERT INTO public.launch_rate_limits (key, window_start, attempts)
  VALUES (_key, _window_start, 1)
  ON CONFLICT (key) DO UPDATE SET
    window_start = EXCLUDED.window_start,
    attempts = CASE WHEN public.launch_rate_limits.window_start = EXCLUDED.window_start
      THEN public.launch_rate_limits.attempts + 1 ELSE 1 END
  RETURNING attempts INTO seen;
  RETURN seen <= _limit;
END;
$function$;
REVOKE ALL ON FUNCTION public.consume_launch_waitlist_attempt(text, timestamptz, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_launch_waitlist_attempt(text, timestamptz, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.customer_booking_launch_allowed(_category_slug text, _service_address text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE current_mode text;
  service_zip text;
BEGIN
  SELECT mode INTO current_mode FROM public.launch_settings WHERE id = true;
  IF current_mode IS NULL OR current_mode = 'prelaunch' THEN RETURN false; END IF;
  IF current_mode = 'live' THEN RETURN true; END IF;
  service_zip := substring(_service_address from '\m([0-9]{5})\M');
  IF service_zip IS NULL OR _category_slug IS NULL THEN RETURN false; END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.launch_areas
    WHERE active = true AND zip = service_zip AND category_slug = _category_slug
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.customer_booking_launch_allowed(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_booking_launch_allowed(text, text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Customers can create own bookings" ON public.bookings;
CREATE POLICY "Customers can create own bookings" ON public.bookings
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = customer_id AND public.customer_booking_launch_allowed(category_slug, service_address));