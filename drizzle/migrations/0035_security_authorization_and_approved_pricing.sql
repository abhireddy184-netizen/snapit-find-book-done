CREATE TABLE public.security_audit_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_id uuid, subject_id uuid,
 action text NOT NULL CHECK(length(action) BETWEEN 1 AND 80),
 metadata jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.security_audit_events TO authenticated;
GRANT ALL ON public.security_audit_events TO service_role;
ALTER TABLE public.security_audit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read security audit" ON public.security_audit_events FOR SELECT TO authenticated USING(public.is_admin());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.staff_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT (_user_id=auth.uid() OR public.is_admin() OR auth.role()='service_role') AND EXISTS(
  SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role
 );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.staff_role) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.staff_role) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.prevent_self_verification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role()='service_role' OR public.is_admin() THEN
  IF NEW.verification_status<>'verified' THEN NEW.accepting_bookings:=false; END IF;
  RETURN NEW;
 END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.verification_status='verified' THEN
   RAISE EXCEPTION 'Only administrators can approve providers' USING ERRCODE='42501';
  END IF;
 ELSE
  IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.id IS DISTINCT FROM OLD.id THEN
   RAISE EXCEPTION 'Provider ownership cannot change' USING ERRCODE='42501';
  END IF;
  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status AND NOT (
   NEW.verification_status='pending' AND OLD.verification_status='unverified'
   AND COALESCE(current_setting('gpb.admin_verify',true),'')='on'
   AND EXISTS(SELECT 1 FROM public.provider_setup WHERE user_id=auth.uid() AND user_id=NEW.user_id AND state='under_verification')
  ) THEN RAISE EXCEPTION 'Only administrators can change provider verification' USING ERRCODE='42501'; END IF;
 END IF;
 IF NEW.verification_status<>'verified' THEN NEW.accepting_bookings:=false; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.prevent_self_verification() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.prevent_self_verification() TO service_role;
DROP TRIGGER provider_profiles_lock_verification ON public.provider_profiles;
CREATE TRIGGER provider_profiles_lock_verification BEFORE INSERT OR UPDATE ON public.provider_profiles FOR EACH ROW EXECUTE FUNCTION public.prevent_self_verification();
-- Keep unverified for resumable drafts; explicit submission alone moves to pending.

CREATE OR REPLACE FUNCTION public.audit_provider_verification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.verification_status='verified' THEN
   INSERT INTO public.security_audit_events(actor_id,subject_id,action,metadata) VALUES(auth.uid(),NEW.user_id,'provider_verification',jsonb_build_object('from',NULL,'to',NEW.verification_status));
  END IF;
 ELSIF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
  INSERT INTO public.security_audit_events(actor_id,subject_id,action,metadata) VALUES(auth.uid(),NEW.user_id,'provider_verification',jsonb_build_object('from',OLD.verification_status,'to',NEW.verification_status));
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.audit_provider_verification() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.audit_provider_verification() TO service_role;
CREATE TRIGGER provider_verification_audit AFTER INSERT OR UPDATE ON public.provider_profiles FOR EACH ROW EXECUTE FUNCTION public.audit_provider_verification();

ALTER TABLE public.provider_services ADD COLUMN approved_price_cents integer;
ALTER TABLE public.provider_services ADD COLUMN price_approved_by uuid;
ALTER TABLE public.provider_services ADD COLUMN price_approved_at timestamptz;
ALTER TABLE public.provider_services ADD CONSTRAINT approved_service_price_range CHECK(approved_price_cents IS NULL OR approved_price_cents BETWEEN 100 AND 100000000);
COMMENT ON COLUMN public.provider_services.price_cents IS 'Provider proposed price only. Never authoritative for charging. Use approved_price_cents.';
CREATE TABLE public.provider_price_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), provider_id uuid NOT NULL, service_id uuid NOT NULL REFERENCES public.provider_services(id) ON DELETE CASCADE,
 proposed_price_cents integer NOT NULL CHECK(proposed_price_cents BETWEEN 100 AND 100000000),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','superseded')),
 reviewed_by uuid, reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.provider_price_requests TO authenticated;
GRANT ALL ON public.provider_price_requests TO service_role;
ALTER TABLE public.provider_price_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Providers and admins read price requests" ON public.provider_price_requests FOR SELECT TO authenticated USING(provider_id=auth.uid() OR public.is_admin());
CREATE UNIQUE INDEX one_pending_provider_price ON public.provider_price_requests(service_id) WHERE status='pending';

CREATE OR REPLACE FUNCTION public.guard_provider_service_price()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF auth.role() IS DISTINCT FROM 'service_role' AND NOT public.is_admin() AND (
   NEW.approved_price_cents IS NOT NULL OR NEW.price_approved_by IS NOT NULL OR NEW.price_approved_at IS NOT NULL
  ) THEN RAISE EXCEPTION 'Only admins can approve service prices' USING ERRCODE='42501'; END IF;
 ELSE
  IF auth.role() IS DISTINCT FROM 'service_role' AND NOT public.is_admin() AND (
   NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.id IS DISTINCT FROM OLD.id OR NEW.category_slug IS DISTINCT FROM OLD.category_slug
   OR NEW.approved_price_cents IS DISTINCT FROM OLD.approved_price_cents OR NEW.price_approved_by IS DISTINCT FROM OLD.price_approved_by OR NEW.price_approved_at IS DISTINCT FROM OLD.price_approved_at
  ) THEN RAISE EXCEPTION 'Only admins can approve or move service prices' USING ERRCODE='42501'; END IF;
 END IF;
 IF NEW.price_cents IS NOT NULL AND (TG_OP='INSERT' OR NEW.price_cents IS DISTINCT FROM OLD.price_cents) AND NEW.price_cents NOT BETWEEN 100 AND 100000000 THEN
  RAISE EXCEPTION 'Proposed price must be between $1 and $1,000,000' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_provider_service_price() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guard_provider_service_price() TO service_role;
