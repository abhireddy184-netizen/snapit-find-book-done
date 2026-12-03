-- Customers already cancel through changeBookingStatus and settleCancellation.
DROP POLICY IF EXISTS "Customers can delete own bookings" ON public.bookings;
REVOKE DELETE ON public.bookings FROM anon, authenticated;

-- Reassert safe column grants; phone was already excluded by migration 0000.
REVOKE SELECT ON public.provider_profiles FROM PUBLIC, anon, authenticated;
REVOKE SELECT (phone, interest_claimed_at) ON public.provider_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, user_id, business_name, service_category, service_area,
 starting_price, availability, bio, verification_status, service_zip,
 service_radius_miles, accepting_bookings, default_duration_minutes,
 travel_buffer_minutes, created_at, updated_at)
 ON public.provider_profiles TO anon, authenticated;
REVOKE ALL ON FUNCTION public.get_my_provider_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_provider_profile() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_provider_job_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.role() = 'service_role' THEN RETURN NEW; END IF;
 IF auth.uid() IS NOT NULL AND auth.uid() = OLD.customer_id THEN RETURN NEW; END IF;
 IF auth.uid() IS NULL THEN
  RAISE EXCEPTION 'Sign in required to update a job' USING ERRCODE='42501';
 END IF;
 -- RLS establishes the booking relationship. Compare every non-progress field,
 -- including future columns, rather than relying on an incomplete denylist.
 IF (to_jsonb(NEW) - ARRAY['status','after_image_path','completed_at','warranty_notes'])
    IS DISTINCT FROM
    (to_jsonb(OLD) - ARRAY['status','after_image_path','completed_at','warranty_notes']) THEN
  RAISE EXCEPTION 'Providers may only update job progress, after photos and warranty notes' USING ERRCODE='42501';
 END IF;
 IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
  (OLD.status='booked' AND NEW.status IN ('in_progress','needs_verification')) OR
  (OLD.status='in_progress' AND NEW.status='needs_verification')
 ) THEN
  RAISE EXCEPTION 'This provider job status transition is not allowed' USING ERRCODE='42501';
 END IF;
 IF NEW.after_image_path IS DISTINCT FROM OLD.after_image_path
    AND NEW.after_image_path IS NOT NULL
    AND split_part(NEW.after_image_path,'/',1) <> auth.uid()::text THEN
  RAISE EXCEPTION 'Providers can only attach after photos from their own folder' USING ERRCODE='42501';
 END IF;
 IF NEW.completed_at IS DISTINCT FROM OLD.completed_at AND NEW.status <> 'needs_verification' THEN
  RAISE EXCEPTION 'Provider completion must await customer verification' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_provider_job_update() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER service_requests_guard_provider_updates BEFORE UPDATE ON public.service_requests
 FOR EACH ROW EXECUTE FUNCTION public.guard_provider_job_update();

CREATE OR REPLACE FUNCTION public.guard_customer_quote_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.role() = 'service_role' THEN RETURN NEW; END IF;
 IF auth.uid() IS NOT NULL AND auth.uid() = OLD.provider_id THEN RETURN NEW; END IF;
 IF auth.uid() IS NULL THEN
  RAISE EXCEPTION 'Sign in required to update a quote' USING ERRCODE='42501';
 END IF;
 -- RLS authorizes the customer on the owning job; no field except status is writable.
 IF (to_jsonb(NEW) - 'status') IS DISTINCT FROM (to_jsonb(OLD) - 'status') THEN
  RAISE EXCEPTION 'Customers can only accept or decline quotes' USING ERRCODE='42501';
 END IF;
 IF NEW.status IS DISTINCT FROM OLD.status AND (
   OLD.status NOT IN ('pending','accepted','declined') OR NEW.status NOT IN ('accepted','declined')
 ) THEN
  RAISE EXCEPTION 'Customers can only accept or decline available quotes' USING ERRCODE='42501';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_customer_quote_update() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER provider_quotes_guard_customer_updates BEFORE UPDATE ON public.provider_quotes
 FOR EACH ROW EXECUTE FUNCTION public.guard_customer_quote_update();

