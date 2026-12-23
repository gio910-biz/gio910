-- auth_sesi.sql — lapis autentikasi server-side GIO910
-- Tabel users/sessions/attendance sudah ada; file ini menambah:
--   gio_masuk  : verifikasi sandi (pgcrypto) + anti-bruteforce + terbitkan token sesi
--   gio_sesi   : validasi token → profil + role (dipakai client saat boot)
--   gio_keluar : cabut sesi
--   gio_hapus_sesi_basi : pembersihan berkala
-- Seed: akun OWN1 (Pemilik) — akun lain diaktifkan Pemilik setelah sandi disetel.

CREATE OR REPLACE FUNCTION public.gio_masuk(p_email text, p_sandi text, p_ua text DEFAULT '')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_u public.users%ROWTYPE;
  v_tok text;
  v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  IF COALESCE(p_email,'') = '' OR COALESCE(p_sandi,'') = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Email dan sandi wajib diisi.');
  END IF;

  SELECT * INTO v_u FROM public.users
  WHERE lower(email) = lower(trim(p_email))
  LIMIT 1;

  IF v_u.id IS NULL THEN
    -- pesan sama untuk email tak dikenal & sandi salah (hindari enumerasi akun)
    RETURN jsonb_build_object('ok', false, 'error', 'Email atau sandi tidak sesuai.');
  END IF;

  IF v_u.locked_until IS NOT NULL AND v_u.locked_until > v_now THEN
    RETURN jsonb_build_object('ok', false, 'error',
      'Akun terkunci sementara karena terlalu banyak percobaan gagal. Coba lagi nanti.');
  END IF;

  IF NOT COALESCE(v_u.is_active, false) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akun belum diaktifkan oleh Pemilik.');
  END IF;

  IF v_u.password_hash IS NULL OR v_u.password_hash <> crypt(p_sandi, v_u.password_hash) THEN
    UPDATE public.users SET
      login_attempts = COALESCE(login_attempts, 0) + 1,
      locked_until = CASE WHEN COALESCE(login_attempts, 0) + 1 >= 5
                          THEN v_now + interval '15 minutes'
                          ELSE locked_until END
    WHERE id = v_u.id;
    RETURN jsonb_build_object('ok', false, 'error', 'Email atau sandi tidak sesuai.');
  END IF;

  -- sukses: reset hitungan, cabut sesi lama akun ini, terbitkan token baru
  UPDATE public.users
  SET login_attempts = 0, locked_until = NULL, last_login_at = v_now
  WHERE id = v_u.id;

  UPDATE public.sessions SET status = 'expired'
  WHERE user_id = v_u.id AND status = 'active' AND expires_at <= v_now;

  v_tok := encode(gen_random_bytes(32), 'hex');
  INSERT INTO public.sessions (user_id, token, refresh_token, status, ip_address, user_agent, device_info, expires_at)
  VALUES (v_u.id, v_tok, encode(gen_random_bytes(32), 'hex'), 'active',
          COALESCE(current_setting('request.headers', true)::json->>'x-forwarded-for', NULL),
          left(COALESCE(p_ua,''), 300),
          jsonb_build_object('ua', left(COALESCE(p_ua,''), 300)),
          v_now + interval '8 hours');

  RETURN jsonb_build_object(
    'ok', true,
    'token', v_tok,
    'berlaku', (v_now + interval '8 hours')::text,
    'user', jsonb_build_object(
      'id', v_u.id, 'email', v_u.email, 'name', v_u.name,
      'role', v_u.role, 'entity', v_u.entity_code
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.gio_sesi(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_u public.users%ROWTYPE;
  v_s public.sessions%ROWTYPE;
  v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  IF COALESCE(p_token,'') = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Token kosong.');
  END IF;

  SELECT * INTO v_s FROM public.sessions
  WHERE token = p_token AND status = 'active' AND expires_at > v_now
  LIMIT 1;

  IF v_s.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Sesi tidak sah atau kedaluwarsa.');
  END IF;

  SELECT * INTO v_u FROM public.users WHERE id = v_s.user_id AND is_active;
  IF v_u.id IS NULL THEN
    UPDATE public.sessions SET status = 'revoked' WHERE id = v_s.id;
    RETURN jsonb_build_object('ok', false, 'error', 'Akun tidak aktif.');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'user', jsonb_build_object(
      'id', v_u.id, 'email', v_u.email, 'name', v_u.name,
      'role', v_u.role, 'entity', v_u.entity_code
    ),
    'berlaku', v_s.expires_at::text
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.gio_keluar(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.sessions
  SET status = 'revoked'
  WHERE token = COALESCE(p_token,'') AND status = 'active';
  RETURN jsonb_build_object('ok', true);
END;
$function$;

-- Pembersihan sesi basi (bisa dipanggil cron/manual)
CREATE OR REPLACE FUNCTION public.gio_hapus_sesi_basi()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE v_n int;
BEGIN
  DELETE FROM public.sessions WHERE expires_at < clock_timestamp() - interval '7 days';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  UPDATE public.sessions SET status = 'expired'
  WHERE status = 'active' AND expires_at <= clock_timestamp();
  RETURN jsonb_build_object('ok', true, 'dihapus', v_n);
END;
$function$;

-- ── Seed akun Pemilik ────────────────────────────────────────────────
-- Email resmi pemilik sesuai data ekosistem; sandi = GIO910#Pemilik2026 (ganti setelah login).
INSERT INTO public.users (email, name, phone, password_hash, role, is_active, is_verified, entity_code, needs_onboarding)
VALUES (
  'slametsugiono.studio@gmail.com',
  'Slamet Sugiono',
  '+6285195516910',
  extensions.crypt('GIO910#Pemilik2026', extensions.gen_salt('bf', 12)),
  'Pemilik'::user_role,
  true, true, 'OWN1', false
)
ON CONFLICT DO NOTHING;

-- Akun lain belum aktif (belum ada baris = tidak bisa masuk).
-- Aktivasi menyusul: INSERT users ... crypt('<sandi>'), is_active=true oleh Pemilik.

-- ── Hak akses RPC untuk klien publik (anon) ─────────────────────────
REVOKE EXECUTE ON FUNCTION public.gio_masuk(text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.gio_sesi(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.gio_keluar(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gio_masuk(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gio_sesi(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gio_keluar(text) TO anon, authenticated;
