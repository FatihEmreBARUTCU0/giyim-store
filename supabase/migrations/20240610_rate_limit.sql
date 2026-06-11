CREATE TABLE IF NOT EXISTS rate_limit_entries (
  key text PRIMARY KEY,
  count int NOT NULL DEFAULT 0,
  reset_at timestamptz NOT NULL
);

ALTER TABLE rate_limit_entries ENABLE ROW LEVEL SECURITY;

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
  v_entry rate_limit_entries%ROWTYPE;
  v_reset_at timestamptz;
BEGIN
  v_reset_at := v_now + make_interval(secs => p_window_seconds);

  INSERT INTO rate_limit_entries (key, count, reset_at)
  VALUES (p_key, 1, v_reset_at)
  ON CONFLICT (key) DO UPDATE
  SET
    count = CASE
      WHEN rate_limit_entries.reset_at <= v_now THEN 1
      ELSE rate_limit_entries.count + 1
    END,
    reset_at = CASE
      WHEN rate_limit_entries.reset_at <= v_now THEN v_reset_at
      ELSE rate_limit_entries.reset_at
    END
  RETURNING * INTO v_entry;

  IF v_entry.count > p_max_requests THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'retry_after_seconds', GREATEST(1, EXTRACT(EPOCH FROM (v_entry.reset_at - v_now))::int)
    );
  END IF;

  RETURN jsonb_build_object('allowed', true);
END;
$$;
