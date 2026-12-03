CREATE TABLE public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  label text NOT NULL DEFAULT 'Home',
  street text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  zip text NOT NULL,
  lat double precision,
  lng double precision,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT customer_addresses_zip_ck CHECK (zip ~ '^\d{5}$'),
  CONSTRAINT customer_addresses_label_ck CHECK (char_length(label) BETWEEN 1 AND 40),
  CONSTRAINT customer_addresses_street_ck CHECK (char_length(street) <= 200 AND char_length(unit) <= 40 AND char_length(city) <= 80 AND char_length(state) <= 2)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_addresses TO authenticated;
GRANT ALL ON public.customer_addresses TO service_role;

ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers read own addresses" ON public.customer_addresses
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Customers add own addresses" ON public.customer_addresses
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Customers edit own addresses" ON public.customer_addresses
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Customers delete own addresses" ON public.customer_addresses
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE UNIQUE INDEX customer_addresses_one_default ON public.customer_addresses (user_id) WHERE is_default;
CREATE INDEX customer_addresses_user_idx ON public.customer_addresses (user_id);

-- Making one address the default clears the previous default for that customer.
CREATE OR REPLACE FUNCTION public.customer_addresses_single_default()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE public.customer_addresses SET is_default = false
     WHERE user_id = NEW.user_id AND id <> NEW.id AND is_default;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER customer_addresses_single_default
  BEFORE INSERT OR UPDATE ON public.customer_addresses
  FOR EACH ROW EXECUTE FUNCTION public.customer_addresses_single_default();
