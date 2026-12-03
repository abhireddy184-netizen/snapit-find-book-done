ALTER TABLE public.bookings ADD COLUMN service_slug text;

CREATE OR REPLACE FUNCTION public.customer_booking_launch_allowed(_category_slug text, _service_address text, _service_slug text)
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
      AND (service_slug IS NULL OR (_service_slug IS NOT NULL AND service_slug = _service_slug))
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.customer_booking_launch_allowed(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_booking_launch_allowed(text, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.customer_booking_launch_allowed(_category_slug text, _service_address text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT public.customer_booking_launch_allowed(_category_slug, _service_address, NULL);
$function$;
REVOKE ALL ON FUNCTION public.customer_booking_launch_allowed(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_booking_launch_allowed(text, text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Customers can create own bookings" ON public.bookings;
CREATE POLICY "Customers can create own bookings" ON public.bookings
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = customer_id AND public.customer_booking_launch_allowed(category_slug, service_address, service_slug));