-- A security-definer helper avoids recursive policy evaluation. It only returns
-- a boolean and binds the caller to the booking, linked job, exact stored path,
-- and one of the two participants' folders. It cannot grant whole-folder access.
CREATE OR REPLACE FUNCTION public.can_read_booked_job_media(_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS (
  SELECT 1 FROM public.bookings b
  JOIN public.service_requests j ON j.id=COALESCE(b.service_request_id,b.job_id) AND j.customer_id=b.customer_id
  WHERE b.provider_id=auth.uid()
   AND b.status IN ('pending','confirmed','in_progress','completed')
   AND split_part(_name,'/',1) IN (b.customer_id::text,b.provider_id::text)
   AND (_name=j.before_image_path OR _name=j.after_image_path OR EXISTS (
    SELECT 1 FROM public.job_documents d WHERE d.job_id=j.id
     AND d.customer_id=j.customer_id AND d.storage_path=_name
   ))
 );
$$;
REVOKE ALL ON FUNCTION public.can_read_booked_job_media(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_booked_job_media(text) TO authenticated, service_role;
CREATE POLICY "Assigned providers read exact booked job media" ON storage.objects
 FOR SELECT TO authenticated
 USING (bucket_id='job-media' AND public.can_read_booked_job_media(name));

-- Trigger regressions run against temporary copies without foreign keys.
-- No real account, job, booking, quote, payment, upload or email is written.
DO $$
DECLARE
 customer uuid := gen_random_uuid(); provider uuid := gen_random_uuid();
 job uuid := gen_random_uuid(); quote uuid := gen_random_uuid();
 field text; old_claims text := current_setting('request.jwt.claims',true);
 old_role text := current_setting('request.jwt.claim.role',true);
 old_sub text := current_setting('request.jwt.claim.sub',true);
BEGIN
 CREATE TEMP TABLE hardening_job_fixture (LIKE public.service_requests INCLUDING DEFAULTS) ON COMMIT DROP;
 CREATE TEMP TABLE hardening_quote_fixture (LIKE public.provider_quotes INCLUDING DEFAULTS) ON COMMIT DROP;
 CREATE TRIGGER check_job_guard BEFORE UPDATE ON hardening_job_fixture
  FOR EACH ROW EXECUTE FUNCTION public.guard_provider_job_update();
 CREATE TRIGGER check_quote_guard BEFORE UPDATE ON hardening_quote_fixture
  FOR EACH ROW EXECUTE FUNCTION public.guard_customer_quote_update();
 INSERT INTO hardening_job_fixture(id,customer_id,category_slug,category_label,problem_statement,
  scope_of_work,safety_steps,urgency,estimated_minutes,expected_price_low,expected_price_high,
  customer_note,service_address,status)
 VALUES(job,customer,'plumbing','Plumbing','Test leak',ARRAY['Repair'],ARRAY['Shut off water'],
  'soon',60,100,200,'','Test address','booked');
 INSERT INTO hardening_quote_fixture(id,job_id,provider_id,provider_name_snapshot,price,
  earliest_availability,included_work,warranty,status)
 VALUES(quote,job,provider,'Synthetic Pro',150,'Tomorrow',ARRAY['Repair'],'30 days','pending');
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',provider,'role','authenticated')::text,true);
 PERFORM set_config('request.jwt.claim.sub',provider::text,true);
 PERFORM set_config('request.jwt.claim.role','authenticated',true);
 UPDATE hardening_job_fixture SET status='in_progress' WHERE id=job;
 UPDATE hardening_job_fixture SET status='needs_verification',after_image_path=provider::text||'/after.jpg',
  completed_at=now(),warranty_notes='30 days' WHERE id=job;
 IF NOT EXISTS(SELECT 1 FROM hardening_job_fixture WHERE id=job AND status='needs_verification'
  AND after_image_path=provider::text||'/after.jpg' AND warranty_notes='30 days') THEN
  RAISE EXCEPTION 'Allowed provider progress regression';
 END IF;
 FOREACH field IN ARRAY ARRAY['customer_note','problem_statement','category_label','service_address','contact_phone',
   'verification_note','currency','before_image_path'] LOOP
  BEGIN
   EXECUTE format('UPDATE hardening_job_fixture SET %I=$1 WHERE id=$2',field) USING 'forbidden',job;
   RAISE EXCEPTION 'Provider changed protected field %',field;
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
 END LOOP;
 BEGIN
  UPDATE hardening_job_fixture SET customer_id=provider WHERE id=job;
  RAISE EXCEPTION 'Provider changed customer';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE hardening_job_fixture SET expected_price_low=1 WHERE id=job;
  RAISE EXCEPTION 'Provider changed price';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE hardening_job_fixture SET status='completed' WHERE id=job;
  RAISE EXCEPTION 'Provider self-verified completion';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE hardening_job_fixture SET after_image_path=customer::text||'/unlinked.jpg' WHERE id=job;
  RAISE EXCEPTION 'Provider attached another user photo';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',customer,'role','authenticated')::text,true);
 PERFORM set_config('request.jwt.claim.sub',customer::text,true);
 UPDATE hardening_job_fixture SET problem_statement='Customer edit',verification_status='appears_completed',status='completed' WHERE id=job;
 UPDATE hardening_quote_fixture SET status='accepted' WHERE id=quote;
 UPDATE hardening_quote_fixture SET status='declined' WHERE id=quote;
 UPDATE hardening_quote_fixture SET status='accepted' WHERE id=quote;
 IF NOT EXISTS(SELECT 1 FROM hardening_quote_fixture WHERE id=quote AND status='accepted' AND price=150) THEN
  RAISE EXCEPTION 'Customer accept/decline regression';
 END IF;
 FOREACH field IN ARRAY ARRAY['notes','warranty','provider_name_snapshot','earliest_availability','currency'] LOOP
  BEGIN
   EXECUTE format('UPDATE hardening_quote_fixture SET %I=$1 WHERE id=$2',field) USING 'forbidden',quote;
   RAISE EXCEPTION 'Customer changed quote field %',field;
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 END LOOP;
 BEGIN
  UPDATE hardening_quote_fixture SET price=1 WHERE id=quote;
  RAISE EXCEPTION 'Customer changed quote price';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  UPDATE hardening_quote_fixture SET status='withdrawn' WHERE id=quote;
  RAISE EXCEPTION 'Customer withdrew quote';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',provider,'role','authenticated')::text,true);
 PERFORM set_config('request.jwt.claim.sub',provider::text,true);
 UPDATE hardening_quote_fixture SET notes='Provider terms' WHERE id=quote;
 PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
 PERFORM set_config('request.jwt.claim.role','service_role',true);
 UPDATE hardening_job_fixture SET status='booked',status_before_booking='diagnosed' WHERE id=job;
 UPDATE hardening_quote_fixture SET notes='Trusted server edit' WHERE id=quote;
 PERFORM set_config('request.jwt.claims',COALESCE(old_claims,''),true);
 PERFORM set_config('request.jwt.claim.role',COALESCE(old_role,''),true);
 PERFORM set_config('request.jwt.claim.sub',COALESCE(old_sub,''),true);
 RAISE NOTICE 'Security hardening synthetic trigger regressions passed';
END $$;
