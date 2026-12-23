-- job_desk.sql — job desk + tier di SERVER (sumber tunggal hak akses web)
-- Dibaca oleh gio_sesi → client menutup rute yang tidak berhak (tier DAN job desk).
-- Seed:47 anggota dari ekosistem-lengkap (jabatan/unit/tier/akses modul17).

CREATE TABLE IF NOT EXISTS public.gio_job_desk (
  orang_id   text PRIMARY KEY,
  jabatan    text NOT NULL,
  unit       text,
  tier       text NOT NULL,
  akses      text[] NOT NULL DEFAULT '{}',
  is_active  boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.gio_job_desk (orang_id, jabatan, unit, tier, akses) VALUES
  ('OWN1', 'Komisaris Utama', 'KOM · Dewan Komisaris', 'Pemilik', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('KOM2', 'Komisaris', 'KOM · Dewan Komisaris', 'Manajemen', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('KOM3', 'Komisaris Independen', 'KOM · Dewan Komisaris', 'Manajemen', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('KA1', 'Komite Audit - Keuangan', 'KA · Komite Audit', 'Pengawas', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('KA2', 'Komite Audit - Operasional', 'KA · Komite Audit', 'Pengawas', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('CLEVEL1', 'CEO', 'CEO · Chief Executive Officer', 'Manajemen', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('SKAI1', 'VP Audit Internal', 'SKAI · Satuan Audit Internal', 'Auditor', ARRAY['absen','kom','surat','laporan','rapat','log','cuti','kalender','arsip','tugas','pengumuman']::text[]),
  ('SKAI2', 'Direktur Audit Keuangan', 'SKAI · Satuan Audit Internal', 'Auditor', ARRAY['absen','kom','surat','laporan','rapat','log','cuti','kalender','arsip','tugas','pengumuman']::text[]),
  ('SKAI3', 'Direktur Audit Operasional', 'SKAI · Satuan Audit Internal', 'Auditor', ARRAY['absen','kom','surat','laporan','rapat','log','cuti','kalender','arsip','tugas','pengumuman']::text[]),
  ('SKRE', 'Asisten CEO & Dirjen Kesekretariatan', 'CEO · Asisten CEO & Kesekretariatan', 'Manajemen', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('KEP1', 'VP Kepatuhan & Risiko', 'RSK · VP Kepatuhan & Risiko', 'Manajemen', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('CLEVEL2', 'CFO', 'CFO · Chief Financial Officer', 'Manajemen', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('DIR-AK', 'Direktur Akuntansi & Pelaporan Keuangan', 'DIR-AK · Akuntansi & Pelaporan', 'Direktur', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('CLEVEL3', 'COO', 'COO · Chief Operating Officer', 'Manajemen', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('DIR-EKO', 'Direktur Bisnis & Komersial', 'DIR-BISNIS · Bisnis & Komersial', 'Direktur', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('DIR-SDM', 'Direktur HRD & PR', 'DIR-HRD · HRD & Hubungan Masyarakat', 'Direktur', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('DIR-PEM', 'Direktur Pemasaran & Pengembangan Usaha', 'DIR-PEM · Pemasaran & Usaha', 'Direktur', ARRAY['absen','kom','surat','laporan','proyek','rapat','log','cuti','kalender','arsip','polling','tugas','tiket','ttd','pengumuman']::text[]),
  ('AG-01', 'Agen AI Holding (A1 — menyiapkan & mengarahkan)', 'CEO · CEO & Kesekretariatan (5 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-02', 'Agen AI Holding (A1 — draft untuk ditinjau)', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-03', 'Agen AI Holding (A1 — menyiapkan)', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-04', 'Agen AI Holding (A0 — saran saja)', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-05', 'Agen AI Holding (A2 — eksekusi terbatas (alert))', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-06', 'Agen AI Holding (A1 — menyiapkan)', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-07', 'Agen AI Holding (A2 — eksekusi terbatas (penugasan))', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-08', 'Agen AI Holding (A1 — menyiapkan)', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-09', 'Agen AI Holding (A1 — menyiapkan)', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-10', 'Agen AI Holding (A2 — monitoring & alert)', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-11', 'Agen AI Holding (A1 — menyiapkan)', 'EKO · Ekosistem Bisnis & 6 Anak Usaha (10 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-12', 'Agen AI Holding (A2 — eksekusi terbatas (penyusunan))', 'KEU · Keuangan, Pajak & Akuntansi (2 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-13', 'Agen AI Holding (A2 — eksekusi terbatas (register))', 'RSK · Pengendalian Risiko & Kepatuhan (1 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-14', 'Agen AI Holding (A2 — eksekusi terbatas (pencatatan))', 'KEU · Keuangan, Pajak & Akuntansi (2 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-15', 'Agen AI Holding (A1 — menyiapkan)', 'CEO · CEO & Kesekretariatan (5 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-16', 'Agen AI Holding (A1 — menyiapkan)', 'CEO · CEO & Kesekretariatan (5 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-17', 'Agen AI Holding (A1 — draft)', 'CEO · CEO & Kesekretariatan (5 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-18', 'Agen AI Holding (A2 — eksekusi terbatas (orkestrasi))', 'CEO · CEO & Kesekretariatan (5 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-19', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-20', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-21', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-22', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-23', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-24', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-25', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-26', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-27', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-28', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-29', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[]),
  ('AG-30', 'Agen AI Holding (A2 — menyiapkan, memantau, dan menyarankan)', 'AIH · Ruang AI Holding · Ekosistem & Monitoring (12 Agen AI)', 'Agen AI', ARRAY['kom','laporan','log','arsip','tugas']::text[])
ON CONFLICT (orang_id) DO UPDATE SET
  jabatan = EXCLUDED.jabatan,
  unit = EXCLUDED.unit,
  tier = EXCLUDED.tier,
  akses = EXCLUDED.akses,
  updated_at = now();

-- Hak kembali bersama sesi: tier + job desk + akses modul (kosong = tertutup)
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
  v_j public.gio_job_desk%ROWTYPE;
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

  SELECT * INTO v_j FROM public.gio_job_desk
  WHERE orang_id = COALESCE(v_u.entity_code, '') AND is_active;

  RETURN jsonb_build_object(
    'ok', true,
    'user', jsonb_build_object(
      'id', v_u.id, 'email', v_u.email, 'name', v_u.name,
      'role', v_u.role, 'entity', v_u.entity_code
    ),
    'hak', CASE WHEN v_j.orang_id IS NULL THEN
      jsonb_build_object('tier','', 'jabatan','', 'unit','', 'akses','[]'::jsonb)
    ELSE
      jsonb_build_object('tier', v_j.tier, 'jabatan', v_j.jabatan, 'unit', v_j.unit,
                         'akses', to_jsonb(v_j.akses))
    END,
    'berlaku', v_s.expires_at::text
  );
END;
$function$;
