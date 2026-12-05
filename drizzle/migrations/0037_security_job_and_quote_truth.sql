CREATE OR REPLACE FUNCTION public.guard_job_verification_truth()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role()='service_role' THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.status NOT IN ('diagnosed','pending_match') OR NEW.verification_status<>'not_started' OR NEW.verified_at IS NOT NULL OR NEW.completed_at IS NOT NULL OR COALESCE(NEW.verification_note,'')<>'' THEN
   RAISE EXCEPTION 'New jobs cannot claim completion or verification' USING ERRCODE='42501';
  END IF;
 ELSIF auth.uid()=OLD.customer_id THEN
  IF NEW.status='completed' AND OLD.status<>'completed' THEN RAISE EXCEPTION 'Completion is recorded by GetPros' USING ERRCODE='42501'; END IF;
  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status OR NEW.verification_note IS DISTINCT FROM OLD.verification_note OR NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
   IF NOT (NEW.after_image_path IS DISTINCT FROM OLD.after_image_path AND NEW.verification_status='not_started' AND NEW.verified_at IS NOT DISTINCT FROM OLD.verified_at AND NEW.verification_note IS NOT DISTINCT FROM OLD.verification_note) THEN
    RAISE EXCEPTION 'Verification results are recorded by GetPros' USING ERRCODE='42501';
   END IF;
  END IF;
  IF NEW.status='needs_verification' AND OLD.status NOT IN ('booked','in_progress','needs_verification','completed') THEN RAISE EXCEPTION 'The job is not ready for work verification' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_job_verification_truth() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guard_job_verification_truth() TO service_role;
CREATE TRIGGER jobs_verification_truth BEFORE INSERT OR UPDATE ON public.service_requests FOR EACH ROW EXECUTE FUNCTION public.guard_job_verification_truth();

CREATE OR REPLACE FUNCTION public.guard_provider_quote_decision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role()='service_role' THEN RETURN NEW; END IF;
 IF TG_OP='INSERT' THEN
  IF NEW.status<>'pending' THEN RAISE EXCEPTION 'New quotes must await the customer decision' USING ERRCODE='42501'; END IF;
 ELSIF auth.uid()=OLD.provider_id AND NEW.status IS DISTINCT FROM OLD.status THEN
  IF NOT (OLD.status='pending' AND NEW.status='withdrawn') THEN RAISE EXCEPTION 'Only customers can accept or decline quotes' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_provider_quote_decision() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guard_provider_quote_decision() TO service_role;
CREATE TRIGGER provider_quote_decision BEFORE INSERT OR UPDATE ON public.provider_quotes FOR EACH ROW EXECUTE FUNCTION public.guard_provider_quote_decision();