CREATE TRIGGER provider_service_price_guard BEFORE INSERT OR UPDATE ON public.provider_services FOR EACH ROW EXECUTE FUNCTION public.guard_provider_service_price();

CREATE OR REPLACE FUNCTION public.queue_provider_price_request()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.price_cents IS NULL THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' AND NEW.price_cents IS NOT DISTINCT FROM OLD.price_cents THEN RETURN NEW; END IF;
 UPDATE public.provider_price_requests SET status='superseded' WHERE service_id=NEW.id AND status='pending';
 INSERT INTO public.provider_price_requests(provider_id,service_id,proposed_price_cents) VALUES(NEW.user_id,NEW.id,NEW.price_cents);
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.queue_provider_price_request() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.queue_provider_price_request() TO service_role;
CREATE TRIGGER provider_service_price_request AFTER INSERT OR UPDATE ON public.provider_services FOR EACH ROW EXECUTE FUNCTION public.queue_provider_price_request();

CREATE OR REPLACE FUNCTION public.admin_review_provider_price(_service_id uuid,_price_cents integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.provider_services;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admins only' USING ERRCODE='42501'; END IF;
 IF _price_cents NOT BETWEEN 100 AND 100000000 OR _price_cents IS NULL THEN RAISE EXCEPTION 'Invalid approved price' USING ERRCODE='23514'; END IF;
 SELECT * INTO s FROM public.provider_services WHERE id=_service_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Service not found' USING ERRCODE='P0002'; END IF;
 UPDATE public.provider_services SET approved_price_cents=_price_cents,price_approved_by=auth.uid(),price_approved_at=now() WHERE id=_service_id;
 UPDATE public.provider_price_requests SET status=CASE WHEN proposed_price_cents=_price_cents THEN 'approved' ELSE 'rejected' END,reviewed_by=auth.uid(),reviewed_at=now() WHERE service_id=_service_id AND status='pending';
 INSERT INTO public.security_audit_events(actor_id,subject_id,action,metadata) VALUES(auth.uid(),s.user_id,'service_price_approved',jsonb_build_object('service_id',_service_id,'previous_cents',s.approved_price_cents,'approved_cents',_price_cents));
END $$;
REVOKE ALL ON FUNCTION public.admin_review_provider_price(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_review_provider_price(uuid,integer) TO authenticated,service_role;

REVOKE INSERT ON public.early_access,public.provider_interest,public.subscribers FROM anon,authenticated;
DROP POLICY "Anyone can join early access with valid details" ON public.early_access;
DROP POLICY "Anyone can join the provider interest list with valid details" ON public.provider_interest;
DROP POLICY "Anyone can subscribe with a valid email" ON public.subscribers;

ALTER POLICY "Providers view documents on jobs they are booked for" ON public.job_documents USING(EXISTS(
 SELECT 1 FROM public.bookings b JOIN public.service_requests j ON j.id=COALESCE(b.service_request_id,b.job_id) AND j.customer_id=b.customer_id
 WHERE j.id=job_documents.job_id AND job_documents.customer_id=j.customer_id AND b.provider_id=auth.uid() AND b.status IN ('pending','confirmed','in_progress','completed')
));
CREATE OR REPLACE FUNCTION public.can_remove_provider_document_file(_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND split_part(_name,'/',1)=auth.uid()::text AND NOT EXISTS(
  SELECT 1 FROM public.provider_documents d WHERE d.storage_path=_name AND d.user_id=auth.uid() AND (d.status<>'pending' OR EXISTS(SELECT 1 FROM public.provider_setup s WHERE s.user_id=d.user_id AND s.state='under_verification'))
 );
$$;
REVOKE ALL ON FUNCTION public.can_remove_provider_document_file(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_remove_provider_document_file(text) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.consume_ai_request(_reservations jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r jsonb; seen integer;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Server only' USING ERRCODE='42501'; END IF;
 IF jsonb_typeof(_reservations)<>'array' OR jsonb_array_length(_reservations) NOT BETWEEN 1 AND 12 THEN RETURN false; END IF;
 FOR r IN SELECT value FROM jsonb_array_elements(_reservations) ORDER BY value->>'key' LOOP
  IF (r->>'key') !~ '^[a-f0-9]{64}$' OR (r->>'limit')::int NOT BETWEEN 1 AND 100000 THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(r->>'key',19));
 END LOOP;
 FOR r IN SELECT value FROM jsonb_array_elements(_reservations) LOOP
  SELECT attempts INTO seen FROM public.launch_rate_limits WHERE key=r->>'key' AND window_start=(r->>'windowStart')::timestamptz;
  IF COALESCE(seen,0)>=(r->>'limit')::int THEN RETURN false; END IF;
 END LOOP;
 FOR r IN SELECT value FROM jsonb_array_elements(_reservations) LOOP
  INSERT INTO public.launch_rate_limits(key,window_start,attempts) VALUES(r->>'key',(r->>'windowStart')::timestamptz,1)
  ON CONFLICT(key) DO UPDATE SET window_start=EXCLUDED.window_start,attempts=CASE WHEN public.launch_rate_limits.window_start=EXCLUDED.window_start THEN public.launch_rate_limits.attempts+1 ELSE 1 END;
 END LOOP;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.consume_ai_request(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_request(jsonb) TO service_role;