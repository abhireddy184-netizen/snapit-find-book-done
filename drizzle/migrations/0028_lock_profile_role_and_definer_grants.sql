-- Users may only upgrade customer -> provider on their own profile; never downgrade,
-- and provider_since is always server-stamped. Service role (server code) is exempt.
CREATE OR REPLACE FUNCTION public.guard_profile_role_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() = 'service_role' THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.provider_since := CASE WHEN NEW.is_provider OR NEW.role = 'provider' THEN now() ELSE NULL END;
    RETURN NEW;
  END IF;
  IF OLD.role = 'provider' AND NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Role cannot be changed back' USING ERRCODE = '42501';
  END IF;
  IF OLD.is_provider AND NOT COALESCE(NEW.is_provider, false) THEN
    RAISE EXCEPTION 'Provider status cannot be removed' USING ERRCODE = '42501';
  END IF;
  IF NEW.is_provider AND NOT OLD.is_provider THEN
    NEW.provider_since := now();
  ELSE
    NEW.provider_since := OLD.provider_since;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS profiles_guard_role_change ON public.profiles;
CREATE TRIGGER profiles_guard_role_change
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role_change();

REVOKE ALL ON FUNCTION public.guard_profile_role_change() FROM PUBLIC, anon, authenticated;

-- Trigger/helper SECURITY DEFINER functions should not be callable by anonymous users.
REVOKE EXECUTE ON FUNCTION public.enforce_booking_payout_ready() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.initialize_unified_pro_setup() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_remove_provider_document_file(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_remove_provider_document_file(text) TO authenticated, service_role;