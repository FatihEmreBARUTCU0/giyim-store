-- Kupon kullanım takibi
CREATE TABLE IF NOT EXISTS coupon_usages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coupon_code text NOT NULL,
  used_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS coupon_usages_user_coupon_idx
  ON coupon_usages(user_id, coupon_code);

ALTER TABLE coupon_usages ENABLE ROW LEVEL SECURITY;

-- Dağıtık rate limiting (serverless uyumlu)
CREATE TABLE IF NOT EXISTS rate_limits (
  identifier text PRIMARY KEY,
  count int NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION check_rate_limit(
  p_key text,
  p_max_requests int,
  p_window_seconds int
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_entry rate_limits%ROWTYPE;
  v_window_end timestamptz;
BEGIN
  INSERT INTO rate_limits (identifier, count, window_start)
  VALUES (p_key, 1, v_now)
  ON CONFLICT (identifier) DO UPDATE
  SET
    count = CASE
      WHEN rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
        THEN 1
      ELSE rate_limits.count + 1
    END,
    window_start = CASE
      WHEN rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
        THEN v_now
      ELSE rate_limits.window_start
    END
  RETURNING * INTO v_entry;

  v_window_end := v_entry.window_start + make_interval(secs => p_window_seconds);

  IF v_entry.count > p_max_requests THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'retry_after_seconds', GREATEST(1, EXTRACT(EPOCH FROM (v_window_end - v_now))::int)
    );
  END IF;

  RETURN jsonb_build_object('allowed', true);
END;
$$;
