-- bio_masuk.sql — login biometrik (wajah128-D + vektor timbre suara16-dim)
-- Master disimpan di SERVER; kirim descriptor saat login; server yang mencocokkan.
-- Dipakai: gio_masuk_bio (login), gio_simpan_bio (enroll ulang setelah login).

CREATE TABLE IF NOT EXISTS public.gio_bio_master (
  uid        text PRIMARY KEY,
  wajah      jsonb NOT NULL,   -- descriptor128-D (face-api)
  suara      jsonb NOT NULL,   -- vektor timbre16-D
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Jarak euclidean dua jsonb-array (dipakai untuk kandidat)
CREATE OR REPLACE FUNCTION public._gio_jarak(a jsonb, b jsonb)
RETURNS double precision
LANGUAGE sql IMMUTABLE AS $fn$
  SELECT sqrt(GREATEST(0, sum((x - y) * (x - y))))
  FROM (
    SELECT (SELECT array_agg(v::double precision) FROM jsonb_array_elements_text(a) v) AS av,
           (SELECT array_agg(v::double precision) FROM jsonb_array_elements_text(b) v) AS bv
  ) s,
  LATERAL unnest(s.av, s.bv) AS u(x, y);
$fn$;

-- Cosine similarity dua jsonb-array
CREATE OR REPLACE FUNCTION public._gio_cosine(a jsonb, b jsonb)
RETURNS double precision
LANGUAGE sql IMMUTABLE AS $fn$
  SELECT CASE WHEN d = 0 THEN 0 ELSE dot / d END
  FROM (
    SELECT sum(x * y) AS dot, sqrt(sum(x * x)) * sqrt(sum(y * y)) AS d
    FROM (
      SELECT (SELECT array_agg(v::double precision) FROM jsonb_array_elements_text(a) v) AS av,
             (SELECT array_agg(v::double precision) FROM jsonb_array_elements_text(b) v) AS bv
    ) s,
    LATERAL unnest(s.av, s.bv) AS u(x, y)
  ) t;
$fn$;

-- LOGIN BIOMETRIK: cocokkan wajah & suara ke master → terbitkan token.
CREATE OR REPLACE FUNCTION public.gio_masuk_bio(p_wajah jsonb, p_suara jsonb, p_ua text DEFAULT '')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
DECLARE
  v_now TIMESTAMPTZ := clock_timestamp();
  v_m public.gio_bio_master%ROWTYPE;
  v_u public.users%ROWTYPE;
  v_best_uid text := NULL;
  v_best_dist double precision := 1e9;
  v_cos double precision;
  v_token text;
  v_id uuid;
BEGIN
  IF jsonb_array_length(COALESCE(p_wajah, '[]'::jsonb)) <> 128
     OR jsonb_array_length(COALESCE(p_suara, '[]'::jsonb)) <> 16 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Data biometrik tidak lengkap.');
  END IF;

  -- kandidat terbaik: wajah (euclidean) + suara (cosine) wajib sama-sama lolos
  FOR v_m IN SELECT * FROM gio_bio_master LOOP
    DECLARE
      v_dist double precision := public._gio_jarak(p_wajah, v_m.wajah);
    BEGIN
      IF v_dist > 0.62 THEN CONTINUE; END IF;          -- ambang wajah
      v_cos := public._gio_cosine(p_suara, v_m.suara); -- ambang suara
      IF v_cos < 0.55 THEN CONTINUE; END IF;
      IF v_dist < v_best_dist THEN
        v_best_dist := v_dist;
        v_best_uid := v_m.uid;
      END IF;
    END;
  END LOOP;

  IF v_best_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Wajah atau suara tidak cocok dengan master e-KYC.');
  END IF;

  SELECT * INTO v_u FROM users WHERE entity_code = v_best_uid AND is_active;
  IF v_u.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akun tidak aktif.');
  END IF;

  -- cabut sesi lama akun ini (satu sesi aktif), terbitkan token baru
  UPDATE sessions SET status = 'revoked' WHERE user_id = v_u.id AND status = 'active';
  INSERT INTO sessions (user_id, token, refresh_token, status, user_agent, device_info, expires_at)
  VALUES (v_u.id,
          replace(gen_random_uuid()::text, '-', ''),
          replace(gen_random_uuid()::text, '-', ''),
          'active', COALESCE(p_ua, ''), '{"metode":"biometrik"}'::jsonb, v_now + interval '12 hours')
  RETURNING token INTO v_token;

  UPDATE users SET last_login_at = v_now, login_attempts = 0, locked_until = NULL
  WHERE id = v_u.id;

  RETURN jsonb_build_object(
    'ok', true, 'token', v_token,
    'user', jsonb_build_object('id', v_u.id, 'email', v_u.email, 'name', v_u.name,
                               'role', v_u.role, 'entity', v_u.entity_code),
    'cocok', jsonb_build_object('uid', v_best_uid, 'jarakWajah', round(v_best_dist::numeric, 4))
  );
END;
$fn$;

-- ENROLL/PERBARUI master — hanya setelah sesi valid (pemilik menambah perangkat).
CREATE OR REPLACE FUNCTION public.gio_simpan_bio(p_token text, p_wajah jsonb, p_suara jsonb)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
DECLARE
  v_s public.sessions%ROWTYPE;
  v_u public.users%ROWTYPE;
  v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  SELECT * INTO v_s FROM sessions
  WHERE token = p_token AND status = 'active' AND expires_at > v_now LIMIT 1;
  IF v_s.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sesi tidak sah.');
  END IF;
  SELECT * INTO v_u FROM users WHERE id = v_s.user_id AND is_active;
  IF v_u.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akun tidak aktif.');
  END IF;
  IF jsonb_array_length(COALESCE(p_wajah, '[]'::jsonb)) <> 128
     OR jsonb_array_length(COALESCE(p_suara, '[]'::jsonb)) <> 16 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Data biometrik tidak lengkap.');
  END IF;
  INSERT INTO gio_bio_master (uid, wajah, suara, updated_at)
  VALUES (COALESCE(NULLIF(v_u.entity_code, ''), v_u.id::text), p_wajah, p_suara, v_now)
  ON CONFLICT (uid) DO UPDATE SET wajah = EXCLUDED.wajah, suara = EXCLUDED.suara, updated_at = v_now;
  RETURN jsonb_build_object('ok', true, 'uid', v_u.entity_code);
END;
$fn$;

GRANT EXECUTE ON FUNCTION public.gio_masuk_bio(jsonb, jsonb, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gio_simpan_bio(text, jsonb, jsonb) TO anon, authenticated;

-- LOGIN OTP: kode6 digit dari email (kirim via edge gio910-auth /send-otp dengan identifier akun)
-- → server memverifikasi otp_codes → menerbitkan token sesi. Tanpa mengetik email di sisi klien.
CREATE OR REPLACE FUNCTION public.gio_masuk_otp(p_identifier text, p_kode text, p_ua text DEFAULT '')
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
DECLARE
  v_now TIMESTAMPTZ := clock_timestamp();
  v_u public.users%ROWTYPE;
  v_o public.otp_codes%ROWTYPE;
  v_token text;
BEGIN
  IF COALESCE(p_identifier, '') = '' OR COALESCE(p_kode, '') = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akun dan kode OTP wajib diisi.');
  END IF;

  SELECT * INTO v_u FROM public.users
  WHERE is_active AND (
        lower(email) = lower(trim(p_identifier))
     OR entity_code = trim(p_identifier)
     OR id::text = trim(p_identifier))
  LIMIT 1;
  IF v_u.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akun tidak ditemukan atau tidak aktif.');
  END IF;

  SELECT * INTO v_o FROM public.otp_codes
  WHERE lower(email) = lower(v_u.email)
    AND code = trim(p_kode)
    AND status = 'pending'
    AND expires_at > v_now
  ORDER BY created_at DESC
  LIMIT 1;
  IF v_o.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode OTP tidak cocok atau sudah kedaluwarsa.');
  END IF;

  UPDATE public.otp_codes SET status = 'used', used_at = v_now WHERE id = v_o.id;

  UPDATE public.sessions SET status = 'revoked' WHERE user_id = v_u.id AND status = 'active';
  INSERT INTO public.sessions (user_id, token, refresh_token, status, user_agent, device_info, expires_at)
  VALUES (v_u.id,
          replace(gen_random_uuid()::text, '-', ''),
          replace(gen_random_uuid()::text, '-', ''),
          'active', left(COALESCE(p_ua, ''), 300),
          '{"metode":"otp-email"}'::jsonb, v_now + interval '12 hours')
  RETURNING token INTO v_token;

  UPDATE public.users SET last_login_at = v_now, login_attempts = 0, locked_until = NULL
  WHERE id = v_u.id;

  RETURN jsonb_build_object(
    'ok', true, 'token', v_token,
    'user', jsonb_build_object('id', v_u.id, 'email', v_u.email, 'name', v_u.name,
                               'role', v_u.role, 'entity', v_u.entity_code)
  );
END;
$fn$;

GRANT EXECUTE ON FUNCTION public.gio_masuk_otp(text, text, text) TO anon, authenticated;
