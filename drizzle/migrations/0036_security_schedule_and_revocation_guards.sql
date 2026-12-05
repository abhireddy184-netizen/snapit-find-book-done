CREATE OR REPLACE FUNCTION public.provider_busy_intervals(_provider_id uuid,_from timestamptz,_to timestamptz)
RETURNS TABLE(starts_at timestamptz,ends_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT (auth.role()='service_role' OR auth.uid()=_provider_id OR public.is_admin()) THEN RAISE EXCEPTION 'Schedule access denied' USING ERRCODE='42501'; END IF;
 IF _to<=_from OR _to-_from>interval '46 days' THEN RAISE EXCEPTION 'Invalid schedule window' USING ERRCODE='22023'; END IF;
 RETURN QUERY SELECT b.start_at,b.end_at+make_interval(mins=>b.buffer_minutes) FROM public.bookings b WHERE b.provider_id=_provider_id AND b.status IN ('pending','confirmed','in_progress') AND b.start_at<_to AND b.end_at+make_interval(mins=>b.buffer_minutes)>_from
 UNION ALL SELECT t.starts_at,t.ends_at FROM public.provider_time_off t WHERE t.provider_id=_provider_id AND t.starts_at<_to AND t.ends_at>_from;
END $$;
REVOKE ALL ON FUNCTION public.provider_busy_intervals(uuid,timestamptz,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.provider_busy_intervals(uuid,timestamptz,timestamptz) TO authenticated,service_role;

ALTER POLICY "Providers view jobs they are booked for" ON public.service_requests USING(EXISTS(SELECT 1 FROM public.bookings b WHERE COALESCE(b.service_request_id,b.job_id)=service_requests.id AND b.customer_id=service_requests.customer_id AND b.provider_id=auth.uid() AND b.status IN ('pending','confirmed','in_progress','completed')));
ALTER POLICY "Providers update jobs they are booked for" ON public.service_requests USING(EXISTS(SELECT 1 FROM public.bookings b WHERE COALESCE(b.service_request_id,b.job_id)=service_requests.id AND b.customer_id=service_requests.customer_id AND b.provider_id=auth.uid() AND b.status IN ('confirmed','in_progress','completed'))) WITH CHECK(EXISTS(SELECT 1 FROM public.bookings b WHERE COALESCE(b.service_request_id,b.job_id)=service_requests.id AND b.customer_id=service_requests.customer_id AND b.provider_id=auth.uid() AND b.status IN ('confirmed','in_progress','completed')));
CREATE POLICY "Admins privately read payout setup" ON public.provider_payout_accounts FOR SELECT TO authenticated USING(public.is_admin());

CREATE OR REPLACE FUNCTION public.admin_reject_provider_price(_service_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE owner_id uuid;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admins only' USING ERRCODE='42501'; END IF;
 SELECT user_id INTO owner_id FROM public.provider_services WHERE id=_service_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Service not found' USING ERRCODE='P0002'; END IF;
 UPDATE public.provider_price_requests SET status='rejected',reviewed_by=auth.uid(),reviewed_at=now() WHERE service_id=_service_id AND status='pending';
 INSERT INTO public.security_audit_events(actor_id,subject_id,action,metadata) VALUES(auth.uid(),owner_id,'service_price_rejected',jsonb_build_object('service_id',_service_id));
END $$;
REVOKE ALL ON FUNCTION public.admin_reject_provider_price(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_reject_provider_price(uuid) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.audit_staff_role_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='DELETE' THEN
  INSERT INTO public.security_audit_events(actor_id,subject_id,action,metadata) VALUES(auth.uid(),OLD.user_id,'staff_role_removed',jsonb_build_object('role',OLD.role)); RETURN OLD;
 ELSE
  INSERT INTO public.security_audit_events(actor_id,subject_id,action,metadata) VALUES(auth.uid(),NEW.user_id,'staff_role_changed',jsonb_build_object('role',NEW.role)); RETURN NEW;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.audit_staff_role_change() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.audit_staff_role_change() TO service_role;
CREATE TRIGGER staff_role_audit AFTER INSERT OR UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.audit_staff_role_change();