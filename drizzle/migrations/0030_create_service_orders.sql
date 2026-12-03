CREATE TABLE public.service_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE DEFAULT ('GP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  customer_id uuid NOT NULL,
  category_slug text NOT NULL,
  service_slug text NOT NULL,
  service_name text NOT NULL,
  package text NOT NULL CHECK (package IN ('small', 'standard', 'large')),
  package_label text NOT NULL,
  subtotal_cents integer NOT NULL CHECK (subtotal_cents > 0),
  service_fee_cents integer NOT NULL CHECK (service_fee_cents >= 0),
  total_cents integer NOT NULL CHECK (total_cents > 0),
  currency text NOT NULL DEFAULT 'usd',
  service_address text NOT NULL,
  service_zip text NOT NULL CHECK (service_zip ~ '^\d{5}$'),
  service_timezone text NOT NULL,
  preferred_date date NOT NULL,
  preferred_window text NOT NULL CHECK (preferred_window IN ('morning', 'afternoon', 'evening')),
  details text,
  contact_phone text,
  status text NOT NULL DEFAULT 'awaiting_payment' CHECK (status IN ('awaiting_payment', 'placed', 'matched', 'scheduled', 'completed', 'cancelled')),
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'method_saved', 'captured', 'refunded', 'canceled')),
  stripe_setup_intent_id text,
  payment_method_id text,
  matched_provider_id uuid,
  booking_id uuid,
  idempotency_key text NOT NULL,
  placed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, idempotency_key)
);

CREATE INDEX service_orders_customer_idx ON public.service_orders (customer_id, created_at DESC);
CREATE INDEX service_orders_status_idx ON public.service_orders (status, created_at DESC);

GRANT SELECT ON public.service_orders TO authenticated;
GRANT ALL ON public.service_orders TO service_role;

ALTER TABLE public.service_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers view own orders" ON public.service_orders
  FOR SELECT TO authenticated USING (auth.uid() = customer_id);
CREATE POLICY "Admins view all orders" ON public.service_orders
  FOR SELECT TO authenticated USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.touch_service_orders_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER service_orders_touch_updated_at
  BEFORE UPDATE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_service_orders_updated_at();