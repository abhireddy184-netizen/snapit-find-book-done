ALTER TABLE public.admin_invitations
  ADD COLUMN IF NOT EXISTS email_status text NOT NULL DEFAULT 'not_sent',
  ADD COLUMN IF NOT EXISTS email_last_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_send_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS email_last_error text;
ALTER TABLE public.admin_invitations ADD CONSTRAINT admin_invitations_email_status_chk
  CHECK (email_status IN ('not_sent','sending','sent','failed','suppressed'));

CREATE OR REPLACE FUNCTION public.super_admin_invite_admin(_email text, _name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e text := lower(trim(_email)); new_id uuid;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can invite admins' USING ERRCODE = '42501'; END IF;
  IF e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(e) > 254 THEN RAISE EXCEPTION 'Enter a valid email address'; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id WHERE r.role='admin' AND lower(u.email)=e) THEN
    RAISE EXCEPTION 'This person is already an admin';
  END IF;
  IF EXISTS (SELECT 1 FROM public.admin_invitations WHERE email_normalized = e AND accepted_at IS NULL AND revoked_at IS NULL) THEN
    RAISE EXCEPTION 'An invitation is already pending for this email. Use Resend instead.';
  END IF;
  INSERT INTO public.admin_invitations(email_normalized, display_name, invited_by)
  VALUES (e, nullif(left(trim(coalesce(_name,'')),120),''), auth.uid()) RETURNING id INTO new_id;
  INSERT INTO public.security_audit_events(actor_id, subject_id, action, metadata)
  VALUES (auth.uid(), NULL, 'admin_invited', jsonb_build_object('email', e, 'title', 'Operations Admin'));
  RETURN new_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.super_admin_invite_admin(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_invite_admin(text, text) TO authenticated, service_role;