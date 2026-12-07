CREATE OR REPLACE FUNCTION public.submit_early_access_entry(_full_name text, _email text, _location text, _city text, _state text, _zip text, _service_interest text, _source text)
RETURNS TABLE(id uuid, created_at timestamptz, is_new boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n text := lower(trim(_email)); dup boolean;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('early_access:' || n));
  SELECT EXISTS (SELECT 1 FROM public.early_access e WHERE e.email_normalized = n AND e.service_interest = _service_interest AND e.location = _location) INTO dup;
  IF dup AND _source <> 'homepage_early_access' THEN
    RETURN QUERY SELECT NULL::uuid, NULL::timestamptz, false; RETURN;
  END IF;
  RETURN QUERY
  INSERT INTO public.early_access(full_name, email, email_normalized, location, city, state, zip, service_interest, source)
  VALUES (_full_name, _email, n, _location, _city, _state, _zip, _service_interest, _source)
  RETURNING early_access.id, early_access.created_at, NOT dup;
END $$;

CREATE OR REPLACE FUNCTION public.submit_subscriber(_email text, _source text, _verified boolean)
RETURNS TABLE(outcome text, subscriber_id uuid, token uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n text := lower(trim(_email)); r record;
BEGIN
  INSERT INTO public.subscribers(email, email_normalized, source) VALUES (n, n, _source)
  ON CONFLICT (email_normalized) DO NOTHING
  RETURNING subscribers.id, subscribers.unsubscribe_token INTO r;
  IF r.id IS NOT NULL THEN RETURN QUERY SELECT 'subscribed'::text, r.id, r.unsubscribe_token; RETURN; END IF;
  IF _verified THEN
    UPDATE public.subscribers s SET status = 'active', consent_at = now(), source = _source
     WHERE s.email_normalized = n AND s.status <> 'active'
     RETURNING s.id, s.unsubscribe_token INTO r;
    IF r.id IS NOT NULL THEN RETURN QUERY SELECT 'resubscribed'::text, r.id, r.unsubscribe_token; RETURN; END IF;
  END IF;
  RETURN QUERY SELECT 'unchanged'::text, NULL::uuid, NULL::uuid;
END $$;

REVOKE ALL ON FUNCTION public.submit_early_access_entry(text,text,text,text,text,text,text,text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_subscriber(text,text,boolean) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_early_access_entry(text,text,text,text,text,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.submit_subscriber(text,text,boolean) TO service_role;