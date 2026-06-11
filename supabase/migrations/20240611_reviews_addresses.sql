-- Ürün yorumları ve puanları
CREATE TABLE IF NOT EXISTS product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name text NOT NULL,
  rating smallint NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL CHECK (char_length(trim(comment)) >= 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS product_reviews_product_id_idx ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS product_reviews_user_id_idx ON product_reviews(user_id);

-- Kullanıcı adresleri
CREATE TABLE IF NOT EXISTS user_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(trim(label)) >= 1),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 1),
  phone text NOT NULL CHECK (char_length(trim(phone)) >= 10),
  city text NOT NULL CHECK (char_length(trim(city)) >= 1),
  district text NOT NULL CHECK (char_length(trim(district)) >= 1),
  street_address text NOT NULL CHECK (char_length(trim(street_address)) >= 5),
  postal_code text NOT NULL CHECK (postal_code ~ '^[0-9]{5}$'),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_addresses_user_id_idx ON user_addresses(user_id);

-- Tek varsayılan adres
CREATE OR REPLACE FUNCTION ensure_single_default_address()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE user_addresses
    SET is_default = false
    WHERE user_id = NEW.user_id AND id IS DISTINCT FROM NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_single_default_address ON user_addresses;
CREATE TRIGGER trg_single_default_address
  AFTER INSERT OR UPDATE OF is_default ON user_addresses
  FOR EACH ROW
  WHEN (NEW.is_default)
  EXECUTE FUNCTION ensure_single_default_address();

-- RLS: product_reviews
ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "product_reviews_select_public"
  ON product_reviews FOR SELECT
  USING (true);

CREATE POLICY "product_reviews_insert_own"
  ON product_reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "product_reviews_update_own"
  ON product_reviews FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "product_reviews_delete_own"
  ON product_reviews FOR DELETE
  USING (auth.uid() = user_id);

-- RLS: user_addresses
ALTER TABLE user_addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_addresses_select_own"
  ON user_addresses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_addresses_insert_own"
  ON user_addresses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_addresses_update_own"
  ON user_addresses FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "user_addresses_delete_own"
  ON user_addresses FOR DELETE
  USING (auth.uid() = user_id);
