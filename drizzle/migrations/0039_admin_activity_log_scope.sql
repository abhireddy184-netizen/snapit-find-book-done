CREATE OR REPLACE FUNCTION public.admin_review_provider_document(_id uuid, _status text, _note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner_id uuid; dtype text; prev text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  IF _status NOT IN ('pending','accepted','rejected') THEN RAISE EXCEPTION 'bad status'; END IF;
  SELECT user_id, doc_type, status INTO owner_id, dtype, prev FROM public.provider_documents WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'document not found'; END IF;
  UPDATE public.provider_documents
     SET status = _status, admin_note = NULLIF(left(coalesce(_note,''), 500), ''),
         reviewed_by = CASE WHEN _status = 'pending' THEN NULL ELSE auth.uid() END,
         reviewed_at = CASE WHEN _status = 'pending' THEN NULL ELSE now() END
   WHERE id = _id;
  INSERT INTO public.security_audit_events(actor_id, subject_id, action, metadata)
  VALUES (auth.uid(), owner_id, 'provider_document_review',
          jsonb_build_object('document_id', _id, 'doc_type', dtype, 'from', prev, 'to', _status));
END $$;

CREATE OR REPLACE FUNCTION public.audit_action_is_restricted(_action text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT _action IN ('refund_issued','refund_failed','card_charged','card_charge_failed',
    'admin_invited','admin_invite_cancelled','admin_invite_accepted','staff_role_changed','staff_role_removed','admin_removed')
$$;

DROP POLICY IF EXISTS "Admins read security audit" ON public.security_audit_events;
CREATE POLICY "Admins read audit by permission" ON public.security_audit_events
  FOR SELECT TO authenticated
  USING (public.is_super_admin() OR (public.is_admin() AND NOT public.audit_action_is_restricted(action)));