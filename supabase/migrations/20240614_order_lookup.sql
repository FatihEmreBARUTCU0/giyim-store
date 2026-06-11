-- Misafir sipariş sorgulama (sipariş no + e-posta)
CREATE OR REPLACE FUNCTION lookup_guest_order(
  p_order_number text,
  p_email text
)
RETURNS TABLE (
  order_id uuid,
  access_token text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_clean text;
  v_email text;
BEGIN
  v_order_clean := REGEXP_REPLACE(TRIM(COALESCE(p_order_number, '')), '^#', '', 'i');
  v_order_clean := REGEXP_REPLACE(v_order_clean, '[\s-]', '', 'g');
  v_email := LOWER(TRIM(COALESCE(p_email, '')));

  IF LENGTH(v_order_clean) < 8 OR v_email = '' THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT o.id, o.access_token
  FROM orders o
  WHERE o.status IN (
      'paid', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'
    )
    AND o.access_token IS NOT NULL
    AND LOWER(o.customer_email) = v_email
    AND (
      LOWER(REPLACE(o.id::text, '-', '')) = LOWER(v_order_clean)
      OR UPPER(SUBSTRING(REPLACE(o.id::text, '-', '') FROM 1 FOR 8)) = UPPER(v_order_clean)
    )
  LIMIT 1;
END;
$$;
