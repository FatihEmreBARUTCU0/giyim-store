-- Beden bilgisi sipariş kalemlerinde
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS size text;

-- Varsayılan adres silindiğinde başka adresi varsayılan yap
CREATE OR REPLACE FUNCTION reassign_default_address_on_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.is_default THEN
    UPDATE user_addresses
    SET is_default = true
    WHERE id = (
      SELECT id FROM user_addresses
      WHERE user_id = OLD.user_id AND id <> OLD.id
      ORDER BY created_at DESC
      LIMIT 1
    );
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS user_addresses_reassign_default ON user_addresses;
CREATE TRIGGER user_addresses_reassign_default
  BEFORE DELETE ON user_addresses
  FOR EACH ROW
  EXECUTE FUNCTION reassign_default_address_on_delete();
