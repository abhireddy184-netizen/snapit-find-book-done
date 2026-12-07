CREATE TABLE public.super_admins (
  user_id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.super_admins TO authenticated;
GRANT ALL ON public.super_admins TO service_role;
ALTER TABLE public.super_admins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Self reads super admin row" ON public.super_admins FOR SELECT TO authenticated USING (user_id = auth.uid());

INSERT INTO public.super_admins(user_id)
SELECT ur.user_id FROM public.user_roles ur JOIN auth.users u ON u.id = ur.user_id
WHERE ur.role = 'admin' AND lower(u.email) = 'abhireddy184@gmail.com'
ON CONFLICT DO NOTHING;

CREATE TABLE public.admin_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_normalized text NOT NULL,
  display_name text,
  title text NOT NULL DEFAULT 'Operations Admin',
  invited_by uuid NOT NULL,
  accepted_user_id uuid,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX admin_invitations_one_open ON public.admin_invitations(email_normalized) WHERE accepted_at IS NULL AND revoked_at IS NULL;
GRANT SELECT ON public.admin_invitations TO authenticated;
GRANT ALL ON public.admin_invitations TO service_role;
ALTER TABLE public.admin_invitations ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.super_admins s JOIN public.user_roles r ON r.user_id = s.user_id AND r.role = 'admin' WHERE s.user_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role;

CREATE POLICY "Super admin reads invitations" ON public.admin_invitations FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE OR REPLACE FUNCTION public.super_admin_invite_admin(_email text, _name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e text := lower(trim(_email)); new_id uuid;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can invite admins' USING ERRCODE = '42501'; END IF;
  IF e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(e) > 254 THEN RAISE EXCEPTION 'Enter a valid email address'; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id WHERE r.role='admin' AND lower(u.email)=e) THEN
    RAISE EXCEPTION 'This person is already an admin';
  END IF;
  UPDATE public.admin_invitations SET revoked_at = now() WHERE email_normalized = e AND accepted_at IS NULL AND revoked_at IS NULL;
  INSERT INTO public.admin_invitations(email_normalized, display_name, invited_by)
  VALUES (e, nullif(left(trim(coalesce(_name,'')),120),''), auth.uid()) RETURNING id INTO new_id;
  INSERT INTO public.security_audit_events(actor_id, subject_id, action, metadata)
  VALUES (auth.uid(), NULL, 'admin_invited', jsonb_build_object('email', e, 'title', 'Operations Admin'));
  RETURN new_id;
END $$;

CREATE OR REPLACE FUNCTION public.super_admin_revoke_invitation(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e text;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can manage admins' USING ERRCODE = '42501'; END IF;
  UPDATE public.admin_invitations SET revoked_at = now() WHERE id = _id AND accepted_at IS NULL AND revoked_at IS NULL RETURNING email_normalized INTO e;
  IF e IS NOT NULL THEN
    INSERT INTO public.security_audit_events(actor_id, subject_id, action, metadata) VALUES (auth.uid(), NULL, 'admin_invite_cancelled', jsonb_build_object('email', e));
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.super_admin_remove_admin(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can manage admins' USING ERRCODE = '42501'; END IF;
  IF EXISTS (SELECT 1 FROM public.super_admins WHERE user_id = _user_id) THEN RAISE EXCEPTION 'The Super Admin cannot be removed'; END IF;
  DELETE FROM public.user_roles WHERE user_id = _user_id AND role = 'admin';
END $$;

CREATE OR REPLACE FUNCTION public.super_admin_list_admins()
RETURNS TABLE(user_id uuid, email text, full_name text, is_super boolean, since timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can manage admins' USING ERRCODE = '42501'; END IF;
  RETURN QUERY SELECT r.user_id, u.email::text, p.full_name, EXISTS(SELECT 1 FROM public.super_admins s WHERE s.user_id=r.user_id), r.created_at
  FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE r.role = 'admin' ORDER BY r.created_at;
END $$;

CREATE OR REPLACE FUNCTION public.claim_admin_invitation()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); e text; inv uuid;
BEGIN
  IF uid IS NULL THEN RETURN false; END IF;
  SELECT lower(email) INTO e FROM auth.users WHERE id = uid AND email_confirmed_at IS NOT NULL;
  IF e IS NULL THEN RETURN false; END IF;
  SELECT id INTO inv FROM public.admin_invitations WHERE email_normalized = e AND accepted_at IS NULL AND revoked_at IS NULL FOR UPDATE;
  IF inv IS NULL THEN RETURN false; END IF;
  INSERT INTO public.user_roles(user_id, role) VALUES (uid, 'admin') ON CONFLICT DO NOTHING;
  UPDATE public.admin_invitations SET accepted_at = now(), accepted_user_id = uid WHERE id = inv;
  INSERT INTO public.security_audit_events(actor_id, subject_id, action, metadata) VALUES (uid, uid, 'admin_invite_accepted', jsonb_build_object('email', e));
  RETURN true;
END $$;

REVOKE EXECUTE ON FUNCTION public.super_admin_invite_admin(text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.super_admin_revoke_invitation(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.super_admin_remove_admin(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.super_admin_list_admins() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.claim_admin_invitation() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.super_admin_invite_admin(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.super_admin_revoke_invitation(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.super_admin_remove_admin(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.super_admin_list_admins() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_admin_invitation() TO authenticated, service_role;