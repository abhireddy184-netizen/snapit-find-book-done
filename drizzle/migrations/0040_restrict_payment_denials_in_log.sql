CREATE OR REPLACE FUNCTION public.audit_action_is_restricted(_action text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT _action IN ('refund_issued','refund_failed','card_charged','card_charge_failed','payment_action_denied',
    'admin_invited','admin_invite_cancelled','admin_invite_accepted','staff_role_changed','staff_role_removed','admin_removed')
$$;