-- Sipariş erişim token'ı
ALTER TABLE orders ADD COLUMN IF NOT EXISTS access_token text;

-- Atomik stok düşürme
CREATE OR REPLACE FUNCTION decrement_product_stock(
  p_product_id uuid,
  p_quantity int
)
RETURNS boolean
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE products
  SET stock = stock - p_quantity
  WHERE id = p_product_id
    AND stock >= p_quantity;

  RETURN FOUND;
END;
$$;

-- Stok geri yükleme (rollback)
CREATE OR REPLACE FUNCTION increment_product_stock(
  p_product_id uuid,
  p_quantity int
)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE products
  SET stock = stock + p_quantity
  WHERE id = p_product_id;
END;
$$;
