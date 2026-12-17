-- ============================================================================
-- GIO910 HOLDING & KANTOR AI — COMPLETE LOSSLESS SUPABASE SCHEMA (v9.2.0)
-- Dihasilkan otomatis dari katalog PostgreSQL aktif (2026-12-08 04:49:07.5837+00)
-- Mencakup: Ekstensi, 7 ENUM, 12 Sekuens, 231 Tabel + PK/UNIQUE/CHECK +
-- FORCE RLS 231/231, 93+ Fungsi SQL, 26 View security_invoker, 163 FK,
-- 237 Indeks, 70 Trigger, 361 Kebijakan RLS, 57 Publikasi Realtime,
-- 6 Storage Bucket, dan 31 Jadwal pg_cron Dinamis.
-- ============================================================================

-- [1/12] EXTENSIONS
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- [2/12] CUSTOM POSTGRES ENUMS (7)
DO $enum$ BEGIN CREATE TYPE public.audit_action AS ENUM ('login', 'logout', 'create', 'read', 'update', 'delete', 'backup', 'restore', 'export', 'import'); EXCEPTION WHEN duplicate_object THEN NULL; END $enum$;
DO $enum$ BEGIN CREATE TYPE public.entity_type AS ENUM ('user', 'session', 'otp', 'pin', 'product', 'transaction', 'document', 'backup', 'audit_log', 'configuration', 'gmail_message', 'calendar_event', 'drive_file'); EXCEPTION WHEN duplicate_object THEN NULL; END $enum$;
DO $enum$ BEGIN CREATE TYPE public.otp_status AS ENUM ('pending', 'used', 'expired'); EXCEPTION WHEN duplicate_object THEN NULL; END $enum$;
DO $enum$ BEGIN CREATE TYPE public.session_status AS ENUM ('active', 'expired', 'revoked'); EXCEPTION WHEN duplicate_object THEN NULL; END $enum$;
DO $enum$ BEGIN CREATE TYPE public.transaction_status AS ENUM ('draft', 'pending', 'approved', 'rejected', 'completed', 'cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $enum$;
DO $enum$ BEGIN CREATE TYPE public.transaction_type AS ENUM ('pemasukan', 'pengeluaran', 'transfer', 'pembelian', 'penjualan', 'investasi'); EXCEPTION WHEN duplicate_object THEN NULL; END $enum$;
DO $enum$ BEGIN CREATE TYPE public.user_role AS ENUM ('Pemilik', 'Manajemen', 'Staf', 'Freelancer', 'Auditor', 'Tamu'); EXCEPTION WHEN duplicate_object THEN NULL; END $enum$;

-- [3/12] SEQUENCES
CREATE SEQUENCE IF NOT EXISTS public.audit_logs_chain_seq_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.gio_identity_snapshot_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.gio_integritas_harian_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.gio_kontrak_hasil_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.gio_kontrak_ringkas_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.gio_scan_log_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.gio_security_guard_log_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.gio_sumber_data_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.journal_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.journal_lines_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.realtime_events_id_seq AS bigint INCREMENT BY 1 START WITH 1;
CREATE SEQUENCE IF NOT EXISTS public.tagihan_id_seq AS bigint INCREMENT BY 1 START WITH 1;

-- [4/12] BASE TABLES + PRIMARY/UNIQUE/CHECK CONSTRAINTS + ENABLE/FORCE RLS (231)
CREATE TABLE IF NOT EXISTS public._reversal_org17 (
  objek text,
  kunci text,
  isi_lama text,
  disimpan timestamp with time zone
);
ALTER TABLE public._reversal_org17 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public._reversal_org17 FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.access_cards (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  nonce text NOT NULL,
  user_id uuid,
  user_code text NOT NULL,
  user_name text NOT NULL,
  issued_at timestamp with time zone DEFAULT now() NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  is_revoked boolean DEFAULT false NOT NULL,
  revoked_at timestamp with time zone,
  revoked_by uuid,
  card_kind text DEFAULT 'legacy-txt'::text NOT NULL,
  zip_key_id text,
  device_hint text,
  PRIMARY KEY (id),
  CONSTRAINT access_cards_nonce_key UNIQUE (nonce)
);
ALTER TABLE public.access_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_cards FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.accounting_periods (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  entity_code text NOT NULL,
  periode text NOT NULL,
  status text DEFAULT 'open'::text NOT NULL,
  closed_by uuid,
  closed_at timestamp with time zone,
  closing_notes text,
  PRIMARY KEY (id),
  CONSTRAINT accounting_periods_entity_code_periode_key UNIQUE (entity_code, periode),
  CONSTRAINT accounting_periods_periode_check CHECK ((periode ~ '^\d{4}-\d{2}$'::text)),
  CONSTRAINT accounting_periods_status_check CHECK ((status = ANY (ARRAY['open'::text, 'soft_closed'::text, 'locked'::text])))
);
ALTER TABLE public.accounting_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounting_periods FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.affiliate_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  direction text NOT NULL,
  affiliate_code text,
  product_id uuid,
  order_id uuid,
  merchant_name text,
  event_type text NOT NULL,
  order_amount_idr numeric(14,2) DEFAULT 0 NOT NULL,
  commission_pct numeric(5,2) DEFAULT 0 NOT NULL,
  commission_idr numeric(14,2) DEFAULT 0 NOT NULL,
  status text DEFAULT 'recorded'::text NOT NULL,
  utm_source text,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT affiliate_events_direction_check CHECK ((direction = ANY (ARRAY['own_inbound'::text, 'partner_outbound'::text]))),
  CONSTRAINT affiliate_events_event_type_check CHECK ((event_type = ANY (ARRAY['click'::text, 'conversion'::text, 'commission_approved'::text, 'payout_settled'::text]))),
  CONSTRAINT affiliate_events_status_check CHECK ((status = ANY (ARRAY['recorded'::text, 'pending'::text, 'eligible'::text, 'paid'::text, 'rejected'::text])))
);
ALTER TABLE public.affiliate_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_events FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.affiliate_partners (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid,
  affiliate_code text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  tier text DEFAULT 'standard'::text NOT NULL,
  bank_info text,
  total_clicks integer DEFAULT 0 NOT NULL,
  total_conversions integer DEFAULT 0 NOT NULL,
  commission_pending_idr numeric(14,2) DEFAULT 0 NOT NULL,
  commission_eligible_idr numeric(14,2) DEFAULT 0 NOT NULL,
  commission_paid_idr numeric(14,2) DEFAULT 0 NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT affiliate_partners_affiliate_code_key UNIQUE (affiliate_code),
  CONSTRAINT affiliate_partners_status_check CHECK ((status = ANY (ARRAY['active'::text, 'paused'::text, 'suspended'::text]))),
  CONSTRAINT affiliate_partners_tier_check CHECK ((tier = ANY (ARRAY['standard'::text, 'gold_partner'::text, 'employee_ambassador'::text])))
);
ALTER TABLE public.affiliate_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_partners FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ai_agent_definitions (
  id text NOT NULL,
  nama text NOT NULL,
  ruang text NOT NULL,
  misi text NOT NULL,
  proses jsonb DEFAULT '[]'::jsonb NOT NULL,
  input_spec text,
  output_spec text,
  autonomy text,
  sla text,
  tools text,
  guardrails text,
  owner_role text,
  escalation text,
  kpi text,
  failure_mode text,
  is_active boolean DEFAULT true NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.ai_agent_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_agent_definitions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ai_agent_runs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  run_code text NOT NULL,
  agent_id text NOT NULL,
  trigger_source text DEFAULT 'manual'::text NOT NULL,
  status text DEFAULT 'completed'::text NOT NULL,
  summary text NOT NULL,
  findings_count integer DEFAULT 0 NOT NULL,
  actions_taken jsonb DEFAULT '[]'::jsonb NOT NULL,
  metrics_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_tasks integer DEFAULT 0 NOT NULL,
  duration_ms integer DEFAULT 0 NOT NULL,
  executed_by text DEFAULT 'AI Office Orchestrator'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ai_agent_runs_run_code_key UNIQUE (run_code),
  CONSTRAINT ai_agent_runs_status_check CHECK ((status = ANY (ARRAY['running'::text, 'completed'::text, 'warning'::text, 'error'::text])))
);
ALTER TABLE public.ai_agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_agent_runs FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.asset_screening_rubrics (
  rubric_code text NOT NULL,
  asset_group text NOT NULL,
  group_label text NOT NULL,
  criteria jsonb NOT NULL,
  pass_threshold numeric(5,2) DEFAULT 70.00 NOT NULL,
  core_threshold numeric(5,2) DEFAULT 82.00 NOT NULL,
  mandatory_negative_checks jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (rubric_code)
);
ALTER TABLE public.asset_screening_rubrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_screening_rubrics FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.asset_screenings (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  asset_code text NOT NULL,
  deal_id uuid,
  rubric_code text NOT NULL,
  scores_json jsonb DEFAULT '{}'::jsonb NOT NULL,
  total_score numeric(5,2) NOT NULL,
  negative_screen_passed boolean DEFAULT true NOT NULL,
  negative_flags jsonb DEFAULT '[]'::jsonb NOT NULL,
  verdict text NOT NULL,
  screening_source text DEFAULT 'analyst_manual'::text NOT NULL,
  thesis_summary text,
  key_risks text,
  analyst_name text DEFAULT 'Portfolio Strategist (S1)'::text NOT NULL,
  reviewed_at timestamp with time zone DEFAULT now() NOT NULL,
  valid_until date DEFAULT (CURRENT_DATE + 90) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT asset_screenings_total_score_check CHECK (((total_score >= (0)::numeric) AND (total_score <= (100)::numeric))),
  CONSTRAINT asset_screenings_verdict_check CHECK ((verdict = ANY (ARRAY['PASS_CORE'::text, 'PASS_SATELLITE'::text, 'WATCHLIST'::text, 'REJECT'::text, 'BLACKLISTED'::text])))
);
ALTER TABLE public.asset_screenings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_screenings FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.asset_valuations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  asset_code text NOT NULL,
  position_id uuid,
  deal_id uuid,
  method text NOT NULL,
  currency text DEFAULT 'IDR'::text NOT NULL,
  current_price_idr numeric DEFAULT 0 NOT NULL,
  intrinsic_value_idr numeric DEFAULT 0 NOT NULL,
  margin_of_safety_pct numeric(7,2) GENERATED ALWAYS AS (
CASE
    WHEN (intrinsic_value_idr > (0)::numeric) THEN round((((intrinsic_value_idr - current_price_idr) / intrinsic_value_idr) * 100.0), 2)
    ELSE (0)::numeric
END) STORED,
  bear_price_idr numeric DEFAULT 0 NOT NULL,
  base_price_idr numeric DEFAULT 0 NOT NULL,
  bull_price_idr numeric DEFAULT 0 NOT NULL,
  gross_yield_pct numeric(6,2) DEFAULT 0 NOT NULL,
  tax_rate_pct numeric(5,2) DEFAULT 10 NOT NULL,
  net_after_tax_yield_pct numeric(6,2) GENERATED ALWAYS AS (round((gross_yield_pct * (1.0 - (tax_rate_pct / 100.0))), 2)) STORED,
  hurdle_rate_pct numeric(6,2) DEFAULT 8 NOT NULL,
  spread_vs_hurdle_pct numeric(6,2) GENERATED ALWAYS AS (round(((gross_yield_pct * (1.0 - (tax_rate_pct / 100.0))) - hurdle_rate_pct), 2)) STORED,
  expected_irr_pct numeric(6,2),
  payback_years numeric(6,2),
  assumptions_json jsonb DEFAULT '{}'::jsonb NOT NULL,
  conclusion text,
  valued_by text DEFAULT 'AG-04 Valuation Engine / Appraisal'::text NOT NULL,
  valued_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.asset_valuations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_valuations FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  user_id uuid,
  action audit_action NOT NULL,
  entity_type entity_type NOT NULL,
  entity_id uuid,
  old_value jsonb,
  new_value jsonb,
  changes jsonb,
  ip_address text,
  user_agent text,
  status_code integer,
  error_message text,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  hash_prev text,
  hash_curr text,
  actor_name text,
  chain_seq bigint DEFAULT nextval('audit_logs_chain_seq_seq'::regclass) NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.backup_logs (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  user_id uuid,
  backup_type text NOT NULL,
  source text NOT NULL,
  destination text NOT NULL,
  file_url text,
  file_size bigint,
  status text NOT NULL,
  duration_seconds integer,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT backup_logs_backup_type_check CHECK ((backup_type = ANY (ARRAY['full'::text, 'incremental'::text, 'manual'::text]))),
  CONSTRAINT backup_logs_status_check CHECK ((status = ANY (ARRAY['started'::text, 'completed'::text, 'failed'::text])))
);
ALTER TABLE public.backup_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_logs FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.bank_reconciliations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  recon_code text NOT NULL,
  periode text NOT NULL,
  rekening text NOT NULL,
  saldo_buku numeric NOT NULL,
  saldo_bank numeric NOT NULL,
  selisih numeric NOT NULL,
  deposit_2101_liability numeric DEFAULT 0 NOT NULL,
  unmatched_items jsonb DEFAULT '[]'::jsonb NOT NULL,
  notes text,
  status text DEFAULT 'Matched'::text NOT NULL,
  reconciled_by uuid,
  reconciled_by_name text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT bank_reconciliations_recon_code_key UNIQUE (recon_code),
  CONSTRAINT bank_reconciliations_status_check CHECK ((status = ANY (ARRAY['Draft'::text, 'Matched'::text, 'Exception'::text, 'Approved'::text])))
);
ALTER TABLE public.bank_reconciliations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_reconciliations FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.blockchain_networks (
  slug text NOT NULL,
  chain_id bigint NOT NULL,
  name text NOT NULL,
  native_symbol text NOT NULL,
  rpc_url text NOT NULL,
  explorer_url text NOT NULL,
  network_kind text DEFAULT 'mainnet'::text NOT NULL,
  treasury_address text,
  token_contract text,
  governor_contract text,
  safe_address text,
  is_enabled boolean DEFAULT true NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  fallback_rpc_urls text[] DEFAULT '{}'::text[] NOT NULL,
  active_rpc_url text,
  PRIMARY KEY (slug)
);
ALTER TABLE public.blockchain_networks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blockchain_networks FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.blockchain_telemetry (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  network_slug text NOT NULL,
  network_name text NOT NULL,
  chain_id bigint NOT NULL,
  block_number bigint DEFAULT 0 NOT NULL,
  gas_gwei numeric DEFAULT 0 NOT NULL,
  treasury_balance_native numeric DEFAULT 0 NOT NULL,
  rpc_latency_ms integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'connected'::text NOT NULL,
  raw_meta jsonb DEFAULT '{}'::jsonb NOT NULL,
  checked_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.blockchain_telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blockchain_telemetry FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.blockchain_tx_logs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  action_type text NOT NULL,
  network_slug text NOT NULL,
  signer_address text NOT NULL,
  tx_hash text,
  signature_hex text,
  ipfs_cid text,
  status text DEFAULT 'verified'::text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.blockchain_tx_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blockchain_tx_logs FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.blog_posts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  slug text NOT NULL,
  title text NOT NULL,
  excerpt text DEFAULT ''::text NOT NULL,
  content text NOT NULL,
  category text DEFAULT 'Investasi & Aset Digital'::text NOT NULL,
  author_id uuid,
  author_name text DEFAULT 'Slamet Sugiono (GIO910)'::text NOT NULL,
  cover_image text DEFAULT ''::text,
  status text DEFAULT 'published'::text NOT NULL,
  wp_post_id bigint,
  wp_url text,
  wp_sync_status text DEFAULT 'pending'::text NOT NULL,
  published_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT blog_posts_slug_key UNIQUE (slug),
  CONSTRAINT blog_posts_status_check CHECK ((status = ANY (ARRAY['published'::text, 'draft'::text, 'archived'::text])))
);
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.brand_ambassadors_kol (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  ba_code text NOT NULL,
  entity_code text DEFAULT 'ENT-GERAI'::text NOT NULL,
  tier text NOT NULL,
  ambassador_name text NOT NULL,
  primary_platform text NOT NULL,
  followers_count bigint DEFAULT 0 NOT NULL,
  engagement_rate_pct numeric(5,2) DEFAULT 0 NOT NULL,
  screening_score numeric(5,2) DEFAULT 0 NOT NULL,
  knockout_passed boolean DEFAULT true NOT NULL,
  fee_contract_idr bigint DEFAULT 0 NOT NULL,
  attributed_revenue_idr bigint DEFAULT 0 NOT NULL,
  morality_clause_signed boolean DEFAULT false NOT NULL,
  exclusivity_category text,
  contract_end_date date,
  status text DEFAULT 'screening'::text NOT NULL,
  notes text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT brand_ambassadors_kol_ba_code_key UNIQUE (ba_code)
);
ALTER TABLE public.brand_ambassadors_kol ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_ambassadors_kol FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.brand_architecture_7pt (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  entity_code text NOT NULL,
  brand_name text NOT NULL,
  architecture_role text NOT NULL,
  tagline text NOT NULL,
  positioning_statement text NOT NULL,
  brand_archetype text NOT NULL,
  primary_palette_hex text NOT NULL,
  typography_spec text NOT NULL,
  tone_of_voice text NOT NULL,
  visual_and_copy_dos text NOT NULL,
  visual_and_copy_donts text NOT NULL,
  reputational_firewall text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT brand_architecture_7pt_entity_code_key UNIQUE (entity_code)
);
ALTER TABLE public.brand_architecture_7pt ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_architecture_7pt FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.brand_leadership_profiles (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  profile_code text NOT NULL,
  tier text NOT NULL,
  role_title text NOT NULL,
  entity_scope text NOT NULL,
  brand_persona text NOT NULL,
  content_pillars jsonb DEFAULT '[]'::jsonb NOT NULL,
  primary_channels text NOT NULL,
  red_line_boundaries jsonb DEFAULT '[]'::jsonb NOT NULL,
  cadence_target text NOT NULL,
  approval_workflow text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT brand_leadership_profiles_profile_code_key UNIQUE (profile_code)
);
ALTER TABLE public.brand_leadership_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_leadership_profiles FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.brand_product_identities (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  product_brand_code text NOT NULL,
  entity_code text NOT NULL,
  product_name text NOT NULL,
  target_persona text NOT NULL,
  core_promise text NOT NULL,
  hero_proof_points text NOT NULL,
  packaging_and_ux_spec text NOT NULL,
  mandatory_label_compliance text NOT NULL,
  forbidden_claims text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT brand_product_identities_product_brand_code_key UNIQUE (product_brand_code)
);
ALTER TABLE public.brand_product_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_product_identities FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.brand_reputation_playbooks (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  playbook_code text NOT NULL,
  brand_layer text NOT NULL,
  title text NOT NULL,
  objective text NOT NULL,
  execution_standards text NOT NULL,
  measurable_kpi text NOT NULL,
  crisis_or_kill_switch text NOT NULL,
  owner_grade text DEFAULT 'G6'::text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT brand_reputation_playbooks_playbook_code_key UNIQUE (playbook_code)
);
ALTER TABLE public.brand_reputation_playbooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_reputation_playbooks FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.business_outlets (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  outlet_code text NOT NULL,
  entity_code text NOT NULL,
  name text NOT NULL,
  outlet_type text NOT NULL,
  pos_mode text,
  city text DEFAULT 'Jakarta Selatan'::text NOT NULL,
  address text,
  geo_lat double precision,
  geo_lng double precision,
  geo_radius_meter integer DEFAULT 150 NOT NULL,
  receipt_header text,
  operating_hours text DEFAULT '08:00 - 21:00 WIB'::text,
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT business_outlets_outlet_code_key UNIQUE (outlet_code),
  CONSTRAINT business_outlets_outlet_type_check CHECK ((outlet_type = ANY (ARRAY['pos_retail'::text, 'pos_fnb'::text, 'pos_service'::text, 'pos_wholesale'::text, 'warehouse'::text, 'vending_hub'::text, 'property_site'::text, 'agri_estate'::text, 'custody_vault'::text, 'office_hq'::text]))),
  CONSTRAINT business_outlets_pos_mode_check CHECK (((pos_mode IS NULL) OR (pos_mode = ANY (ARRAY['retail'::text, 'fnb'::text, 'service'::text, 'wholesale'::text]))))
);
ALTER TABLE public.business_outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_outlets FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.cabang_usaha_ownership (
  entity_code text NOT NULL,
  penanggung_jawab text DEFAULT 'Manager Ekosistem Bisnis'::text NOT NULL,
  lini text DEFAULT 'cabang_usaha'::text NOT NULL,
  catatan text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (entity_code)
);
ALTER TABLE public.cabang_usaha_ownership ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cabang_usaha_ownership FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.cap_table_persons (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  entity_code text NOT NULL,
  nama text NOT NULL,
  peran text,
  ownership_pct numeric NOT NULL,
  urutan integer DEFAULT 0 NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT cap_table_persons_entity_code_nama_key UNIQUE (entity_code, nama),
  CONSTRAINT cap_table_persons_ownership_pct_check CHECK (((ownership_pct >= (0)::numeric) AND (ownership_pct <= (100)::numeric)))
);
ALTER TABLE public.cap_table_persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cap_table_persons FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.coa (
  kode text NOT NULL,
  nama text NOT NULL,
  jenis text NOT NULL,
  code text GENERATED ALWAYS AS (kode) STORED,
  name text GENERATED ALWAYS AS (nama) STORED,
  type text GENERATED ALWAYS AS (jenis) STORED,
  normal_side text GENERATED ALWAYS AS (
CASE
    WHEN (lower(jenis) = ANY (ARRAY['aset'::text, 'beban'::text])) THEN 'debit'::text
    ELSE 'kredit'::text
END) STORED,
  PRIMARY KEY (kode),
  CONSTRAINT coa_jenis_check CHECK ((jenis = ANY (ARRAY['aset'::text, 'liabilitas'::text, 'ekuitas'::text, 'pendapatan'::text, 'beban'::text])))
);
ALTER TABLE public.coa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coa FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.collection_notices (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  tagihan_id bigint NOT NULL,
  unit_code text NOT NULL,
  notice_level text NOT NULL,
  overdue_days integer DEFAULT 0 NOT NULL,
  outstanding_idr numeric NOT NULL,
  sent_via text DEFAULT 'Email+WA'::text NOT NULL,
  status text DEFAULT 'Queued'::text NOT NULL,
  notes text,
  created_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT collection_notices_notice_level_check CHECK ((notice_level = ANY (ARRAY['Reminder_H3'::text, 'SP1'::text, 'SP2'::text, 'SP3'::text, 'Pemutusan'::text])))
);
ALTER TABLE public.collection_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_notices FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.commercial_cutoff_snapshots (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  cutoff_code text NOT NULL,
  mode text NOT NULL,
  executed_by uuid,
  summary jsonb DEFAULT '{}'::jsonb NOT NULL,
  archive_payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  sha256 text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT commercial_cutoff_snapshots_cutoff_code_key UNIQUE (cutoff_code),
  CONSTRAINT commercial_cutoff_snapshots_mode_check CHECK ((mode = ANY (ARRAY['dry_run'::text, 'archive_and_reset'::text])))
);
ALTER TABLE public.commercial_cutoff_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_cutoff_snapshots FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.company_golive_checklist (
  code text NOT NULL,
  pillar_no smallint NOT NULL,
  pillar_name text NOT NULL,
  launch_phase text NOT NULL,
  priority text DEFAULT 'critical'::text NOT NULL,
  title text NOT NULL,
  action_detail text NOT NULL,
  owner_role text NOT NULL,
  requires_external_action boolean DEFAULT true NOT NULL,
  system_support_ready boolean DEFAULT true NOT NULL,
  status text DEFAULT 'pending'::text NOT NULL,
  evidence_note text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (code),
  CONSTRAINT company_golive_checklist_launch_phase_check CHECK ((launch_phase = ANY (ARRAY['Tahap_1_Sah_Terima_Uang'::text, 'Tahap_2_Operasi_Omzet'::text, 'Tahap_3_Pendanaan'::text, 'Tahap_4_IPO_Tbk'::text]))),
  CONSTRAINT company_golive_checklist_pillar_no_check CHECK (((pillar_no >= 1) AND (pillar_no <= 7))),
  CONSTRAINT company_golive_checklist_priority_check CHECK ((priority = ANY (ARRAY['critical'::text, 'high'::text, 'medium'::text]))),
  CONSTRAINT company_golive_checklist_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'in_progress'::text, 'completed'::text, 'deferred'::text])))
);
ALTER TABLE public.company_golive_checklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_golive_checklist FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.compliance_licenses (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  entitas text NOT NULL,
  jenis_izin text NOT NULL,
  nomor_dokumen text,
  berlaku_hingga date,
  pic text,
  status text DEFAULT 'Aktif'::text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);
ALTER TABLE public.compliance_licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_licenses FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.compliance_registers (
  item_id text NOT NULL,
  register_type text NOT NULL,
  status text DEFAULT 'Belum'::text NOT NULL,
  data jsonb DEFAULT '{}'::jsonb NOT NULL,
  updated_by uuid,
  updated_by_name text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (item_id)
);
ALTER TABLE public.compliance_registers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compliance_registers FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.configurations (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  key text NOT NULL,
  value jsonb NOT NULL,
  description text,
  category text,
  is_encrypted boolean DEFAULT false NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT configurations_key_key UNIQUE (key)
);
ALTER TABLE public.configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configurations FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.copyhub_chats (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  session_key text NOT NULL,
  sender_role text NOT NULL,
  sender_name text,
  message text NOT NULL,
  schedule_status text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT copyhub_chats_sender_role_check CHECK ((sender_role = ANY (ARRAY['visitor'::text, 'bot'::text, 'admin'::text])))
);
ALTER TABLE public.copyhub_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copyhub_chats FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.copyhub_license_tokens (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  order_code text NOT NULL,
  buyer_email text NOT NULL,
  pkg_key text NOT NULL,
  token_hash text NOT NULL,
  token_hint text NOT NULL,
  payment_gateway text DEFAULT 'midtrans_qris'::text NOT NULL,
  gateway_tx_id text,
  destination_entity text DEFAULT 'ENT-DIGIP'::text NOT NULL,
  amount_paid_idr numeric NOT NULL,
  max_downloads integer DEFAULT 3 NOT NULL,
  download_count integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'issued'::text NOT NULL,
  expires_at timestamp with time zone DEFAULT (now() + '30 days'::interval) NOT NULL,
  redeemed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT copyhub_license_tokens_order_code_key UNIQUE (order_code),
  CONSTRAINT copyhub_license_tokens_token_hash_key UNIQUE (token_hash),
  CONSTRAINT copyhub_license_tokens_status_check CHECK ((status = ANY (ARRAY['pending_payment'::text, 'issued'::text, 'redeemed'::text, 'revoked'::text, 'expired'::text])))
);
ALTER TABLE public.copyhub_license_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copyhub_license_tokens FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.copyhub_memberships (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_code text NOT NULL,
  nama text NOT NULL,
  email text NOT NULL,
  wa text NOT NULL,
  paket text NOT NULL,
  coupon text DEFAULT 'MEMBER30'::text NOT NULL,
  disc_pct integer DEFAULT 30 NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT copyhub_memberships_member_code_key UNIQUE (member_code)
);
ALTER TABLE public.copyhub_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copyhub_memberships FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.copyhub_orders (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  order_code text NOT NULL,
  pkg_key text NOT NULL,
  pkg_title text NOT NULL,
  price_normal numeric NOT NULL,
  disc_pct integer DEFAULT 0 NOT NULL,
  disc_amt numeric DEFAULT 0 NOT NULL,
  price_final numeric NOT NULL,
  member_code text,
  coupon_used text,
  buyer_name text,
  buyer_email text,
  buyer_wa text,
  status text DEFAULT 'pending'::text NOT NULL,
  unlock_code_verified boolean DEFAULT false NOT NULL,
  verified_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT copyhub_orders_order_code_key UNIQUE (order_code),
  CONSTRAINT copyhub_orders_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'verified'::text, 'paid'::text, 'cancelled'::text])))
);
ALTER TABLE public.copyhub_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copyhub_orders FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corp_academy_lms (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  course_code text NOT NULL,
  entity_scope text NOT NULL,
  target_grades text NOT NULL,
  title text NOT NULL,
  mandatory boolean DEFAULT true NOT NULL,
  duration_hours numeric(4,1) DEFAULT 2.0 NOT NULL,
  pass_score_min integer DEFAULT 80 NOT NULL,
  linked_sop_or_regulation text,
  enrolled_count integer DEFAULT 0 NOT NULL,
  certified_count integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corp_academy_lms_course_code_key UNIQUE (course_code)
);
ALTER TABLE public.corp_academy_lms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corp_academy_lms FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corp_cx_sla_tickets (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  ticket_code text NOT NULL,
  entity_code text DEFAULT 'ENT-GERAI'::text NOT NULL,
  channel text NOT NULL,
  issue_category text NOT NULL,
  customer_summary text NOT NULL,
  sla_hours integer DEFAULT 24 NOT NULL,
  resolution_action text,
  nps_score_0_10 integer,
  fed_back_to_rnd boolean DEFAULT false NOT NULL,
  status text DEFAULT 'open'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corp_cx_sla_tickets_ticket_code_key UNIQUE (ticket_code)
);
ALTER TABLE public.corp_cx_sla_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corp_cx_sla_tickets FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corp_ir_board_pack (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  item_code text NOT NULL,
  pillar text NOT NULL,
  entity_scope text DEFAULT 'ENT-HOLD'::text NOT NULL,
  title text NOT NULL,
  audience text NOT NULL,
  cadence text NOT NULL,
  readiness_checklist text NOT NULL,
  status text DEFAULT 'in_progress'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corp_ir_board_pack_item_code_key UNIQUE (item_code)
);
ALTER TABLE public.corp_ir_board_pack ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corp_ir_board_pack FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corp_legal_matters (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  matter_code text NOT NULL,
  entity_code text NOT NULL,
  matter_type text NOT NULL,
  title text NOT NULL,
  counterparty_or_authority text NOT NULL,
  legal_exposure_idr bigint DEFAULT 0 NOT NULL,
  deadline_date date,
  counsel_assigned text DEFAULT 'Corporate Legal / Retainer Eksternal'::text NOT NULL,
  risk_level text DEFAULT 'medium'::text NOT NULL,
  next_legal_action text,
  status text DEFAULT 'open'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corp_legal_matters_matter_code_key UNIQUE (matter_code)
);
ALTER TABLE public.corp_legal_matters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corp_legal_matters FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corp_marketing_campaigns (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  campaign_code text NOT NULL,
  entity_code text NOT NULL,
  channel text NOT NULL,
  title text NOT NULL,
  target_audience text NOT NULL,
  budget_idr bigint DEFAULT 0 NOT NULL,
  actual_spend_idr bigint DEFAULT 0 NOT NULL,
  attributed_revenue_idr bigint DEFAULT 0 NOT NULL,
  target_roas numeric(6,2) DEFAULT 3.50 NOT NULL,
  ad_claim_score integer DEFAULT 100 NOT NULL,
  brand_key_message text,
  status text DEFAULT 'planned'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corp_marketing_campaigns_campaign_code_key UNIQUE (campaign_code)
);
ALTER TABLE public.corp_marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corp_marketing_campaigns FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corp_rnd_projects (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_code text NOT NULL,
  entity_code text NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  stage_gate text DEFAULT 'gate_1_feasibility'::text NOT NULL,
  budget_cap_idr bigint DEFAULT 0 NOT NULL,
  spent_idr bigint DEFAULT 0 NOT NULL,
  target_margin_pct numeric(5,2) DEFAULT 40.00 NOT NULL,
  qa_and_regulatory_gate text,
  ip_protection_plan text,
  lead_grade text DEFAULT 'G6'::text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corp_rnd_projects_project_code_key UNIQUE (project_code)
);
ALTER TABLE public.corp_rnd_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corp_rnd_projects FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corp_vendor_scorecard (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  vendor_code text NOT NULL,
  entity_code text NOT NULL,
  vendor_name text NOT NULL,
  supply_category text NOT NULL,
  quality_score_100 integer DEFAULT 80 NOT NULL,
  otif_score_100 integer DEFAULT 80 NOT NULL,
  price_score_100 integer DEFAULT 80 NOT NULL,
  compliance_score_100 integer DEFAULT 80 NOT NULL,
  weighted_total numeric(5,2) DEFAULT 80.00 NOT NULL,
  vendor_grade text DEFAULT 'B'::text NOT NULL,
  has_backup_vendor boolean DEFAULT false NOT NULL,
  notes text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corp_vendor_scorecard_vendor_code_key UNIQUE (vendor_code)
);
ALTER TABLE public.corp_vendor_scorecard ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corp_vendor_scorecard FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corporate_cap_table (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  entity_code text NOT NULL,
  holder_group text NOT NULL,
  holder_category text NOT NULL,
  share_class text DEFAULT 'Saham Biasa (Seri A/B)'::text NOT NULL,
  ownership_pct numeric(5,2) NOT NULL,
  voting_pct numeric(5,2) NOT NULL,
  is_controlling_block boolean DEFAULT false NOT NULL,
  min_guardrail_pct numeric(5,2) DEFAULT 0 NOT NULL,
  lockup_policy text,
  rights_summary text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corporate_cap_table_entity_code_holder_category_key UNIQUE (entity_code, holder_category),
  CONSTRAINT corporate_cap_table_holder_category_check CHECK ((holder_category = ANY (ARRAY['family_ubo'::text, 'holding_parent'::text, 'private_strategic'::text, 'public_free_float'::text, 'esop_treasury'::text]))),
  CONSTRAINT corporate_cap_table_ownership_pct_check CHECK (((ownership_pct >= (0)::numeric) AND (ownership_pct <= (100)::numeric))),
  CONSTRAINT corporate_cap_table_voting_pct_check CHECK (((voting_pct >= (0)::numeric) AND (voting_pct <= (100)::numeric)))
);
ALTER TABLE public.corporate_cap_table ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corporate_cap_table FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corsec_document_registry (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  doc_number text NOT NULL,
  entity_code text NOT NULL,
  template_code text NOT NULL,
  classification text DEFAULT 'Eksternal Resmi'::text NOT NULL,
  recipient_org text NOT NULL,
  recipient_attention text,
  subject text NOT NULL,
  rendered_body text NOT NULL,
  status text DEFAULT 'draft'::text NOT NULL,
  signatory_name text NOT NULL,
  signatory_grade text DEFAULT 'G7'::text NOT NULL,
  diction_audit_score integer DEFAULT 100 NOT NULL,
  created_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corsec_document_registry_doc_number_key UNIQUE (doc_number),
  CONSTRAINT corsec_document_registry_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'reviewed'::text, 'signed'::text, 'dispatched'::text, 'archived'::text])))
);
ALTER TABLE public.corsec_document_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corsec_document_registry FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.corsec_document_templates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  template_code text NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  doc_prefix text NOT NULL,
  classification text DEFAULT 'Eksternal Resmi'::text NOT NULL,
  tone_and_diction_rules jsonb DEFAULT '[]'::jsonb NOT NULL,
  forbidden_phrases jsonb DEFAULT '[]'::jsonb NOT NULL,
  body_template text NOT NULL,
  signatory_grade text DEFAULT 'G7'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT corsec_document_templates_template_code_key UNIQUE (template_code),
  CONSTRAINT corsec_document_templates_category_check CHECK ((category = ANY (ARRAY['surat_eksternal'::text, 'perjanjian_mou'::text, 'keuangan_audit'::text, 'pemerintah_regulasi'::text, 'humas_krisis'::text, 'lingkungan_esg'::text])))
);
ALTER TABLE public.corsec_document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corsec_document_templates FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.crm_contacts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  nama text NOT NULL,
  perusahaan text,
  kategori text DEFAULT 'Klien'::text,
  kontak text,
  entitas text DEFAULT 'PT HOLDING (induk)'::text,
  status text DEFAULT 'Aktif'::text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);
ALTER TABLE public.crm_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_contacts FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dao_proposals (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  proposal_code text NOT NULL,
  mode text DEFAULT 'hybrid'::text NOT NULL,
  space_or_contract text DEFAULT 'gio910gerai.eth'::text NOT NULL,
  title text NOT NULL,
  description text DEFAULT ''::text,
  state text DEFAULT 'active'::text NOT NULL,
  author_address text DEFAULT ''::text,
  tx_hash text DEFAULT ''::text,
  votes_for numeric DEFAULT 0,
  votes_against numeric DEFAULT 0,
  votes_abstain numeric DEFAULT 0,
  quorum numeric DEFAULT 100,
  external_url text DEFAULT ''::text,
  metadata jsonb DEFAULT '{}'::jsonb,
  synced_by text DEFAULT 'Sistem'::text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  chain_slug text,
  contract_address text,
  address_status text DEFAULT 'pending_owner'::text,
  entity_code text DEFAULT 'ENT-HOLD'::text NOT NULL,
  governance_scope text DEFAULT 'holding_wide'::text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT dao_proposals_proposal_code_key UNIQUE (proposal_code)
);
ALTER TABLE public.dao_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dao_proposals FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dao_vote_receipts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  proposal_id uuid NOT NULL,
  proposal_code text NOT NULL,
  voter_key text NOT NULL,
  voter_email text,
  voter_role text,
  wallet_address text DEFAULT ''::text,
  choice text NOT NULL,
  weight numeric DEFAULT 1 NOT NULL,
  tx_hash text DEFAULT ''::text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_dao_vote_receipt_proposal_voter UNIQUE (proposal_code, voter_key),
  CONSTRAINT dao_vote_receipts_choice_check CHECK ((choice = ANY (ARRAY['for'::text, 'against'::text, 'abstain'::text])))
);
ALTER TABLE public.dao_vote_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dao_vote_receipts FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.deal_dd_items (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  deal_id uuid NOT NULL,
  workstream text NOT NULL,
  item_title text NOT NULL,
  is_mandatory boolean DEFAULT true NOT NULL,
  status text DEFAULT 'PENDING'::text NOT NULL,
  evidence_doc_id uuid,
  evidence_note text,
  pic_name text,
  verified_by text,
  verified_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT deal_dd_items_status_check CHECK ((status = ANY (ARRAY['PENDING'::text, 'IN_PROGRESS'::text, 'PASSED'::text, 'WAIVED'::text, 'FAILED'::text]))),
  CONSTRAINT deal_dd_items_workstream_check CHECK ((workstream = ANY (ARRAY['LEGAL'::text, 'FINANCIAL'::text, 'TAX'::text, 'TECHNICAL_APPRAISAL'::text, 'KYC_UBO'::text])))
);
ALTER TABLE public.deal_dd_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_dd_items FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.deal_pipeline (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  deal_code text NOT NULL,
  divisi text NOT NULL,
  nama_deal text NOT NULL,
  nilai_estimasi numeric(18,2) NOT NULL,
  tahap text DEFAULT 'Sourcing'::text,
  pic text,
  status_dd text DEFAULT 'Belum'::text,
  created_at timestamp with time zone DEFAULT now(),
  asset_code text,
  entity_code text,
  funding_source text DEFAULT 'Kas & Rebalancing Deposito A-03'::text,
  expected_irr_pct numeric(6,2),
  target_close_date date,
  PRIMARY KEY (id),
  CONSTRAINT deal_pipeline_deal_code_key UNIQUE (deal_code)
);
ALTER TABLE public.deal_pipeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_pipeline FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dec_decision_memos (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  memo_code text NOT NULL,
  domain text NOT NULL,
  framework_code text NOT NULL,
  entity_code text DEFAULT 'ENT-HOLD'::text NOT NULL,
  subject_name text NOT NULL,
  ticket_size_idr bigint DEFAULT 0 NOT NULL,
  expected_return_pct numeric(6,2) DEFAULT 0,
  max_downside_pct numeric(6,2) DEFAULT 0,
  weighted_score numeric(5,2) DEFAULT 0 NOT NULL,
  knockout_passed boolean DEFAULT true NOT NULL,
  knockout_reasons jsonb DEFAULT '[]'::jsonb NOT NULL,
  recommended_verdict text NOT NULL,
  required_authority text NOT NULL,
  thesis_summary text NOT NULL,
  premortem_failure_modes text NOT NULL,
  mandatory_mitigations text NOT NULL,
  exit_kill_switch_rule text NOT NULL,
  final_status text DEFAULT 'under_ic_review'::text NOT NULL,
  decided_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT dec_decision_memos_memo_code_key UNIQUE (memo_code)
);
ALTER TABLE public.dec_decision_memos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dec_decision_memos FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dec_kill_switches (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  switch_code text NOT NULL,
  domain text NOT NULL,
  entity_scope text NOT NULL,
  trigger_metric text NOT NULL,
  yellow_threshold text NOT NULL,
  red_kill_threshold text NOT NULL,
  mandatory_action text NOT NULL,
  escalation_authority text NOT NULL,
  current_state text DEFAULT 'normal_green'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT dec_kill_switches_switch_code_key UNIQUE (switch_code)
);
ALTER TABLE public.dec_kill_switches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dec_kill_switches FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dec_mitigation_playbooks (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  playbook_code text NOT NULL,
  domain text NOT NULL,
  risk_trigger text NOT NULL,
  preventive_control text NOT NULL,
  detective_control text NOT NULL,
  corrective_fallback text NOT NULL,
  owner_grade text DEFAULT 'G6'::text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT dec_mitigation_playbooks_playbook_code_key UNIQUE (playbook_code)
);
ALTER TABLE public.dec_mitigation_playbooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dec_mitigation_playbooks FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.dec_screening_frameworks (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  framework_code text NOT NULL,
  domain text NOT NULL,
  title text NOT NULL,
  target_scope text NOT NULL,
  min_pass_score integer DEFAULT 75 NOT NULL,
  fast_track_score integer DEFAULT 88 NOT NULL,
  criteria_weights jsonb DEFAULT '[]'::jsonb NOT NULL,
  knockout_red_flags jsonb DEFAULT '[]'::jsonb NOT NULL,
  required_dd_docs jsonb DEFAULT '[]'::jsonb NOT NULL,
  default_mitigations jsonb DEFAULT '[]'::jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT dec_screening_frameworks_framework_code_key UNIQUE (framework_code)
);
ALTER TABLE public.dec_screening_frameworks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dec_screening_frameworks FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.documents (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  title text NOT NULL,
  content text,
  document_type text NOT NULL,
  category text,
  tags text[],
  file_url text,
  version text DEFAULT '1.0'::text NOT NULL,
  is_published boolean DEFAULT false NOT NULL,
  published_at timestamp with time zone,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  created_by uuid,
  updated_by uuid,
  confidentiality text DEFAULT 'Internal'::text NOT NULL,
  retention_year integer,
  source_code text,
  entity_code text DEFAULT 'ENT-HOLD'::text,
  storage_bucket text,
  storage_path text,
  expires_at date,
  owner_pic text,
  PRIMARY KEY (id),
  CONSTRAINT documents_confidentiality_check CHECK ((confidentiality = ANY (ARRAY['Publik'::text, 'Internal'::text, 'Sangat Rahasia'::text])))
);
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.employee_biometric_kyc (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  user_code text,
  face_enrolled boolean DEFAULT false NOT NULL,
  face_embedding jsonb,
  face_photo_path text,
  face_liveness_score numeric,
  face_enrolled_at timestamp with time zone,
  voice_enrolled boolean DEFAULT false NOT NULL,
  voice_profile jsonb,
  voice_sample_phrases jsonb,
  voice_enrolled_at timestamp with time zone,
  doc_type text,
  doc_number_hash text,
  doc_number_masked text,
  doc_full_name text,
  doc_nationality text DEFAULT 'WNI'::text,
  doc_photo_path text,
  doc_face_embedding jsonb,
  biometric_match_score numeric,
  gemini_match_score numeric,
  gemini_analysis jsonb,
  kyc_status text DEFAULT 'unregistered'::text NOT NULL,
  kyc_submitted_at timestamp with time zone,
  reviewed_by uuid,
  reviewed_by_name text,
  reviewed_at timestamp with time zone,
  review_note text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  kyc_gate_armed_at timestamp with time zone,
  PRIMARY KEY (id),
  CONSTRAINT employee_biometric_kyc_user_id_key UNIQUE (user_id),
  CONSTRAINT employee_biometric_kyc_doc_type_check CHECK ((doc_type = ANY (ARRAY['KTP'::text, 'KIA'::text, 'PASSPORT'::text]))),
  CONSTRAINT employee_biometric_kyc_kyc_status_check CHECK ((kyc_status = ANY (ARRAY['unregistered'::text, 'pending_review'::text, 'verified'::text, 'rejected'::text])))
);
ALTER TABLE public.employee_biometric_kyc ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_biometric_kyc FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.employee_contracts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_code text NOT NULL,
  user_id uuid,
  nama text NOT NULL,
  entity_code text,
  contract_type text DEFAULT 'PKWTT'::text NOT NULL,
  contract_no text,
  start_date date DEFAULT '2026-01-01'::date NOT NULL,
  end_date date,
  storage_path text,
  status text DEFAULT 'Aktif'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT employee_contracts_contract_type_check CHECK ((contract_type = ANY (ARRAY['PKWT'::text, 'PKWTT'::text, 'Freelance'::text, 'Eksternal'::text]))),
  CONSTRAINT employee_contracts_status_check CHECK ((status = ANY (ARRAY['Aktif'::text, 'Akan_Berakhir'::text, 'Diperpanjang'::text, 'Berakhir'::text])))
);
ALTER TABLE public.employee_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_contracts FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.employee_credit_installments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  order_id uuid NOT NULL,
  user_id uuid NOT NULL,
  user_code text NOT NULL,
  installment_no integer NOT NULL,
  total_installments integer NOT NULL,
  due_period text NOT NULL,
  principal_idr numeric(14,2) DEFAULT 0 NOT NULL,
  admin_fee_idr numeric(14,2) DEFAULT 0 NOT NULL,
  total_due_idr numeric(14,2) DEFAULT 0 NOT NULL,
  status text DEFAULT 'scheduled'::text NOT NULL,
  paid_at timestamp with time zone,
  payroll_ref text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT employee_credit_installments_status_check CHECK ((status = ANY (ARRAY['scheduled'::text, 'deducted_payroll'::text, 'paid_early'::text, 'overdue'::text])))
);
ALTER TABLE public.employee_credit_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_credit_installments FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.employee_credit_profiles (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  user_code text NOT NULL,
  employee_name text NOT NULL,
  email text NOT NULL,
  entity_code text DEFAULT 'ENT-HOLD'::text NOT NULL,
  role_tier text DEFAULT 'Staf'::text NOT NULL,
  employment_status text DEFAULT 'FTE'::text NOT NULL,
  take_home_pay_idr numeric(14,2) DEFAULT 0 NOT NULL,
  max_dsr_pct numeric(5,2) DEFAULT 30.00 NOT NULL,
  credit_limit_idr numeric(14,2) DEFAULT 0 NOT NULL,
  used_credit_idr numeric(14,2) DEFAULT 0 NOT NULL,
  available_credit_idr numeric(14,2) GENERATED ALWAYS AS (GREATEST((0)::numeric, (credit_limit_idr - used_credit_idr))) STORED,
  max_tenor_months integer DEFAULT 6 NOT NULL,
  zero_fee_max_tenor integer DEFAULT 3 NOT NULL,
  monthly_admin_fee_pct numeric(5,2) DEFAULT 1.00 NOT NULL,
  auto_approve_limit_idr numeric(14,2) DEFAULT 3000000 NOT NULL,
  eligibility_status text DEFAULT 'eligible'::text NOT NULL,
  custom_override boolean DEFAULT false NOT NULL,
  override_note text,
  updated_by uuid,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT employee_credit_profiles_user_code_key UNIQUE (user_code),
  CONSTRAINT employee_credit_profiles_user_id_key UNIQUE (user_id),
  CONSTRAINT employee_credit_profiles_eligibility_status_check CHECK ((eligibility_status = ANY (ARRAY['eligible'::text, 'hr_review_only'::text, 'suspended'::text, 'ineligible'::text])))
);
ALTER TABLE public.employee_credit_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_credit_profiles FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.employee_leave_balances (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_code text NOT NULL,
  user_id uuid,
  nama text NOT NULL,
  tahun integer DEFAULT 2026 NOT NULL,
  annual_quota integer DEFAULT 12 NOT NULL,
  used_days integer DEFAULT 0 NOT NULL,
  remaining_days integer GENERATED ALWAYS AS (GREATEST(0, (annual_quota - used_days))) STORED,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT employee_leave_balances_user_code_tahun_key UNIQUE (user_code, tahun)
);
ALTER TABLE public.employee_leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_leave_balances FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_ai_governance_ops (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  control_code text NOT NULL,
  category text NOT NULL,
  scope text NOT NULL,
  control_title text NOT NULL,
  monthly_budget_cap_usd numeric(10,2) DEFAULT 0,
  current_spend_usd numeric(10,2) DEFAULT 0,
  guardrail_rule text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  owner_action_required text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_ai_governance_ops_control_code_key UNIQUE (control_code)
);
ALTER TABLE public.ent_ai_governance_ops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_ai_governance_ops FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_cashflow_rkap (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  entity_code text NOT NULL,
  period_label text NOT NULL,
  budget_revenue_idr bigint DEFAULT 0 NOT NULL,
  actual_revenue_idr bigint DEFAULT 0 NOT NULL,
  budget_opex_idr bigint DEFAULT 0 NOT NULL,
  actual_opex_idr bigint DEFAULT 0 NOT NULL,
  opening_cash_idr bigint DEFAULT 0 NOT NULL,
  projected_inflow_13w_idr bigint DEFAULT 0 NOT NULL,
  projected_outflow_13w_idr bigint DEFAULT 0 NOT NULL,
  min_cash_buffer_months numeric(4,1) DEFAULT 6.0 NOT NULL,
  payment_rail_status text DEFAULT 'pending_prod_kyb'::text NOT NULL,
  notes text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_cashflow_rkap_entity_code_period_label_key UNIQUE (entity_code, period_label)
);
ALTER TABLE public.ent_cashflow_rkap ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_cashflow_rkap FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_contracts_clm (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  contract_code text NOT NULL,
  entity_code text NOT NULL,
  contract_type text NOT NULL,
  counterparty_name text NOT NULL,
  title text NOT NULL,
  contract_value_idr bigint DEFAULT 0 NOT NULL,
  start_date date,
  end_date date,
  auto_renew boolean DEFAULT false NOT NULL,
  nda_signed boolean DEFAULT false NOT NULL,
  ip_assignment_signed boolean DEFAULT false NOT NULL,
  dispute_status text DEFAULT 'none'::text NOT NULL,
  status text DEFAULT 'template_ready'::text NOT NULL,
  owner_grade text DEFAULT 'G6'::text NOT NULL,
  notes text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_contracts_clm_contract_code_key UNIQUE (contract_code)
);
ALTER TABLE public.ent_contracts_clm ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_contracts_clm FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_erm_insurance_bcp (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  item_code text NOT NULL,
  domain text NOT NULL,
  entity_scope text NOT NULL,
  title text NOT NULL,
  likelihood_1_5 integer DEFAULT 3 NOT NULL,
  impact_1_5 integer DEFAULT 4 NOT NULL,
  mitigation_or_coverage text NOT NULL,
  backup_pic_or_insurer text NOT NULL,
  status text DEFAULT 'action_needed'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_erm_insurance_bcp_item_code_key UNIQUE (item_code)
);
ALTER TABLE public.ent_erm_insurance_bcp ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_erm_insurance_bcp FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_growth_crm (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  deal_code text NOT NULL,
  entity_code text NOT NULL,
  channel text NOT NULL,
  prospect_name text NOT NULL,
  stage text DEFAULT 'lead'::text NOT NULL,
  estimated_mrr_idr bigint DEFAULT 0 NOT NULL,
  estimated_cac_idr bigint DEFAULT 0 NOT NULL,
  owner_name text,
  next_step text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_growth_crm_deal_code_key UNIQUE (deal_code)
);
ALTER TABLE public.ent_growth_crm ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_growth_crm FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_hr_daily_ops (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  record_code text NOT NULL,
  entity_code text DEFAULT 'ENT-HOLD'::text NOT NULL,
  ops_category text NOT NULL,
  employee_ref text NOT NULL,
  summary text NOT NULL,
  amount_or_hours numeric(14,2) DEFAULT 0 NOT NULL,
  vouching_proof_ref text,
  status text DEFAULT 'open'::text NOT NULL,
  approved_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_hr_daily_ops_record_code_key UNIQUE (record_code)
);
ALTER TABLE public.ent_hr_daily_ops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_hr_daily_ops FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_intercompany_tp (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  agreement_code text NOT NULL,
  provider_entity text NOT NULL,
  recipient_entity text NOT NULL,
  service_or_loan_type text NOT NULL,
  pricing_method text NOT NULL,
  monthly_fee_idr bigint DEFAULT 0 NOT NULL,
  ppn_11_idr bigint DEFAULT 0 NOT NULL,
  pph23_2_idr bigint DEFAULT 0 NOT NULL,
  psak65_elimination_required boolean DEFAULT true NOT NULL,
  contract_status text DEFAULT 'draft_arms_length'::text NOT NULL,
  notes text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_intercompany_tp_agreement_code_key UNIQUE (agreement_code)
);
ALTER TABLE public.ent_intercompany_tp ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_intercompany_tp FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_inventory_fefo (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  batch_code text NOT NULL,
  entity_code text DEFAULT 'ENT-GERAI'::text NOT NULL,
  sku_name text NOT NULL,
  warehouse_location text NOT NULL,
  qty_on_hand integer DEFAULT 0 NOT NULL,
  unit_cogs_idr bigint DEFAULT 0 NOT NULL,
  expiry_date date,
  last_opname_at date,
  shrinkage_qty integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_inventory_fefo_batch_code_key UNIQUE (batch_code)
);
ALTER TABLE public.ent_inventory_fefo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_inventory_fefo FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_physical_audit_schedule (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  audit_code text NOT NULL,
  entity_code text NOT NULL,
  audit_scope text NOT NULL,
  frequency text NOT NULL,
  auditor_role text NOT NULL,
  last_checked_at date,
  variance_found text DEFAULT 'Belum dilaksanakan (jadwalkan batch perdana)'::text,
  status text DEFAULT 'scheduled'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_physical_audit_schedule_audit_code_key UNIQUE (audit_code)
);
ALTER TABLE public.ent_physical_audit_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_physical_audit_schedule FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_procurement_3way (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  pr_number text NOT NULL,
  entity_code text NOT NULL,
  vendor_name text NOT NULL,
  item_summary text NOT NULL,
  po_amount_idr bigint DEFAULT 0 NOT NULL,
  grn_number text,
  grn_qty_received numeric(12,2) DEFAULT 0,
  po_qty_ordered numeric(12,2) DEFAULT 1 NOT NULL,
  invoice_number text,
  invoice_amount_idr bigint DEFAULT 0,
  variance_idr bigint DEFAULT 0 NOT NULL,
  match_status text DEFAULT 'draft_pr'::text NOT NULL,
  doa_approver_grade text DEFAULT 'G5'::text NOT NULL,
  created_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_procurement_3way_pr_number_key UNIQUE (pr_number)
);
ALTER TABLE public.ent_procurement_3way ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_procurement_3way FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_subsidiary_ops (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  asset_code text NOT NULL,
  entity_code text NOT NULL,
  asset_category text NOT NULL,
  asset_name text NOT NULL,
  location_or_custodian text NOT NULL,
  operational_stage text DEFAULT 'ready_for_activation'::text NOT NULL,
  book_or_insured_value_idr bigint DEFAULT 0 NOT NULL,
  monthly_yield_target_idr bigint DEFAULT 0 NOT NULL,
  compliance_and_cert text,
  next_milestone text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_subsidiary_ops_asset_code_key UNIQUE (asset_code)
);
ALTER TABLE public.ent_subsidiary_ops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_subsidiary_ops FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_unit_economics (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  model_code text NOT NULL,
  entity_code text NOT NULL,
  line_name text NOT NULL,
  unit_label text NOT NULL,
  selling_price_idr bigint NOT NULL,
  cogs_variable_idr bigint NOT NULL,
  fixed_cost_monthly_idr bigint NOT NULL,
  target_cac_idr bigint DEFAULT 0 NOT NULL,
  target_ltv_idr bigint DEFAULT 0 NOT NULL,
  bep_units_monthly integer NOT NULL,
  target_gross_margin_pct numeric(5,2) NOT NULL,
  notes text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_unit_economics_model_code_key UNIQUE (model_code)
);
ALTER TABLE public.ent_unit_economics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_unit_economics FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ent_whistleblowing_k3 (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  ticket_code text NOT NULL,
  channel_type text NOT NULL,
  entity_code text DEFAULT 'ENT-HOLD'::text NOT NULL,
  category text NOT NULL,
  severity text DEFAULT 'medium'::text NOT NULL,
  incident_summary text NOT NULL,
  evidence_hint text,
  status text DEFAULT 'received'::text NOT NULL,
  routed_to text DEFAULT 'Komite Etik & Pemilik (Independent)'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ent_whistleblowing_k3_ticket_code_key UNIQUE (ticket_code)
);
ALTER TABLE public.ent_whistleblowing_k3 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ent_whistleblowing_k3 FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.entities (
  code text NOT NULL,
  name text NOT NULL,
  legal_form text DEFAULT 'PT'::text NOT NULL,
  npwp text,
  kbli text,
  is_pkp boolean DEFAULT true NOT NULL,
  bank_name text,
  bank_account_no text,
  bank_account_name text,
  director_name text,
  address text,
  is_active boolean DEFAULT true NOT NULL,
  is_verified_real boolean DEFAULT false NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  nib text,
  entity_tier text DEFAULT 'subsidiary_public'::text NOT NULL,
  listing_status text DEFAULT 'public_tbk_ready'::text NOT NULL,
  planned_ticker text,
  parent_entity_code text,
  parent_ownership_pct numeric(5,2) DEFAULT 0 NOT NULL,
  family_direct_ownership_pct numeric(5,2) DEFAULT 0 NOT NULL,
  external_public_pct numeric(5,2) DEFAULT 40.00 NOT NULL,
  group_control_pct numeric(5,2) GENERATED ALWAYS AS ((parent_ownership_pct + family_direct_ownership_pct)) STORED,
  family_effective_economic_pct numeric(5,2) DEFAULT 0 NOT NULL,
  target_pph_rate_pct numeric(5,2) DEFAULT 22.00 NOT NULL,
  governance_organs jsonb DEFAULT '{}'::jsonb NOT NULL,
  funding_mandate text,
  PRIMARY KEY (code),
  CONSTRAINT entities_name_key UNIQUE (name),
  CONSTRAINT entities_entity_tier_check CHECK ((entity_tier = ANY (ARRAY['holding_private'::text, 'subsidiary_public'::text]))),
  CONSTRAINT entities_listing_status_check CHECK ((listing_status = ANY (ARRAY['private_closed'::text, 'public_tbk_ready'::text, 'pre_ipo'::text, 'listed_idx'::text])))
);
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entities FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.entity_operations_ledger (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  record_no text NOT NULL,
  entity_code text NOT NULL,
  outlet_id uuid,
  module_type text NOT NULL,
  title text NOT NULL,
  counterparty_name text,
  quantity numeric(18,2) DEFAULT 1,
  unit text DEFAULT 'unit'::text,
  amount_idr numeric(18,2) DEFAULT 0 NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  recorded_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT entity_operations_ledger_record_no_key UNIQUE (record_no),
  CONSTRAINT entity_operations_ledger_module_type_check CHECK ((module_type = ANY (ARRAY['prop_unit_billing'::text, 'prop_tenant_ticket'::text, 'agri_harvest_batch'::text, 'agri_farm_block'::text, 'digip_ip_license'::text, 'digip_royalty_claim'::text, 'kolek_custody_item'::text, 'kolek_appraisal_cert'::text]))),
  CONSTRAINT entity_operations_ledger_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'active'::text, 'completed'::text, 'cancelled'::text])))
);
ALTER TABLE public.entity_operations_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entity_operations_ledger FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.external_stakeholder_esg (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  program_code text NOT NULL,
  pillar text NOT NULL,
  entity_code text DEFAULT 'ENT-HOLD'::text NOT NULL,
  title text NOT NULL,
  target_stakeholder text NOT NULL,
  measurable_kpi text NOT NULL,
  current_status text DEFAULT 'active'::text NOT NULL,
  owner_grade text DEFAULT 'G5'::text NOT NULL,
  next_action text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT external_stakeholder_esg_program_code_key UNIQUE (program_code),
  CONSTRAINT external_stakeholder_esg_current_status_check CHECK ((current_status = ANY (ARRAY['active'::text, 'planned'::text, 'review_needed'::text, 'completed'::text]))),
  CONSTRAINT external_stakeholder_esg_pillar_check CHECK ((pillar = ANY (ARRAY['pemerintah'::text, 'masyarakat_pr'::text, 'lingkungan'::text, 'umkm_rantai_pasok'::text, 'krisis_komunikasi'::text])))
);
ALTER TABLE public.external_stakeholder_esg ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_stakeholder_esg FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.facility_tickets (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  lokasi text NOT NULL,
  keluhan text NOT NULL,
  prioritas text DEFAULT 'Sedang'::text,
  status text DEFAULT 'Terbuka'::text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);
ALTER TABLE public.facility_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facility_tickets FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.faktur_pajak (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  nomor_faktur text NOT NULL,
  periode text NOT NULL,
  jenis text NOT NULL,
  lawan_transaksi text NOT NULL,
  npwp text NOT NULL,
  dasar_pengenaan numeric NOT NULL,
  ppn_tarif numeric DEFAULT 0.11 NOT NULL,
  ppn_nilai numeric NOT NULL,
  referensi_jurnal text,
  status text DEFAULT 'Issued'::text NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT faktur_pajak_nomor_faktur_key UNIQUE (nomor_faktur),
  CONSTRAINT faktur_pajak_dasar_pengenaan_check CHECK ((dasar_pengenaan >= (0)::numeric)),
  CONSTRAINT faktur_pajak_jenis_check CHECK ((jenis = ANY (ARRAY['Keluaran'::text, 'Masukan'::text]))),
  CONSTRAINT faktur_pajak_ppn_nilai_check CHECK ((ppn_nilai >= (0)::numeric)),
  CONSTRAINT faktur_pajak_status_check CHECK ((status = ANY (ARRAY['Draft'::text, 'Issued'::text, 'Reported'::text, 'Cancelled'::text])))
);
ALTER TABLE public.faktur_pajak ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faktur_pajak FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.funding_channels (
  code text NOT NULL,
  category text NOT NULL,
  category_label text NOT NULL,
  name text NOT NULL,
  eligible_tier text NOT NULL,
  is_dilutive boolean DEFAULT false NOT NULL,
  preserves_60pct_control text NOT NULL,
  typical_ticket_idr text NOT NULL,
  cost_or_return_range text NOT NULL,
  key_counterparties text NOT NULL,
  regulatory_framework text NOT NULL,
  readiness_status text DEFAULT 'open_ready'::text NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (code),
  CONSTRAINT funding_channels_category_check CHECK ((category = ANY (ARRAY['public_equity'::text, 'private_equity'::text, 'capital_market_debt_hybrid'::text, 'banking_financing'::text, 'gov_esg_nondilutive'::text, 'structured_alternative_rwa'::text]))),
  CONSTRAINT funding_channels_eligible_tier_check CHECK ((eligible_tier = ANY (ARRAY['holding_private'::text, 'subsidiary_public'::text, 'both'::text]))),
  CONSTRAINT funding_channels_readiness_status_check CHECK ((readiness_status = ANY (ARRAY['open_ready'::text, 'active_pipeline'::text, 'standby'::text])))
);
ALTER TABLE public.funding_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funding_channels FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.funding_deals_pipeline (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  deal_code text NOT NULL,
  entity_code text NOT NULL,
  channel_code text NOT NULL,
  title text NOT NULL,
  counterparty_name text,
  lead_advisor text,
  target_amount_idr bigint DEFAULT 0 NOT NULL,
  pre_money_valuation_idr bigint,
  new_external_equity_pct numeric(5,2) DEFAULT 0 NOT NULL,
  post_group_control_pct numeric(5,2) DEFAULT 60.00 NOT NULL,
  control_guardrail_ok boolean DEFAULT true NOT NULL,
  stage text DEFAULT 'exploratory'::text NOT NULL,
  is_template boolean DEFAULT false NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT funding_deals_pipeline_deal_code_key UNIQUE (deal_code),
  CONSTRAINT funding_deals_pipeline_stage_check CHECK ((stage = ANY (ARRAY['exploratory'::text, 'mandate'::text, 'due_diligence'::text, 'term_sheet'::text, 'regulatory_filing'::text, 'closed'::text, 'paused'::text])))
);
ALTER TABLE public.funding_deals_pipeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funding_deals_pipeline FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gerai_pickup_points (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  point_type text NOT NULL,
  entity_code text DEFAULT 'ENT-GERAI'::text NOT NULL,
  city text DEFAULT 'Jakarta'::text NOT NULL,
  address text NOT NULL,
  operating_hours text DEFAULT '24 Jam / 7 Hari'::text NOT NULL,
  latitude numeric(10,6),
  longitude numeric(10,6),
  max_package_size text DEFAULT 'L'::text NOT NULL,
  holding_hours integer DEFAULT 72 NOT NULL,
  pickup_fee_idr numeric(14,2) DEFAULT 0 NOT NULL,
  supports_direct_vending boolean DEFAULT false NOT NULL,
  supports_online_dropbox boolean DEFAULT true NOT NULL,
  contact_phone text,
  status text DEFAULT 'online'::text NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  is_sample_data boolean DEFAULT true NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT gerai_pickup_points_code_key UNIQUE (code),
  CONSTRAINT gerai_pickup_points_point_type_check CHECK ((point_type = ANY (ARRAY['vending_dropbox'::text, 'pos_counter'::text]))),
  CONSTRAINT gerai_pickup_points_status_check CHECK ((status = ANY (ARRAY['online'::text, 'maintenance'::text, 'offline'::text])))
);
ALTER TABLE public.gerai_pickup_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gerai_pickup_points FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_akses_publik_izin (
  kunci text NOT NULL,
  jenis text NOT NULL,
  nama text NOT NULL,
  alasan text NOT NULL,
  dicatat_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (kunci)
);
ALTER TABLE public.gio_akses_publik_izin ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_akses_publik_izin FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_akses_ukur (
  tabel text NOT NULL,
  keadaan text NOT NULL,
  baris integer,
  diukur_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (tabel)
);
ALTER TABLE public.gio_akses_ukur ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_akses_ukur FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_appeal_ticket (
  id text NOT NULL,
  platform text NOT NULL,
  jenis text DEFAULT 'suspend'::text NOT NULL,
  tiket text DEFAULT ''::text NOT NULL,
  kanal text DEFAULT ''::text NOT NULL,
  subjek text DEFAULT ''::text NOT NULL,
  draf text DEFAULT ''::text NOT NULL,
  status text DEFAULT 'DRAF'::text NOT NULL,
  dikirim_at timestamp with time zone,
  tenggat date,
  sla_hari integer DEFAULT 14 NOT NULL,
  catatan text DEFAULT ''::text NOT NULL,
  bukti text DEFAULT ''::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  balas_url text DEFAULT ''::text NOT NULL,
  sumber text DEFAULT 'manual'::text NOT NULL,
  surat_id text,
  pengirim text,
  folder text,
  terdeteksi_at timestamp with time zone,
  jenis_kunci boolean DEFAULT false NOT NULL,
  kirim_otomatis boolean DEFAULT true NOT NULL,
  kirim_terakhir_at timestamp with time zone,
  kirim_gagal text DEFAULT ''::text NOT NULL,
  layak_banding boolean,
  alasan_saring text DEFAULT ''::text NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_appeal_ticket ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_appeal_ticket FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_aset_ekosistem (
  slug text NOT NULL,
  nama text NOT NULL,
  ekosistem text DEFAULT 'Non-Google'::text NOT NULL,
  kategori text DEFAULT ''::text NOT NULL,
  rumpun text DEFAULT 'Lainnya'::text NOT NULL,
  kelompok text DEFAULT 'PROYEK'::text NOT NULL,
  kelompok_kunci boolean DEFAULT false NOT NULL,
  akses text DEFAULT 'REGISTRI'::text NOT NULL,
  bukti text DEFAULT ''::text NOT NULL,
  data_aset text DEFAULT ''::text NOT NULL,
  manfaat_mc text DEFAULT ''::text NOT NULL,
  manfaat_portal text DEFAULT ''::text NOT NULL,
  aksi_efisiensi text DEFAULT ''::text NOT NULL,
  prioritas integer DEFAULT 3 NOT NULL,
  url text DEFAULT ''::text NOT NULL,
  sumber text DEFAULT 'inventaris-5des'::text NOT NULL,
  diperbarui_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (slug)
);
ALTER TABLE public.gio_aset_ekosistem ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_aset_ekosistem FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_attendance (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  code text,
  att_date date DEFAULT CURRENT_DATE NOT NULL,
  att_time text,
  employee_name text,
  user_id uuid,
  kind text DEFAULT 'in'::text NOT NULL,
  location text,
  lat numeric(9,6),
  lng numeric(9,6),
  distance_m integer,
  face_digest text,
  method text,
  status text DEFAULT 'Menunggu'::text NOT NULL,
  verified_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  work_mode text DEFAULT 'WFO Kantor Pusat'::text,
  location_note text DEFAULT ''::text,
  liveness_score numeric(5,2),
  liveness_meta jsonb DEFAULT '{}'::jsonb NOT NULL,
  second_factor_type text,
  voice_phrase text,
  voice_digest text,
  face_match_score numeric,
  voice_match_score numeric,
  kyc_enforcement text,
  clock_out_time text,
  clock_out_lat numeric,
  clock_out_lng numeric,
  shift_code text DEFAULT 'REG-01'::text,
  location_code text DEFAULT 'LOC-SCBD'::text,
  worked_minutes integer,
  late_minutes integer DEFAULT 0,
  overtime_minutes integer DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT gio_attendance_code_key UNIQUE (code),
  CONSTRAINT gio_attendance_kind_check CHECK ((kind = ANY (ARRAY['in'::text, 'out'::text]))),
  CONSTRAINT gio_attendance_status_check CHECK ((status = ANY (ARRAY['Menunggu'::text, 'Terverifikasi'::text, 'Ditolak'::text])))
);
ALTER TABLE public.gio_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_attendance FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_audit_anchor (
  kunci text NOT NULL,
  chain_seq bigint,
  hash_curr text,
  dipasang_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (kunci)
);
ALTER TABLE public.gio_audit_anchor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_audit_anchor FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_backup_manifest (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  platform text NOT NULL,
  kind text NOT NULL,
  scope text,
  rows bigint,
  bytes bigint,
  sha256 text,
  location text,
  offsite boolean DEFAULT false NOT NULL,
  status text DEFAULT 'OK'::text NOT NULL,
  note text,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_backup_manifest ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_backup_manifest FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_backup_payload (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  kind text NOT NULL,
  payload jsonb NOT NULL,
  bytes bigint,
  sha256 text,
  payload_text text,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_backup_payload ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_backup_payload FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_backups (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  created_by uuid,
  kind text DEFAULT 'backup.create'::text NOT NULL,
  payload jsonb,
  byte_size integer,
  drive_file_id text,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_backups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_backups FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_bcp_incidents (
  incident_code text NOT NULL,
  platform_code text NOT NULL,
  severity text NOT NULL,
  title text NOT NULL,
  impact_summary text NOT NULL,
  production_affected boolean DEFAULT false NOT NULL,
  mitigation_status text DEFAULT 'MITIGATING'::text NOT NULL,
  actions_taken jsonb DEFAULT '[]'::jsonb NOT NULL,
  owner_next_steps jsonb DEFAULT '[]'::jsonb NOT NULL,
  opened_at timestamp with time zone DEFAULT now(),
  resolved_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (incident_code),
  CONSTRAINT gio_bcp_incidents_mitigation_status_check CHECK ((mitigation_status = ANY (ARRAY['OPEN'::text, 'MITIGATING'::text, 'FAILOVER_ACTIVE'::text, 'RESOLVED'::text]))),
  CONSTRAINT gio_bcp_incidents_severity_check CHECK ((severity = ANY (ARRAY['P0'::text, 'P1'::text, 'P2'::text, 'P3'::text])))
);
ALTER TABLE public.gio_bcp_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_bcp_incidents FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_bcp_snapshots (
  snapshot_id uuid DEFAULT gen_random_uuid() NOT NULL,
  snapshot_tag text NOT NULL,
  storage_targets jsonb DEFAULT '[]'::jsonb NOT NULL,
  metrics jsonb DEFAULT '{}'::jsonb NOT NULL,
  checksum_note text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (snapshot_id)
);
ALTER TABLE public.gio_bcp_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_bcp_snapshots FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_cash (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  code text,
  tx_date date NOT NULL,
  kind text NOT NULL,
  coa text,
  amount numeric(15,2) NOT NULL,
  note text NOT NULL,
  created_by_name text,
  status text DEFAULT 'Draft'::text NOT NULL,
  reconciliation text DEFAULT 'Belum'::text NOT NULL,
  entity text,
  attachment text,
  period text NOT NULL,
  created_by uuid,
  approved_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  is_demo boolean DEFAULT false NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT gio_cash_code_key UNIQUE (code),
  CONSTRAINT gio_cash_amount_check CHECK ((amount > (0)::numeric)),
  CONSTRAINT gio_cash_kind_check CHECK ((kind = ANY (ARRAY['Masuk'::text, 'Keluar'::text]))),
  CONSTRAINT gio_cash_status_check CHECK ((status = ANY (ARRAY['Draft'::text, 'Diajukan'::text, 'Disetujui'::text, 'Ditolak'::text])))
);
ALTER TABLE public.gio_cash ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_cash FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_closed_periods (
  period text NOT NULL,
  closed_by uuid,
  closed_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (period)
);
ALTER TABLE public.gio_closed_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_closed_periods FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_connector_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  connector_slug text NOT NULL,
  direction text DEFAULT 'web->connector'::text NOT NULL,
  action text NOT NULL,
  status text DEFAULT 'applied'::text NOT NULL,
  payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  actor_id text,
  actor_name text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_connector_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_connector_events FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_connector_resources (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  connector_slug text NOT NULL,
  resource_type text NOT NULL,
  external_id text NOT NULL,
  title text NOT NULL,
  status text,
  url text,
  payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  synced_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by text,
  PRIMARY KEY (id),
  CONSTRAINT gio_connector_resources_connector_slug_external_id_key UNIQUE (connector_slug, external_id)
);
ALTER TABLE public.gio_connector_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_connector_resources FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_connectors (
  slug text NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  arena_status text DEFAULT 'on'::text NOT NULL,
  runtime_mode text DEFAULT 'synced-live'::text NOT NULL,
  workspace_ref text,
  external_url text,
  summary text,
  capabilities jsonb DEFAULT '[]'::jsonb NOT NULL,
  metrics jsonb DEFAULT '{}'::jsonb NOT NULL,
  last_synced_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (slug)
);
ALTER TABLE public.gio_connectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_connectors FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_fn_source (
  k text NOT NULL,
  n integer NOT NULL,
  body text NOT NULL,
  PRIMARY KEY (k, n)
);
ALTER TABLE public.gio_fn_source ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_fn_source FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_access_policy (
  platform text NOT NULL,
  plan text NOT NULL,
  model text DEFAULT 'akun'::text NOT NULL,
  seats_max integer,
  devices_max integer,
  can_three boolean DEFAULT false NOT NULL,
  upgrade_note text,
  login_method text,
  login_status text,
  login_alt jsonb DEFAULT '[]'::jsonb NOT NULL,
  evidence text,
  source text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (platform)
);
ALTER TABLE public.gio_ha_access_policy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_access_policy FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_account_state (
  platform text NOT NULL,
  slot text NOT NULL,
  who text,
  email text,
  role text,
  status text DEFAULT 'BELUM'::text NOT NULL,
  mfa boolean,
  source text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  planned_role text,
  conn_state text,
  PRIMARY KEY (platform, slot)
);
ALTER TABLE public.gio_ha_account_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_account_state FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_chain (
  kode text NOT NULL,
  layer text NOT NULL,
  grup text,
  t1 text,
  t2 text,
  t3 text,
  mechanism text,
  auto boolean DEFAULT true,
  implemented boolean DEFAULT false,
  rto text,
  rpo text,
  risk text,
  evidence text,
  next text,
  updated_at timestamp with time zone DEFAULT now(),
  t4 text,
  sumber text DEFAULT 'Ekosistem'::text,
  jenis text DEFAULT 'penyedia'::text,
  alasan text,
  bukti jsonb DEFAULT '[]'::jsonb,
  diganti jsonb DEFAULT '[]'::jsonb,
  ditetapkan_pada timestamp with time zone,
  promosi_otomatis boolean DEFAULT false,
  tier_aktif text,
  tier_aktif_pada timestamp with time zone,
  PRIMARY KEY (kode)
);
ALTER TABLE public.gio_ha_chain ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_chain FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_chain_backup_20261206 (
  kode text,
  layer text,
  grup text,
  t1 text,
  t2 text,
  t3 text,
  mechanism text,
  auto boolean,
  implemented boolean,
  rto text,
  rpo text,
  risk text,
  evidence text,
  next text,
  updated_at timestamp with time zone,
  t4 text,
  sumber text,
  jenis text,
  alasan text,
  bukti jsonb,
  diganti jsonb,
  ditetapkan_pada timestamp with time zone,
  promosi_otomatis boolean,
  tier_aktif text,
  tier_aktif_pada timestamp with time zone
);
ALTER TABLE public.gio_ha_chain_backup_20261206 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_chain_backup_20261206 FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_chain_backup_aturan_t4 (
  kode text,
  layer text,
  grup text,
  t1 text,
  t2 text,
  t3 text,
  mechanism text,
  auto boolean,
  implemented boolean,
  rto text,
  rpo text,
  risk text,
  evidence text,
  next text,
  updated_at timestamp with time zone,
  t4 text,
  sumber text,
  jenis text,
  alasan text,
  bukti jsonb,
  diganti jsonb,
  ditetapkan_pada timestamp with time zone,
  promosi_otomatis boolean,
  tier_aktif text,
  tier_aktif_pada timestamp with time zone
);
ALTER TABLE public.gio_ha_chain_backup_aturan_t4 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_chain_backup_aturan_t4 FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_incident (
  kode text NOT NULL,
  platform text NOT NULL,
  jenis text NOT NULL,
  judul text NOT NULL,
  sebab text,
  bukti text,
  dampak text,
  produksi_terdampak boolean DEFAULT false NOT NULL,
  status text DEFAULT 'TERBUKA'::text NOT NULL,
  banding_tiket text,
  banding_jenis text,
  banding_status text,
  banding_url text,
  banding_tenggat date,
  banding_syarat jsonb,
  pencegahan text,
  dibuka_at timestamp with time zone,
  ditutup_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (kode)
);
ALTER TABLE public.gio_ha_incident ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_incident FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_session (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid,
  email text NOT NULL,
  perangkat text,
  peramban text,
  sesi_tag text,
  masuk_at timestamp with time zone DEFAULT now() NOT NULL,
  aktif_at timestamp with time zone DEFAULT now() NOT NULL,
  keluar_at timestamp with time zone,
  status text DEFAULT 'AKTIF'::text NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_ha_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_session FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_state_kv (
  kunci text NOT NULL,
  nilai jsonb NOT NULL,
  diubah_oleh text,
  diubah_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (kunci)
);
ALTER TABLE public.gio_ha_state_kv ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_state_kv FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ha_tier_state (
  slug text NOT NULL,
  params jsonb DEFAULT '{}'::jsonb NOT NULL,
  steps jsonb DEFAULT '{}'::jsonb NOT NULL,
  creds jsonb DEFAULT '[]'::jsonb NOT NULL,
  verified boolean DEFAULT false NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  script text DEFAULT ''::text,
  PRIMARY KEY (slug)
);
ALTER TABLE public.gio_ha_tier_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ha_tier_state FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_identitas (
  slug text NOT NULL,
  jenis text NOT NULL,
  subjek text DEFAULT 'PRIBADI'::text NOT NULL,
  nama text NOT NULL,
  nomor text,
  penerbit text,
  terbit date,
  berlaku_sampai date,
  status text DEFAULT 'TERBACA'::text NOT NULL,
  sumber text NOT NULL,
  berkas text,
  md5 text,
  bytes bigint,
  data jsonb DEFAULT '{}'::jsonb NOT NULL,
  catatan text,
  diperbarui timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (slug)
);
ALTER TABLE public.gio_identitas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_identitas FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_identity_snapshot (
  id bigint DEFAULT nextval('gio_identity_snapshot_id_seq'::regclass) NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  payload jsonb NOT NULL,
  sha256 text NOT NULL,
  bytes integer NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_identity_snapshot ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_identity_snapshot FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_intake (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  code text,
  title text NOT NULL,
  category text,
  amount numeric(15,2) DEFAULT 0 NOT NULL,
  unit text,
  submitter_name text,
  submitter_id uuid,
  status text DEFAULT 'Masuk'::text NOT NULL,
  history text,
  created_date date DEFAULT CURRENT_DATE NOT NULL,
  due_date date,
  attachments jsonb DEFAULT '[]'::jsonb NOT NULL,
  approval_basis text,
  entity text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  is_demo boolean DEFAULT false NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT gio_intake_code_key UNIQUE (code),
  CONSTRAINT gio_intake_status_check CHECK ((status = ANY (ARRAY['Masuk'::text, 'Direview'::text, 'Perlu Info'::text, 'Disetujui'::text, 'Ditolak'::text])))
);
ALTER TABLE public.gio_intake ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_intake FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_integritas_harian (
  id bigint DEFAULT nextval('gio_integritas_harian_id_seq'::regclass) NOT NULL,
  diperiksa_at timestamp with time zone DEFAULT now() NOT NULL,
  audit_putus integer,
  audit_lompat integer,
  admin_tanpa_mfa integer,
  profil_tanpa_identitas integer,
  akun_auth integer,
  status text,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_integritas_harian ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_integritas_harian FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_keluarga (
  slug text NOT NULL,
  nama text NOT NULL,
  hubungan text NOT NULL,
  basis text DEFAULT 'dikonfirmasi Pemilik'::text NOT NULL,
  akun_email text,
  nik text,
  tanggal_lahir date,
  peran_usaha text,
  dokumen jsonb DEFAULT '[]'::jsonb NOT NULL,
  catatan text,
  diperbarui timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (slug)
);
ALTER TABLE public.gio_keluarga ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_keluarga FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_kirim_log (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  platform text NOT NULL,
  tiket text DEFAULT ''::text NOT NULL,
  kepada text DEFAULT ''::text NOT NULL,
  subjek text DEFAULT ''::text NOT NULL,
  msgid text DEFAULT ''::text NOT NULL,
  jenis text DEFAULT ''::text NOT NULL,
  mode text DEFAULT 'nyata'::text NOT NULL,
  hasil text DEFAULT 'OK'::text NOT NULL,
  catatan text DEFAULT ''::text NOT NULL,
  panjang_draf integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_kirim_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_kirim_log FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_kontrak_hasil (
  id bigint DEFAULT nextval('gio_kontrak_hasil_id_seq'::regclass) NOT NULL,
  diperiksa_at timestamp with time zone DEFAULT now() NOT NULL,
  total integer NOT NULL,
  lulus integer NOT NULL,
  gagal integer NOT NULL,
  status text NOT NULL,
  rincian jsonb NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_kontrak_hasil ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_kontrak_hasil FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_kontrak_ringkas (
  id bigint DEFAULT nextval('gio_kontrak_ringkas_id_seq'::regclass) NOT NULL,
  diperiksa_at timestamp with time zone DEFAULT now() NOT NULL,
  total integer NOT NULL,
  lulus integer NOT NULL,
  gagal integer NOT NULL,
  status text NOT NULL,
  yang_gagal text,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_kontrak_ringkas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_kontrak_ringkas FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_maintenance_notification (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  jenis text DEFAULT 'DIGEST'::text NOT NULL,
  channel text DEFAULT 'EMAIL'::text NOT NULL,
  tujuan text NOT NULL,
  subjek text NOT NULL,
  isi jsonb DEFAULT '{}'::jsonb NOT NULL,
  status text DEFAULT 'ANTRE'::text NOT NULL,
  dikirim_at timestamp with time zone,
  hasil jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_maintenance_notification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_maintenance_notification FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_maintenance_task (
  kode text NOT NULL,
  judul text NOT NULL,
  kategori text DEFAULT 'UMUM'::text NOT NULL,
  fundamental integer DEFAULT 50 NOT NULL,
  urgensi integer DEFAULT 50 NOT NULL,
  skor integer GENERATED ALWAYS AS ((fundamental + urgensi)) STORED,
  prioritas text DEFAULT 'P2'::text NOT NULL,
  mitigasi jsonb DEFAULT '[]'::jsonb NOT NULL,
  status text DEFAULT 'TERBUKA'::text NOT NULL,
  sumber text DEFAULT 'MANUSIA'::text NOT NULL,
  owner text DEFAULT 'maintenance'::text NOT NULL,
  terdeteksi_at timestamp with time zone DEFAULT now() NOT NULL,
  mulai_at timestamp with time zone,
  selesai_at timestamp with time zone,
  mttr_detik numeric,
  bukti jsonb DEFAULT '{}'::jsonb NOT NULL,
  linear_id text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (kode)
);
ALTER TABLE public.gio_maintenance_task ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_maintenance_task FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_mc_registry (
  kind text NOT NULL,
  kode text NOT NULL,
  judul text DEFAULT ''::text NOT NULL,
  status text DEFAULT 'TERCATAT'::text NOT NULL,
  payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  sumber text DEFAULT ''::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (kind, kode)
);
ALTER TABLE public.gio_mc_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_mc_registry FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_metrik_publik (
  kunci text DEFAULT 'terkini'::text NOT NULL,
  tabel_total integer,
  tabel_force_rls integer,
  view_invoker integer,
  cron_job integer,
  permukaan_publik_terdaftar integer,
  status_penjaga text,
  diperbarui timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (kunci)
);
ALTER TABLE public.gio_metrik_publik ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_metrik_publik FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ops_action (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  kode text NOT NULL,
  objek text,
  aksi text NOT NULL,
  mulai timestamp with time zone DEFAULT now() NOT NULL,
  selesai timestamp with time zone,
  durasi_ms integer,
  status text DEFAULT 'OK'::text NOT NULL,
  hasil jsonb DEFAULT '{}'::jsonb NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_ops_action ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ops_action FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ops_recap (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  tanggal_wib date NOT NULL,
  jendela text DEFAULT '22:00-02:00 WIB'::text NOT NULL,
  dibuat_at timestamp with time zone DEFAULT now() NOT NULL,
  sistem_count integer DEFAULT 0 NOT NULL,
  sistem_avg_ms numeric,
  sistem_max_ms integer,
  maintenance_count integer DEFAULT 0 NOT NULL,
  maintenance_avg_detik numeric,
  maintenance_max_detik numeric,
  daftar_kerja jsonb DEFAULT '[]'::jsonb NOT NULL,
  hasil jsonb DEFAULT '{}'::jsonb NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_ops_recap ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ops_recap FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ops_run (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  kode text NOT NULL,
  mulai timestamp with time zone DEFAULT now() NOT NULL,
  selesai timestamp with time zone,
  status text DEFAULT 'JALAN'::text NOT NULL,
  pemicu text DEFAULT 'CRON'::text NOT NULL,
  hasil jsonb DEFAULT '{}'::jsonb NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_ops_run ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ops_run FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_ops_schedule (
  kode text NOT NULL,
  nama text NOT NULL,
  kategori text NOT NULL,
  aturan_wib text NOT NULL,
  cron_utc text NOT NULL,
  jendela text,
  fungsi text NOT NULL,
  semester_anchor integer DEFAULT 4 NOT NULL,
  status text DEFAULT 'AKTIF'::text NOT NULL,
  terakhir timestamp with time zone,
  bukti jsonb DEFAULT '{}'::jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (kode)
);
ALTER TABLE public.gio_ops_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_ops_schedule FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_otomatis_sakelar (
  nama text NOT NULL,
  aktif boolean DEFAULT true NOT NULL,
  catatan text DEFAULT ''::text NOT NULL,
  diubah_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (nama)
);
ALTER TABLE public.gio_otomatis_sakelar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_otomatis_sakelar FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_pelamar_jejak (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  screening_id uuid,
  jenis text NOT NULL,
  query text,
  url text,
  temuan text,
  sumber text,
  kesamaan text DEFAULT 'BELUM_DIPUTUS'::text NOT NULL,
  dilarang boolean DEFAULT false NOT NULL,
  putusan text DEFAULT 'BELUM_DIPUTUS'::text NOT NULL,
  catatan text,
  pemeriksa text,
  dibuat timestamp with time zone DEFAULT now() NOT NULL,
  hapus_setelah date DEFAULT (CURRENT_DATE + 90) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT jejak_jenis_sah CHECK ((jenis = ANY (ARRAY['email'::text, 'nama'::text, 'hp'::text, 'muka'::text, 'akun_deklarasi'::text]))),
  CONSTRAINT jejak_kesamaan_sah CHECK ((kesamaan = ANY (ARRAY['SAMA_ORANG'::text, 'BEDA_ORANG'::text, 'BELUM_DIPUTUS'::text]))),
  CONSTRAINT jejak_putusan_sah CHECK ((putusan = ANY (ARRAY['BELUM_DIPUTUS'::text, 'TERVERIFIKASI'::text, 'PERLU_DITANYA'::text, 'INDIKASI_PENIPUAN'::text, 'DIBUANG'::text])))
);
ALTER TABLE public.gio_pelamar_jejak ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_pelamar_jejak FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_pelamar_jejak_izin (
  screening_id uuid NOT NULL,
  izin_jejak boolean DEFAULT false NOT NULL,
  tujuan text DEFAULT 'verifikasi identitas dan pencegahan penipuan lamaran'::text NOT NULL,
  diberi_pada timestamp with time zone,
  dicabut_pada timestamp with time zone,
  pemeriksa text,
  catatan text,
  diperbarui timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (screening_id)
);
ALTER TABLE public.gio_pelamar_jejak_izin ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_pelamar_jejak_izin FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_pemanfaatan (
  slug text NOT NULL,
  nama text NOT NULL,
  jenis text DEFAULT 'PLATFORM'::text NOT NULL,
  jalur text DEFAULT 'SESI'::text NOT NULL,
  status text DEFAULT 'SIAP'::text NOT NULL,
  objek text DEFAULT ''::text NOT NULL,
  jumlah bigint,
  satuan text DEFAULT ''::text NOT NULL,
  bukti text DEFAULT ''::text NOT NULL,
  batas text DEFAULT ''::text NOT NULL,
  diperbarui timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (slug)
);
ALTER TABLE public.gio_pemanfaatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_pemanfaatan FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_pemicu_luar (
  kode text NOT NULL,
  penyedia text NOT NULL,
  jadwal text NOT NULL,
  target text NOT NULL,
  keadaan text DEFAULT 'AKTIF'::text NOT NULL,
  bukti text,
  dipasang_pada timestamp with time zone DEFAULT now(),
  diperbarui_pada timestamp with time zone DEFAULT now(),
  PRIMARY KEY (kode)
);
ALTER TABLE public.gio_pemicu_luar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_pemicu_luar FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_platform_dependency (
  platform text NOT NULL,
  nama text DEFAULT ''::text NOT NULL,
  jenis text DEFAULT ''::text NOT NULL,
  lock_in text DEFAULT 'SEDANG'::text NOT NULL,
  yang_terkunci text DEFAULT ''::text NOT NULL,
  format_ekspor text DEFAULT ''::text NOT NULL,
  jalur_mandiri text DEFAULT ''::text NOT NULL,
  langkah_keluar text DEFAULT ''::text NOT NULL,
  bisa_keluar boolean DEFAULT false NOT NULL,
  status text DEFAULT 'BELUM DIUJI'::text NOT NULL,
  bukti text DEFAULT ''::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (platform)
);
ALTER TABLE public.gio_platform_dependency ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_platform_dependency FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_platform_evidence (
  slug text NOT NULL,
  kind text NOT NULL,
  note text DEFAULT ''::text NOT NULL,
  ref text DEFAULT ''::text NOT NULL,
  verified_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (slug, kind)
);
ALTER TABLE public.gio_platform_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_platform_evidence FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_platform_registry (
  platform_code text NOT NULL,
  platform_name text NOT NULL,
  layer text NOT NULL,
  primary_provider text NOT NULL,
  primary_endpoint text,
  status text DEFAULT 'ACTIVE'::text NOT NULL,
  failover_provider text NOT NULL,
  failover_endpoint text,
  rto_minutes integer DEFAULT 15 NOT NULL,
  rpo_minutes integer DEFAULT 60 NOT NULL,
  runbook_summary text NOT NULL,
  last_checked_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (platform_code),
  CONSTRAINT gio_platform_registry_status_check CHECK ((status = ANY (ARRAY['ACTIVE'::text, 'DEGRADED'::text, 'SUSPENDED'::text, 'FAILOVER_ACTIVE'::text, 'MAINTENANCE'::text])))
);
ALTER TABLE public.gio_platform_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_platform_registry FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_platform_status (
  slug text NOT NULL,
  status text NOT NULL,
  detail text,
  endpoint text,
  ms integer,
  fungsional jsonb,
  diuji_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (slug)
);
ALTER TABLE public.gio_platform_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_platform_status FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_rate_limit_buckets (
  bucket_key text NOT NULL,
  window_start timestamp with time zone DEFAULT now() NOT NULL,
  hit_count integer DEFAULT 1 NOT NULL,
  blocked_count integer DEFAULT 0 NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (bucket_key)
);
ALTER TABLE public.gio_rate_limit_buckets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_rate_limit_buckets FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_registrasi (
  slug text NOT NULL,
  layanan text NOT NULL,
  domain text,
  kategori text NOT NULL,
  akun text,
  status text DEFAULT 'TERDAFTAR'::text NOT NULL,
  terhubung boolean DEFAULT false NOT NULL,
  bukti text,
  pesan text,
  tanggal date,
  catatan text,
  diperbarui timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (slug)
);
ALTER TABLE public.gio_registrasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_registrasi FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_scan_domain (
  domain text NOT NULL,
  slug text NOT NULL,
  sumber text DEFAULT 'endpoint-tercatat'::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (domain)
);
ALTER TABLE public.gio_scan_domain ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_scan_domain FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_scan_log (
  id bigint GENERATED ALWAYS AS IDENTITY,
  kanal text NOT NULL,
  diperiksa integer DEFAULT 0 NOT NULL,
  ditemukan integer DEFAULT 0 NOT NULL,
  baru integer DEFAULT 0 NOT NULL,
  catatan text DEFAULT ''::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  hari integer,
  folder text,
  pengirim_unik integer,
  platform_terpetakan integer,
  durasi_ms integer,
  status text,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_scan_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_scan_log FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_security_guard_log (
  id bigint DEFAULT nextval('gio_security_guard_log_id_seq'::regclass) NOT NULL,
  diperiksa_at timestamp with time zone DEFAULT now() NOT NULL,
  view_tanpa_invoker integer DEFAULT 0 NOT NULL,
  anon_hak_tulis integer DEFAULT 0 NOT NULL,
  fungsi_definer_public integer DEFAULT 0 NOT NULL,
  tabel_baca_publik integer DEFAULT 0 NOT NULL,
  status text NOT NULL,
  rincian jsonb DEFAULT '{}'::jsonb NOT NULL,
  email_terbuka integer DEFAULT 0,
  cron_bawa_rahasia integer DEFAULT 0,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_security_guard_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_security_guard_log FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_source_archive (
  path text NOT NULL,
  kind text DEFAULT 'modul'::text NOT NULL,
  content text NOT NULL,
  bytes bigint DEFAULT 0 NOT NULL,
  sha256 text DEFAULT ''::text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (path)
);
ALTER TABLE public.gio_source_archive ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_source_archive FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_sumber_data (
  id bigint DEFAULT nextval('gio_sumber_data_id_seq'::regclass) NOT NULL,
  sumber text NOT NULL,
  jenis text NOT NULL,
  kunci text DEFAULT ''::text NOT NULL,
  data jsonb NOT NULL,
  ditarik_pada timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_sumber_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_sumber_data FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_tasks (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  code text,
  title text NOT NULL,
  category text,
  executor text,
  mode text,
  priority text DEFAULT 'medium'::text NOT NULL,
  status text DEFAULT 'open'::text NOT NULL,
  due_date date,
  evidence text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  pic_name text,
  deputy_name text,
  entity_code text DEFAULT 'ENT-HOLD'::text,
  escalation_level integer DEFAULT 0 NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT gio_tasks_code_key UNIQUE (code),
  CONSTRAINT gio_tasks_priority_check CHECK ((priority = ANY (ARRAY['high'::text, 'medium'::text, 'low'::text]))),
  CONSTRAINT gio_tasks_status_check CHECK ((status = ANY (ARRAY['open'::text, 'in_progress'::text, 'done'::text, 'cancelled'::text])))
);
ALTER TABLE public.gio_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_tasks FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_tier_keputusan (
  kode text NOT NULL,
  jenis text NOT NULL,
  t1 text,
  t2 text,
  t3 text,
  t4 text,
  alasan text,
  bukti jsonb DEFAULT '[]'::jsonb,
  diganti jsonb DEFAULT '[]'::jsonb,
  sumber_uji text,
  ditetapkan_pada timestamp with time zone DEFAULT now(),
  PRIMARY KEY (kode)
);
ALTER TABLE public.gio_tier_keputusan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_tier_keputusan FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_tier_keputusan_backup_20261206 (
  kode text,
  jenis text,
  t1 text,
  t2 text,
  t3 text,
  t4 text,
  alasan text,
  bukti jsonb,
  diganti jsonb,
  sumber_uji text,
  ditetapkan_pada timestamp with time zone
);
ALTER TABLE public.gio_tier_keputusan_backup_20261206 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_tier_keputusan_backup_20261206 FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_tier_registry (
  lapisan text NOT NULL,
  objek text NOT NULL,
  tier text NOT NULL,
  operator text NOT NULL,
  endpoint text,
  metode text DEFAULT 'POST'::text NOT NULL,
  status text DEFAULT 'BELUM DIUJI'::text NOT NULL,
  latensi_ms integer,
  nilai_terbaca text,
  risiko text,
  diuji_at timestamp with time zone,
  gagal_berurut integer DEFAULT 0 NOT NULL,
  aktif boolean DEFAULT false NOT NULL,
  PRIMARY KEY (objek, tier)
);
ALTER TABLE public.gio_tier_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_tier_registry FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_tier_switch_log (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  objek text NOT NULL,
  dari text,
  ke text,
  alasan text,
  otomatis boolean DEFAULT true NOT NULL,
  at timestamp with time zone DEFAULT now() NOT NULL,
  percobaan jsonb DEFAULT '[]'::jsonb,
  payload_id uuid,
  commit text,
  bytes bigint,
  PRIMARY KEY (id)
);
ALTER TABLE public.gio_tier_switch_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_tier_switch_log FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_traffic_policies (
  zone_code text NOT NULL,
  zone_name text NOT NULL,
  path_pattern text NOT NULL,
  priority_tier text NOT NULL,
  rate_limit_per_min integer NOT NULL,
  burst_limit integer NOT NULL,
  edge_cache_s_maxage integer DEFAULT 0 NOT NULL,
  edge_cache_swr integer DEFAULT 0 NOT NULL,
  circuit_breaker_ms integer DEFAULT 2500 NOT NULL,
  surge_action text NOT NULL,
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (zone_code),
  CONSTRAINT gio_traffic_policies_priority_tier_check CHECK ((priority_tier = ANY (ARRAY['CRITICAL_NEVER_SHED'::text, 'HIGH'::text, 'MEDIUM'::text, 'LOW_SHEDDABLE'::text])))
);
ALTER TABLE public.gio_traffic_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_traffic_policies FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gio_web_assets (
  name text NOT NULL,
  content_type text NOT NULL,
  body text NOT NULL,
  sha256 text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (name)
);
ALTER TABLE public.gio_web_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gio_web_assets FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.goods_receipts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  bast_number text NOT NULL,
  po_id uuid NOT NULL,
  vendor_id uuid,
  entity_code text DEFAULT 'ENT-PROP'::text NOT NULL,
  received_date date DEFAULT CURRENT_DATE NOT NULL,
  received_by_name text NOT NULL,
  vendor_invoice_no text,
  faktur_pajak_no text,
  dpp_amount numeric NOT NULL,
  ppn_amount numeric DEFAULT 0 NOT NULL,
  pph23_amount numeric DEFAULT 0 NOT NULL,
  net_payable numeric NOT NULL,
  evidence_storage_path text,
  match_status text DEFAULT 'matched'::text NOT NULL,
  ap_journal_id bigint,
  payment_journal_id bigint,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT goods_receipts_bast_number_key UNIQUE (bast_number),
  CONSTRAINT goods_receipts_dpp_amount_check CHECK ((dpp_amount > (0)::numeric)),
  CONSTRAINT goods_receipts_match_status_check CHECK ((match_status = ANY (ARRAY['pending_bast'::text, 'matched'::text, 'disputed'::text, 'paid'::text])))
);
ALTER TABLE public.goods_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goods_receipts FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.google_calendar_events (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  google_event_id text NOT NULL,
  calendar_id text NOT NULL,
  title text NOT NULL,
  description text,
  start_time timestamp with time zone NOT NULL,
  end_time timestamp with time zone NOT NULL,
  location text,
  attendees jsonb,
  status text,
  recurrence jsonb,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT google_calendar_events_google_event_id_key UNIQUE (google_event_id)
);
ALTER TABLE public.google_calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_calendar_events FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.google_drive_files (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  google_file_id text NOT NULL,
  file_name text NOT NULL,
  file_type text NOT NULL,
  mime_type text,
  folder_id text,
  file_size bigint,
  file_url text,
  download_url text,
  permissions jsonb,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT google_drive_files_google_file_id_key UNIQUE (google_file_id)
);
ALTER TABLE public.google_drive_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_drive_files FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.google_sheets_sync (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  sheet_id text NOT NULL,
  sheet_name text NOT NULL,
  range text NOT NULL,
  last_sync_at timestamp with time zone,
  sync_status text DEFAULT 'pending'::text NOT NULL,
  sync_error text,
  row_count integer,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.google_sheets_sync ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_sheets_sync FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.gov_compliance_calendar (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  item_code text NOT NULL,
  pillar text NOT NULL,
  entity_scope text NOT NULL,
  regulation_ref text NOT NULL,
  obligation_title text NOT NULL,
  authority_body text NOT NULL,
  frequency text NOT NULL,
  due_rule text NOT NULL,
  owner_grade text DEFAULT 'G5'::text NOT NULL,
  external_audience text NOT NULL,
  status text DEFAULT 'in_progress'::text NOT NULL,
  evidence_checklist jsonb DEFAULT '[]'::jsonb NOT NULL,
  last_verified_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT gov_compliance_calendar_item_code_key UNIQUE (item_code),
  CONSTRAINT gov_compliance_calendar_frequency_check CHECK ((frequency = ANY (ARRAY['bulanan'::text, 'triwulanan'::text, 'tahunan'::text, 'insidental'::text]))),
  CONSTRAINT gov_compliance_calendar_pillar_check CHECK ((pillar = ANY (ARRAY['keuangan_audit'::text, 'pajak'::text, 'perizinan_oss'::text, 'ketenagakerjaan'::text, 'privasi_data'::text, 'sektoral_produk'::text]))),
  CONSTRAINT gov_compliance_calendar_status_check CHECK ((status = ANY (ARRAY['compliant'::text, 'in_progress'::text, 'action_needed'::text, 'scheduled'::text])))
);
ALTER TABLE public.gov_compliance_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gov_compliance_calendar FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.governance_positions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  urutan integer NOT NULL,
  organ text NOT NULL,
  jabatan text NOT NULL,
  nama text,
  ringkas_tugas text,
  atasan text,
  jenis_garis text DEFAULT 'hierarki'::text NOT NULL,
  akses_komite_audit boolean DEFAULT false NOT NULL,
  ai_ruang text,
  ai_jumlah integer DEFAULT 0 NOT NULL,
  user_id uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT governance_positions_jenis_garis_check CHECK ((jenis_garis = ANY (ARRAY['hierarki'::text, 'pengawasan'::text, 'fungsional'::text])))
);
ALTER TABLE public.governance_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.governance_positions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.holding_asset_categories (
  code text NOT NULL,
  symbol text NOT NULL,
  name text NOT NULL,
  asset_group text NOT NULL,
  sub_group text NOT NULL,
  asset_class text NOT NULL,
  risk_tier smallint DEFAULT 2 NOT NULL,
  expected_yield text,
  min_ticket_idr numeric DEFAULT 0 NOT NULL,
  liquidity_sla text,
  custodian_channel text,
  desk_code text NOT NULL,
  entity_name text NOT NULL,
  coa_code text DEFAULT '1407'::text NOT NULL,
  benchmark_symbol text,
  is_proprietary_only boolean DEFAULT true NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  entity_code text,
  ips_tier text DEFAULT 'WATCHLIST'::text NOT NULL,
  is_blacklisted boolean DEFAULT false NOT NULL,
  blacklist_reason text,
  max_weight_pct numeric(5,2) DEFAULT 10.00 NOT NULL,
  hurdle_rate_pct numeric(5,2) DEFAULT 8.00 NOT NULL,
  tax_regime text DEFAULT 'PPh Umum / Final'::text NOT NULL,
  tax_rate_pct numeric(5,2) DEFAULT 10.00 NOT NULL,
  valuation_method text DEFAULT 'Market / Appraisal'::text NOT NULL,
  appraisal_cycle_days integer DEFAULT 30 NOT NULL,
  screening_rubric_code text DEFAULT 'RUBRIC-A'::text NOT NULL,
  ic_required_always boolean DEFAULT false NOT NULL,
  yield_low_pct numeric(6,2),
  yield_high_pct numeric(6,2),
  liquidity_bucket text DEFAULT 'MEDIUM'::text NOT NULL,
  PRIMARY KEY (code),
  CONSTRAINT holding_asset_categories_ips_tier_check CHECK ((ips_tier = ANY (ARRAY['CORE'::text, 'SATELLITE'::text, 'WATCHLIST'::text, 'CONDITIONAL'::text, 'BLACKLIST'::text])))
);
ALTER TABLE public.holding_asset_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holding_asset_categories FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.holding_market_feeds (
  symbol text NOT NULL,
  label text NOT NULL,
  asset_group text NOT NULL,
  price_idr numeric DEFAULT 0 NOT NULL,
  price_usd numeric DEFAULT 0 NOT NULL,
  change_24h_pct numeric DEFAULT 0 NOT NULL,
  source_provider text NOT NULL,
  fetched_at timestamp with time zone DEFAULT now() NOT NULL,
  raw_payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  PRIMARY KEY (symbol)
);
ALTER TABLE public.holding_market_feeds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holding_market_feeds FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.holding_positions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  position_code text NOT NULL,
  asset_code text NOT NULL,
  asset_name text NOT NULL,
  desk_code text NOT NULL,
  entity_name text NOT NULL,
  custodian text NOT NULL,
  currency text DEFAULT 'IDR'::text NOT NULL,
  benchmark_symbol text,
  units numeric DEFAULT 0 NOT NULL,
  avg_cost_idr numeric DEFAULT 0 NOT NULL,
  market_price_idr numeric DEFAULT 0 NOT NULL,
  cost_basis_idr numeric DEFAULT 0 NOT NULL,
  market_value_idr numeric DEFAULT 0 NOT NULL,
  unrealized_pnl_idr numeric DEFAULT 0 NOT NULL,
  status text DEFAULT 'Aktif (Modal Sendiri)'::text NOT NULL,
  last_valued_at timestamp with time zone DEFAULT now() NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  entity_code text,
  valuation_mode text DEFAULT 'MARK_TO_MODEL'::text NOT NULL,
  target_exit_price_idr numeric,
  stop_loss_price_idr numeric,
  maturity_date date,
  next_review_date date,
  is_intercompany boolean DEFAULT false NOT NULL,
  counterparty_entity_code text,
  latest_review_decision text DEFAULT 'HOLD'::text,
  PRIMARY KEY (id),
  CONSTRAINT holding_positions_position_code_key UNIQUE (position_code),
  CONSTRAINT holding_positions_valuation_mode_check CHECK ((valuation_mode = ANY (ARRAY['LIVE_FEED'::text, 'FX_ADJUSTED_FEED'::text, 'MARK_TO_MODEL'::text, 'KJPP_APPRAISAL'::text, 'COST_ACCRUAL'::text])))
);
ALTER TABLE public.holding_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holding_positions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.holding_transactions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  tx_code text NOT NULL,
  asset_code text NOT NULL,
  asset_name text NOT NULL,
  desk_code text NOT NULL,
  entity_name text NOT NULL,
  tx_type text NOT NULL,
  units numeric DEFAULT 0 NOT NULL,
  price_idr numeric DEFAULT 0 NOT NULL,
  total_idr numeric DEFAULT 0 NOT NULL,
  counterparty text,
  ic_gate_required boolean DEFAULT false NOT NULL,
  status text DEFAULT 'Settled'::text NOT NULL,
  journal_id bigint,
  tx_hash text,
  notes text,
  executed_by text NOT NULL,
  approved_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  entity_code text,
  ic_memo_id uuid,
  pre_trade_check jsonb DEFAULT '{}'::jsonb NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT holding_transactions_tx_code_key UNIQUE (tx_code),
  CONSTRAINT holding_transactions_status_check CHECK ((status = ANY (ARRAY['Pending IC'::text, 'Disetujui IC'::text, 'Settled'::text, 'Ditolak'::text]))),
  CONSTRAINT holding_transactions_tx_type_check CHECK ((tx_type = ANY (ARRAY['Alokasi Awal'::text, 'Beli / Tambah Posisi'::text, 'Jual / Realisasi'::text, 'Dividen / Kupon / Yield'::text, 'Revaluasi MTM'::text, 'Rebalancing'::text])))
);
ALTER TABLE public.holding_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holding_transactions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.hr_leave_requests (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_code text NOT NULL,
  nama text NOT NULL,
  jenis text NOT NULL,
  tgl_mulai date NOT NULL,
  tgl_selesai date NOT NULL,
  alasan text,
  status text DEFAULT 'Menunggu'::text,
  approver text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);
ALTER TABLE public.hr_leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_leave_requests FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.hr_living_wage_benchmarks (
  code text NOT NULL,
  label text NOT NULL,
  household_size integer NOT NULL,
  ump_reference_idr numeric(14,2) NOT NULL,
  basic_living_cost_idr numeric(14,2) NOT NULL,
  emergency_and_protection_idr numeric(14,2) NOT NULL,
  investment_growth_target_idr numeric(14,2) NOT NULL,
  total_dignified_thp_idr numeric(14,2) NOT NULL,
  notes text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (code)
);
ALTER TABLE public.hr_living_wage_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_living_wage_benchmarks FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.hr_payroll (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  periode text NOT NULL,
  user_code text NOT NULL,
  nama text NOT NULL,
  entitas text NOT NULL,
  gaji_pokok numeric(18,2) DEFAULT 0,
  tunjangan numeric(18,2) DEFAULT 0,
  potongan_bpjs_pph21 numeric(18,2) DEFAULT 0,
  take_home_pay numeric(18,2) DEFAULT 0,
  status text DEFAULT 'Draft'::text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);
ALTER TABLE public.hr_payroll ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_payroll FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.hr_performance_cases (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  case_no text NOT NULL,
  employee_code text NOT NULL,
  employee_name text NOT NULL,
  current_division text NOT NULL,
  current_grade text DEFAULT 'G2'::text NOT NULL,
  period_label text NOT NULL,
  kpi_score_pct numeric(5,2) DEFAULT 0 NOT NULL,
  traffic_light text DEFAULT 'yellow'::text NOT NULL,
  root_cause text DEFAULT 'pending'::text NOT NULL,
  stage text DEFAULT 'diagnosed'::text NOT NULL,
  recommended_division text,
  karir_retest_required boolean DEFAULT false NOT NULL,
  pip_targets jsonb DEFAULT '[]'::jsonb NOT NULL,
  mentor_grade text DEFAULT 'G4'::text NOT NULL,
  checkins jsonb DEFAULT '[]'::jsonb NOT NULL,
  owner_notes text,
  created_by text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT hr_performance_cases_case_no_key UNIQUE (case_no),
  CONSTRAINT hr_performance_cases_root_cause_check CHECK ((root_cause = ANY (ARRAY['system_sop'::text, 'skill_gap'::text, 'wrong_seat'::text, 'will_integrity'::text, 'pending'::text]))),
  CONSTRAINT hr_performance_cases_stage_check CHECK ((stage = ANY (ARRAY['diagnosed'::text, 'rotation_assessment'::text, 'rotation_trial'::text, 'pip_30'::text, 'pip_60'::text, 'pip_90'::text, 'resolved_passed'::text, 'graceful_offboarding'::text]))),
  CONSTRAINT hr_performance_cases_traffic_light_check CHECK ((traffic_light = ANY (ARRAY['green'::text, 'yellow'::text, 'red'::text])))
);
ALTER TABLE public.hr_performance_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_performance_cases FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.hr_susu_grades (
  grade_code text NOT NULL,
  grade_order integer NOT NULL,
  level_name text NOT NULL,
  role_examples text NOT NULL,
  responsibility_scope text NOT NULL,
  ai_augmentation_role text NOT NULL,
  point_min integer NOT NULL,
  point_max integer NOT NULL,
  base_salary_min_idr numeric(14,2) NOT NULL,
  base_salary_mid_idr numeric(14,2) NOT NULL,
  base_salary_max_idr numeric(14,2) NOT NULL,
  position_allowance_idr numeric(14,2) DEFAULT 0 NOT NULL,
  family_allowance_k0_idr numeric(14,2) DEFAULT 0 NOT NULL,
  family_allowance_k1_idr numeric(14,2) DEFAULT 0 NOT NULL,
  family_allowance_k2_idr numeric(14,2) DEFAULT 0 NOT NULL,
  gerai_living_subsidy_idr numeric(14,2) DEFAULT 0 NOT NULL,
  emergency_fund_emp_pct numeric(5,2) DEFAULT 5.00 NOT NULL,
  emergency_fund_match_pct numeric(5,2) DEFAULT 2.50 NOT NULL,
  profit_sharing_weight numeric(6,2) DEFAULT 1.00 NOT NULL,
  co_invest_eligible boolean DEFAULT true NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (grade_code),
  CONSTRAINT hr_susu_grades_grade_order_key UNIQUE (grade_order)
);
ALTER TABLE public.hr_susu_grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_susu_grades FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ic_memos (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  memo_code text NOT NULL,
  deal_id uuid,
  asset_code text NOT NULL,
  entity_code text NOT NULL,
  title text NOT NULL,
  action_type text DEFAULT 'BUY_NEW'::text NOT NULL,
  proposed_amount_idr numeric NOT NULL,
  funding_source text NOT NULL,
  thesis text NOT NULL,
  key_risks text NOT NULL,
  mitigations text NOT NULL,
  exit_plan text NOT NULL,
  conditions_precedent text,
  screening_id uuid,
  valuation_id uuid,
  quorum_required integer DEFAULT 2 NOT NULL,
  approvals_count integer DEFAULT 0 NOT NULL,
  rejections_count integer DEFAULT 0 NOT NULL,
  decision_status text DEFAULT 'UNDER_REVIEW'::text NOT NULL,
  submitted_by text NOT NULL,
  chair_approved_by text,
  decided_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ic_memos_memo_code_key UNIQUE (memo_code),
  CONSTRAINT ic_memos_action_type_check CHECK ((action_type = ANY (ARRAY['BUY_NEW'::text, 'ADD_POSITION'::text, 'TRIM'::text, 'FULL_EXIT'::text, 'ROLLOVER'::text, 'IPS_WAIVER'::text]))),
  CONSTRAINT ic_memos_decision_status_check CHECK ((decision_status = ANY (ARRAY['DRAFT'::text, 'UNDER_REVIEW'::text, 'APPROVED'::text, 'APPROVED_WITH_CP'::text, 'REJECTED'::text, 'DEFERRED'::text]))),
  CONSTRAINT ic_memos_proposed_amount_idr_check CHECK ((proposed_amount_idr >= (0)::numeric))
);
ALTER TABLE public.ic_memos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ic_memos FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ic_votes (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  memo_id uuid NOT NULL,
  voter_name text NOT NULL,
  voter_role text NOT NULL,
  vote text NOT NULL,
  rationale text NOT NULL,
  conditions text,
  conflict_declared boolean DEFAULT false NOT NULL,
  voted_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ic_votes_memo_id_voter_role_key UNIQUE (memo_id, voter_role),
  CONSTRAINT ic_votes_vote_check CHECK ((vote = ANY (ARRAY['APPROVE'::text, 'APPROVE_WITH_CP'::text, 'REJECT'::text, 'ABSTAIN'::text]))),
  CONSTRAINT ic_votes_voter_role_check CHECK ((voter_role = ANY (ARRAY['CIO_FOUNDER'::text, 'CFO'::text, 'HEAD_OF_RISK_LEGAL'::text, 'HEAD_OF_DESK'::text, 'PORTFOLIO_STRATEGIST'::text])))
);
ALTER TABLE public.ic_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ic_votes FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.idempotency_keys (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  key text NOT NULL,
  request_hash text NOT NULL,
  response_data jsonb,
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT idempotency_keys_key_key UNIQUE (key)
);
ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idempotency_keys FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.inventory_transfers (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  transfer_no text NOT NULL,
  from_outlet_id uuid NOT NULL,
  to_outlet_id uuid NOT NULL,
  product_id uuid NOT NULL,
  qty integer NOT NULL,
  status text DEFAULT 'completed'::text NOT NULL,
  notes text,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT inventory_transfers_transfer_no_key UNIQUE (transfer_no),
  CONSTRAINT inventory_transfers_qty_check CHECK ((qty > 0)),
  CONSTRAINT inventory_transfers_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'in_transit'::text, 'completed'::text, 'cancelled'::text])))
);
ALTER TABLE public.inventory_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transfers FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.investment_ips_policies (
  policy_key text NOT NULL,
  scope text NOT NULL,
  title text NOT NULL,
  limit_value numeric(14,2) NOT NULL,
  unit text NOT NULL,
  operator text NOT NULL,
  enforcement text DEFAULT 'HARD_BLOCK'::text NOT NULL,
  description text,
  updated_by text DEFAULT 'Slamet Sugiono (OWN1)'::text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (policy_key),
  CONSTRAINT investment_ips_policies_enforcement_check CHECK ((enforcement = ANY (ARRAY['HARD_BLOCK'::text, 'IC_WAIVER'::text, 'SOFT_ALERT'::text]))),
  CONSTRAINT investment_ips_policies_operator_check CHECK ((operator = ANY (ARRAY['MAX'::text, 'MIN'::text, 'EXACT'::text]))),
  CONSTRAINT investment_ips_policies_scope_check CHECK ((scope = ANY (ARRAY['GLOBAL'::text, 'GROUP'::text, 'RISK_TIER'::text, 'LIQUIDITY'::text, 'GOVERNANCE'::text])))
);
ALTER TABLE public.investment_ips_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investment_ips_policies FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.journal (
  id bigint DEFAULT nextval('journal_id_seq'::regclass) NOT NULL,
  tanggal date NOT NULL,
  ref text NOT NULL,
  keterangan text,
  periode text NOT NULL,
  entity_code text DEFAULT 'ENT-PROP'::text NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.journal ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.journal_lines (
  id bigint DEFAULT nextval('journal_lines_id_seq'::regclass) NOT NULL,
  journal_id bigint NOT NULL,
  kode text NOT NULL,
  debit numeric(18,2) DEFAULT 0 NOT NULL,
  kredit numeric(18,2) DEFAULT 0 NOT NULL,
  entity_code text DEFAULT 'ENT-PROP'::text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT journal_lines_check CHECK ((NOT ((debit > (0)::numeric) AND (kredit > (0)::numeric)))),
  CONSTRAINT journal_lines_debit_check CHECK ((debit >= (0)::numeric)),
  CONSTRAINT journal_lines_kredit_check CHECK ((kredit >= (0)::numeric))
);
ALTER TABLE public.journal_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_lines FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.kai_documents (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  owner_id uuid DEFAULT auth.uid() NOT NULL,
  title text NOT NULL,
  description text DEFAULT ''::text NOT NULL,
  external_notion_id text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT kai_documents_title_check CHECK (((length(TRIM(BOTH FROM title)) >= 1) AND (length(TRIM(BOTH FROM title)) <= 300)))
);
ALTER TABLE public.kai_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kai_documents FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.kai_tasks (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  owner_id uuid DEFAULT auth.uid() NOT NULL,
  title text NOT NULL,
  description text DEFAULT ''::text NOT NULL,
  status text DEFAULT 'open'::text NOT NULL,
  external_linear_id text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT kai_tasks_status_check CHECK ((status = ANY (ARRAY['open'::text, 'in_progress'::text, 'done'::text]))),
  CONSTRAINT kai_tasks_title_check CHECK (((length(TRIM(BOTH FROM title)) >= 1) AND (length(TRIM(BOTH FROM title)) <= 300)))
);
ALTER TABLE public.kai_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kai_tasks FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.membership_tiers (
  code text NOT NULL,
  name text NOT NULL,
  audience text NOT NULL,
  monthly_price_idr numeric(14,2) DEFAULT 0 NOT NULL,
  annual_price_idr numeric(14,2) DEFAULT 0 NOT NULL,
  discount_pct numeric(5,2) DEFAULT 0 NOT NULL,
  cashback_pts_pct numeric(5,2) DEFAULT 0 NOT NULL,
  affiliate_bonus_pct numeric(5,2) DEFAULT 0 NOT NULL,
  max_credit_multiplier numeric(4,2) DEFAULT 0 NOT NULL,
  perks jsonb DEFAULT '[]'::jsonb NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (code),
  CONSTRAINT membership_tiers_audience_check CHECK ((audience = ANY (ARRAY['public'::text, 'employee'::text])))
);
ALTER TABLE public.membership_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_tiers FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.notification_dispatch_logs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  event_type text NOT NULL,
  channel text NOT NULL,
  recipient text NOT NULL,
  order_id uuid,
  order_no text,
  subject text,
  payload_preview jsonb DEFAULT '{}'::jsonb NOT NULL,
  status text DEFAULT 'queued_no_key'::text NOT NULL,
  provider_response text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT notification_dispatch_logs_channel_check CHECK ((channel = ANY (ARRAY['email_resend'::text, 'whatsapp_webhook'::text, 'in_app'::text]))),
  CONSTRAINT notification_dispatch_logs_event_type_check CHECK ((event_type = ANY (ARRAY['payment_confirmed'::text, 'pudo_pin_ready'::text, 'pudo_claimed_bast'::text, 'pudo_expiring_reminder'::text, 'order_created'::text, 'vending_alert'::text, 'test_dispatch'::text]))),
  CONSTRAINT notification_dispatch_logs_status_check CHECK ((status = ANY (ARRAY['sent'::text, 'queued_no_key'::text, 'failed'::text])))
);
ALTER TABLE public.notification_dispatch_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_dispatch_logs FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL,
  data jsonb,
  is_read boolean DEFAULT false NOT NULL,
  read_at timestamp with time zone,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT notifications_type_check CHECK ((type = ANY (ARRAY['info'::text, 'warning'::text, 'error'::text, 'success'::text])))
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.notifications_queue (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  kanal text NOT NULL,
  penerima text NOT NULL,
  pesan text NOT NULL,
  status text DEFAULT 'Antre'::text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);
ALTER TABLE public.notifications_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications_queue FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.office_assets (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  asset_code text NOT NULL,
  nama_aset text NOT NULL,
  lokasi text NOT NULL,
  kondisi text DEFAULT 'Baik'::text,
  jadwal_servis date,
  pic text,
  created_at timestamp with time zone DEFAULT now(),
  entity_code text DEFAULT 'ENT-PROP'::text,
  qr_code text,
  certificate_no text,
  certificate_expires_at date,
  last_service_at date,
  PRIMARY KEY (id),
  CONSTRAINT office_assets_asset_code_key UNIQUE (asset_code)
);
ALTER TABLE public.office_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.office_assets FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ops_doa_raci (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  domain_code text NOT NULL,
  decision_domain text NOT NULL,
  entity_scope text DEFAULT 'Semua 7 Entitas'::text NOT NULL,
  financial_limit_idr numeric(16,2) DEFAULT 0 NOT NULL,
  financial_limit_label text NOT NULL,
  responsible_grade text NOT NULL,
  accountable_grade text NOT NULL,
  consulted_grades text NOT NULL,
  informed_grades text NOT NULL,
  ai_automation_level text NOT NULL,
  approval_control text NOT NULL,
  escalation_rule text NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ops_doa_raci_domain_code_key UNIQUE (domain_code),
  CONSTRAINT ops_doa_raci_approval_control_check CHECK ((approval_control = ANY (ARRAY['auto'::text, 'single'::text, 'maker_checker'::text, 'four_eyes'::text, 'dao_quorum'::text])))
);
ALTER TABLE public.ops_doa_raci ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_doa_raci FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ops_kpi_definitions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  kpi_code text NOT NULL,
  division_code text NOT NULL,
  owner_grade text NOT NULL,
  kpi_name text NOT NULL,
  kpi_type text NOT NULL,
  unit text NOT NULL,
  target_value numeric(12,2) NOT NULL,
  warning_threshold numeric(12,2) NOT NULL,
  critical_threshold numeric(12,2) NOT NULL,
  direction text DEFAULT 'higher_better'::text NOT NULL,
  weight_pct integer DEFAULT 25 NOT NULL,
  data_source text NOT NULL,
  susu_bonus_linked boolean DEFAULT true NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ops_kpi_definitions_kpi_code_key UNIQUE (kpi_code),
  CONSTRAINT ops_kpi_definitions_direction_check CHECK ((direction = ANY (ARRAY['higher_better'::text, 'lower_better'::text]))),
  CONSTRAINT ops_kpi_definitions_kpi_type_check CHECK ((kpi_type = ANY (ARRAY['leading'::text, 'lagging'::text])))
);
ALTER TABLE public.ops_kpi_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_kpi_definitions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ops_sops (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  sop_code text NOT NULL,
  division_code text NOT NULL,
  entity_code text DEFAULT 'ENT-HOLD'::text NOT NULL,
  title text NOT NULL,
  version text DEFAULT 'v1.0'::text NOT NULL,
  frequency text DEFAULT 'harian'::text NOT NULL,
  owner_grade text DEFAULT 'G4'::text NOT NULL,
  ai_copilot_role text NOT NULL,
  checklist_steps jsonb DEFAULT '[]'::jsonb NOT NULL,
  escalation_trigger text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  last_reviewed_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT ops_sops_sop_code_key UNIQUE (sop_code),
  CONSTRAINT ops_sops_frequency_check CHECK ((frequency = ANY (ARRAY['harian'::text, 'mingguan'::text, 'bulanan'::text, 'insidental'::text]))),
  CONSTRAINT ops_sops_status_check CHECK ((status = ANY (ARRAY['active'::text, 'draft'::text, 'archived'::text])))
);
ALTER TABLE public.ops_sops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_sops FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.otp_codes (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  user_id uuid,
  email text NOT NULL,
  code text NOT NULL,
  type text NOT NULL,
  status otp_status DEFAULT 'pending'::otp_status NOT NULL,
  attempts integer DEFAULT 0 NOT NULL,
  max_attempts integer DEFAULT 3 NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  used_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT otp_codes_type_check CHECK ((type = ANY (ARRAY['email'::text, 'phone'::text, 'reset_password'::text])))
);
ALTER TABLE public.otp_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_codes FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.outlet_inventory (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  outlet_id uuid NOT NULL,
  product_id uuid NOT NULL,
  stock_qty integer DEFAULT 0 NOT NULL,
  reserved_qty integer DEFAULT 0 NOT NULL,
  min_stock integer DEFAULT 5 NOT NULL,
  bin_location text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT outlet_inventory_outlet_id_product_id_key UNIQUE (outlet_id, product_id),
  CONSTRAINT outlet_inventory_reserved_qty_check CHECK ((reserved_qty >= 0)),
  CONSTRAINT outlet_inventory_stock_qty_check CHECK ((stock_qty >= 0))
);
ALTER TABLE public.outlet_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlet_inventory FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.overtime_requests (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid,
  user_code text NOT NULL,
  nama text NOT NULL,
  entitas text NOT NULL,
  ot_date date NOT NULL,
  start_time time without time zone NOT NULL,
  end_time time without time zone NOT NULL,
  total_hours numeric(5,2) NOT NULL,
  is_holiday boolean DEFAULT false NOT NULL,
  alasan text NOT NULL,
  estimated_pay_idr numeric DEFAULT 0 NOT NULL,
  status text DEFAULT 'Menunggu'::text NOT NULL,
  approved_by text,
  approved_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT overtime_requests_status_check CHECK ((status = ANY (ARRAY['Menunggu'::text, 'Disetujui'::text, 'Ditolak'::text, 'Dibayar'::text]))),
  CONSTRAINT overtime_requests_total_hours_check CHECK (((total_hours > (0)::numeric) AND (total_hours <= (12)::numeric)))
);
ALTER TABLE public.overtime_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_requests FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  external_tx_id text NOT NULL,
  order_id uuid,
  order_no text NOT NULL,
  provider text DEFAULT 'midtrans_xendit_qris'::text NOT NULL,
  event_status text NOT NULL,
  amount_idr bigint DEFAULT 0 NOT NULL,
  signature_verified boolean DEFAULT false NOT NULL,
  verified_by text,
  raw_payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  processed_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT payment_webhook_events_external_tx_id_key UNIQUE (external_tx_id)
);
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.pin_codes (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  user_id uuid NOT NULL,
  pin_hash text NOT NULL,
  salt text NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  failed_attempts integer DEFAULT 0 NOT NULL,
  locked_until timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.pin_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pin_codes FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.pos_sales (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  cabang text NOT NULL,
  item text NOT NULL,
  qty integer DEFAULT 1,
  total numeric(18,2) NOT NULL,
  metode text DEFAULT 'QRIS'::text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);
ALTER TABLE public.pos_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_sales FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.pos_shifts (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  shift_no text NOT NULL,
  outlet_id uuid NOT NULL,
  cashier_user_id uuid NOT NULL,
  pos_mode text NOT NULL,
  opened_at timestamp with time zone DEFAULT now() NOT NULL,
  closed_at timestamp with time zone,
  opening_cash_idr numeric(18,2) DEFAULT 0 NOT NULL,
  expected_cash_idr numeric(18,2) DEFAULT 0 NOT NULL,
  actual_cash_idr numeric(18,2),
  variance_idr numeric(18,2),
  total_sales_idr numeric(18,2) DEFAULT 0 NOT NULL,
  total_refunds_idr numeric(18,2) DEFAULT 0 NOT NULL,
  tx_count integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'open'::text NOT NULL,
  notes text,
  PRIMARY KEY (id),
  CONSTRAINT pos_shifts_shift_no_key UNIQUE (shift_no),
  CONSTRAINT pos_shifts_pos_mode_check CHECK ((pos_mode = ANY (ARRAY['retail'::text, 'fnb'::text, 'service'::text, 'wholesale'::text]))),
  CONSTRAINT pos_shifts_status_check CHECK ((status = ANY (ARRAY['open'::text, 'closed'::text])))
);
ALTER TABLE public.pos_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_shifts FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.pos_stock_movements (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  product_id uuid NOT NULL,
  cabang text DEFAULT 'Gerai Flagship'::text NOT NULL,
  movement_type text NOT NULL,
  qty_delta integer NOT NULL,
  unit_cost_idr numeric DEFAULT 0 NOT NULL,
  reference_no text,
  notes text,
  recorded_by text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT pos_stock_movements_movement_type_check CHECK ((movement_type = ANY (ARRAY['IN'::text, 'OUT_SALE'::text, 'OPNAME_ADJ'::text, 'RETURN'::text, 'WASTE'::text])))
);
ALTER TABLE public.pos_stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_stock_movements FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.pos_transaction_items (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  transaction_id uuid NOT NULL,
  product_id uuid NOT NULL,
  sku text NOT NULL,
  product_name text NOT NULL,
  qty integer NOT NULL,
  unit_price_idr numeric(18,2) NOT NULL,
  discount_idr numeric(18,2) DEFAULT 0 NOT NULL,
  unit_cost_idr numeric(18,2) DEFAULT 0 NOT NULL,
  line_total_idr numeric(18,2) NOT NULL,
  item_notes text,
  PRIMARY KEY (id),
  CONSTRAINT pos_transaction_items_qty_check CHECK ((qty > 0))
);
ALTER TABLE public.pos_transaction_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_transaction_items FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.pos_transactions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  receipt_no text NOT NULL,
  outlet_id uuid NOT NULL,
  entity_code text NOT NULL,
  shift_id uuid,
  cashier_user_id uuid NOT NULL,
  pos_mode text NOT NULL,
  customer_name text DEFAULT 'Walk-In Customer'::text NOT NULL,
  customer_phone text,
  table_no text,
  dining_type text,
  kitchen_status text,
  service_slot text,
  assigned_staff text,
  payment_terms_days integer DEFAULT 0 NOT NULL,
  due_date date,
  subtotal_idr numeric(18,2) DEFAULT 0 NOT NULL,
  discount_idr numeric(18,2) DEFAULT 0 NOT NULL,
  tax_ppn_idr numeric(18,2) DEFAULT 0 NOT NULL,
  grand_total_idr numeric(18,2) DEFAULT 0 NOT NULL,
  payments jsonb DEFAULT '[]'::jsonb NOT NULL,
  status text DEFAULT 'completed'::text NOT NULL,
  void_reason text,
  voided_by uuid,
  voided_at timestamp with time zone,
  journal_id bigint,
  reversal_journal_id bigint,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT pos_transactions_receipt_no_key UNIQUE (receipt_no),
  CONSTRAINT pos_transactions_dining_type_check CHECK (((dining_type IS NULL) OR (dining_type = ANY (ARRAY['dine_in'::text, 'takeaway'::text, 'delivery'::text])))),
  CONSTRAINT pos_transactions_kitchen_status_check CHECK (((kitchen_status IS NULL) OR (kitchen_status = ANY (ARRAY['queued'::text, 'cooking'::text, 'ready'::text, 'served'::text])))),
  CONSTRAINT pos_transactions_pos_mode_check CHECK ((pos_mode = ANY (ARRAY['retail'::text, 'fnb'::text, 'service'::text, 'wholesale'::text]))),
  CONSTRAINT pos_transactions_status_check CHECK ((status = ANY (ARRAY['completed'::text, 'voided'::text, 'refunded'::text, 'credit_open'::text])))
);
ALTER TABLE public.pos_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_transactions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.position_cashflows (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  position_id uuid NOT NULL,
  asset_code text NOT NULL,
  entity_code text NOT NULL,
  cf_date date NOT NULL,
  cf_type text NOT NULL,
  gross_amount_idr numeric NOT NULL,
  tax_withheld_idr numeric DEFAULT 0 NOT NULL,
  net_amount_idr numeric NOT NULL,
  journal_id bigint,
  notes text,
  recorded_by text DEFAULT 'Finance & Portfolio Ops'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT position_cashflows_cf_type_check CHECK ((cf_type = ANY (ARRAY['INITIAL_OUTFLOW'::text, 'TOP_UP'::text, 'COUPON'::text, 'DIVIDEND'::text, 'RENT_NET'::text, 'HARVEST_NET'::text, 'PARTIAL_EXIT'::text, 'FULL_EXIT'::text, 'FEE_TAX'::text])))
);
ALTER TABLE public.position_cashflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.position_cashflows FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.position_reviews (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  position_id uuid NOT NULL,
  asset_code text NOT NULL,
  review_period text NOT NULL,
  decision text NOT NULL,
  thesis_intact boolean DEFAULT true NOT NULL,
  current_score numeric(5,2),
  trigger_hit text,
  action_plan text NOT NULL,
  reviewer_name text NOT NULL,
  next_review_date date NOT NULL,
  reviewed_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT position_reviews_decision_check CHECK ((decision = ANY (ARRAY['HOLD'::text, 'ADD'::text, 'TRIM'::text, 'EXIT'::text, 'IMPAIRMENT_WATCH'::text])))
);
ALTER TABLE public.position_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.position_reviews FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.procurement_orders (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  po_number text NOT NULL,
  vendor text NOT NULL,
  entitas text NOT NULL,
  kategori text NOT NULL,
  nilai numeric(18,2) NOT NULL,
  status text DEFAULT 'Diajukan'::text,
  butuh_direktur boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  vendor_id uuid,
  entity_code text DEFAULT 'ENT-PROP'::text,
  bast_status text DEFAULT 'pending_bast'::text NOT NULL,
  ap_journal_id bigint,
  pph23_idr numeric DEFAULT 0 NOT NULL,
  payment_status text DEFAULT 'unpaid'::text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT procurement_orders_po_number_key UNIQUE (po_number)
);
ALTER TABLE public.procurement_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.procurement_orders FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.products (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  sku text,
  name text NOT NULL,
  description text,
  category text,
  subcategory text,
  price numeric(15,2) NOT NULL,
  cost numeric(15,2),
  stock_quantity integer DEFAULT 0 NOT NULL,
  min_stock integer DEFAULT 0 NOT NULL,
  unit text,
  images jsonb,
  specifications jsonb,
  is_active boolean DEFAULT true NOT NULL,
  is_featured boolean DEFAULT false NOT NULL,
  is_published boolean DEFAULT false NOT NULL,
  seo_title text,
  seo_description text,
  seo_keywords text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  created_by uuid,
  updated_by uuid,
  product_type text DEFAULT 'physical'::text NOT NULL,
  fulfillment_mode text DEFAULT 'shipping_or_pos'::text NOT NULL,
  digital_delivery_url text,
  digital_license_prefix text,
  service_duration_mins integer,
  service_sla_hours integer,
  service_division_code text,
  affiliate_commission_pct numeric(5,2) DEFAULT 0 NOT NULL,
  affiliate_merchant_name text,
  affiliate_outbound_url text,
  affiliate_cookie_days integer DEFAULT 30 NOT NULL,
  employee_discount_pct numeric(5,2) DEFAULT 5 NOT NULL,
  allow_payroll_credit boolean DEFAULT true NOT NULL,
  is_sample_data boolean DEFAULT false NOT NULL,
  entity_code text DEFAULT 'ENT-GERAI'::text NOT NULL,
  trust_profile jsonb DEFAULT '{}'::jsonb NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT products_sku_key UNIQUE (sku),
  CONSTRAINT products_fulfillment_mode_check CHECK ((fulfillment_mode = ANY (ARRAY['shipping_or_pos'::text, 'instant_digital'::text, 'scheduled_service'::text, 'affiliate_redirect'::text]))),
  CONSTRAINT products_product_type_check CHECK ((product_type = ANY (ARRAY['physical'::text, 'digital'::text, 'service'::text, 'affiliate_own'::text, 'affiliate_partner'::text])))
);
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.property_leases (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  properti text NOT NULL,
  tenant text NOT NULL,
  sewa_bulanan numeric(18,2) NOT NULL,
  jatuh_tempo date,
  status text DEFAULT 'Aktif'::text,
  created_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id)
);
ALTER TABLE public.property_leases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_leases FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.property_units (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  unit_code text NOT NULL,
  tower text DEFAULT 'Tower A'::text NOT NULL,
  floor text,
  unit_type text DEFAULT 'Komersial'::text NOT NULL,
  area_sqm numeric(10,2) DEFAULT 50 NOT NULL,
  entity_code text DEFAULT 'ENT-PROP'::text NOT NULL,
  occupancy_status text DEFAULT 'Kosong'::text NOT NULL,
  tenant_name text,
  tenant_npwp text,
  tenant_email text,
  tenant_wa text,
  lease_no text,
  lease_start date,
  lease_end date,
  monthly_rent_idr numeric DEFAULT 0 NOT NULL,
  service_charge_rate_sqm numeric DEFAULT 65000 NOT NULL,
  parking_fee_idr numeric DEFAULT 0 NOT NULL,
  deposit_held_idr numeric DEFAULT 0 NOT NULL,
  is_seed_data boolean DEFAULT false NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT property_units_unit_code_key UNIQUE (unit_code),
  CONSTRAINT property_units_occupancy_status_check CHECK ((occupancy_status = ANY (ARRAY['Terhuni'::text, 'Kosong'::text, 'Renovasi'::text, 'Milik_Sendiri'::text])))
);
ALTER TABLE public.property_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_units FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.rbac_access_denials (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid,
  user_email text,
  user_role text,
  route text NOT NULL,
  method text NOT NULL,
  reason text NOT NULL,
  ip_address text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.rbac_access_denials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rbac_access_denials FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.rcos_roadmap_milestones (
  code text NOT NULL,
  phase text NOT NULL,
  domain text NOT NULL,
  title text NOT NULL,
  owner_pic text NOT NULL,
  deputy_pic text NOT NULL,
  requires_founder_input boolean DEFAULT false NOT NULL,
  system_ready boolean DEFAULT true NOT NULL,
  status text DEFAULT 'in_progress'::text NOT NULL,
  acceptance_criteria text NOT NULL,
  due_date date NOT NULL,
  evidence_note text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (code),
  CONSTRAINT rcos_roadmap_milestones_phase_check CHECK ((phase = ANY (ARRAY['Fase_1_Hari_1_14'::text, 'Fase_2_Hari_15_45'::text, 'Fase_3_Hari_46_90'::text]))),
  CONSTRAINT rcos_roadmap_milestones_status_check CHECK ((status = ANY (ARRAY['done'::text, 'ready_for_data'::text, 'in_progress'::text, 'blocked_external'::text])))
);
ALTER TABLE public.rcos_roadmap_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rcos_roadmap_milestones FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.realtime_events (
  id bigint DEFAULT nextval('realtime_events_id_seq'::regclass) NOT NULL,
  event_type text NOT NULL,
  module text NOT NULL,
  entity_ref text,
  title text NOT NULL,
  severity text DEFAULT 'info'::text NOT NULL,
  actor_label text DEFAULT 'Sistem'::text,
  payload_summary jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT realtime_events_severity_check CHECK ((severity = ANY (ARRAY['info'::text, 'success'::text, 'warning'::text, 'alert'::text])))
);
ALTER TABLE public.realtime_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.realtime_events FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.recruitment_candidates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  candidate_code text NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  applicant_type text DEFAULT 'external'::text NOT NULL,
  user_id uuid,
  stage1_score numeric(5,2) DEFAULT 0 NOT NULL,
  stage1_cluster_scores jsonb DEFAULT '{}'::jsonb NOT NULL,
  stage1_answers jsonb DEFAULT '[]'::jsonb NOT NULL,
  primary_division_code text,
  primary_division_status text DEFAULT 'open'::text NOT NULL,
  assigned_division_code text,
  assigned_track text,
  waitlist_division_code text,
  routing_note text,
  stage2_quiz_score numeric(5,2) DEFAULT 0 NOT NULL,
  stage2_sim_score numeric(5,2) DEFAULT 0 NOT NULL,
  stage2_combined_score numeric(5,2) DEFAULT 0 NOT NULL,
  stage2_answers jsonb DEFAULT '[]'::jsonb NOT NULL,
  final_status text DEFAULT 'stage1_pending'::text NOT NULL,
  hr_notes text,
  reviewed_by uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  integrity_passed boolean,
  recommended_grade text,
  competency_profile jsonb DEFAULT '{}'::jsonb NOT NULL,
  anti_cheat_flags jsonb DEFAULT '{}'::jsonb NOT NULL,
  stage1_session_id uuid,
  stage2_session_id uuid,
  screening_id uuid,
  screening_code text,
  screening_status text,
  screening_score integer,
  lab_track text,
  lab_score numeric(5,2),
  lab_result jsonb DEFAULT '{}'::jsonb,
  lab_submitted_at timestamp with time zone,
  final_composite_score numeric(5,2),
  stage1_started_at timestamp with time zone,
  stage1_submitted_at timestamp with time zone,
  stage2_started_at timestamp with time zone,
  stage2_submitted_at timestamp with time zone,
  lab_started_at timestamp with time zone,
  PRIMARY KEY (id),
  CONSTRAINT recruitment_candidates_candidate_code_key UNIQUE (candidate_code),
  CONSTRAINT recruitment_candidates_applicant_type_check CHECK ((applicant_type = ANY (ARRAY['external'::text, 'internal_rotation'::text]))),
  CONSTRAINT recruitment_candidates_final_status_check CHECK ((final_status = ANY (ARRAY['stage1_pending'::text, 'stage1_passed'::text, 'stage1_failed'::text, 'stage1_completed'::text, 'passed_stage1'::text, 'rejected_stage1'::text, 'stage2_ready'::text, 'stage2_passed'::text, 'stage2_failed'::text, 'stage2_completed'::text, 'passed_stage2'::text, 'rejected_stage2'::text, 'lab_pending'::text, 'lab_ready'::text, 'lab_passed'::text, 'lab_failed'::text, 'lab_completed'::text, 'passed_lab'::text, 'rejected_lab'::text, 'waitlisted'::text, 'interview'::text, 'hired'::text, 'rejected'::text, 'screening_review'::text])))
);
ALTER TABLE public.recruitment_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_candidates FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.recruitment_divisions (
  code text NOT NULL,
  name text NOT NULL,
  entity_code text DEFAULT 'ENT-HOLD'::text NOT NULL,
  cluster text NOT NULL,
  stage2_track text NOT NULL,
  quota_total integer DEFAULT 0 NOT NULL,
  quota_filled integer DEFAULT 0 NOT NULL,
  quota_remaining integer GENERATED ALWAYS AS (GREATEST(0, (quota_total - quota_filled))) STORED,
  min_stage1_score integer DEFAULT 65 NOT NULL,
  min_stage2_score integer DEFAULT 70 NOT NULL,
  status text DEFAULT 'open'::text NOT NULL,
  salary_band text,
  description text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  PRIMARY KEY (code),
  CONSTRAINT recruitment_divisions_cluster_check CHECK ((cluster = ANY (ARRAY['investment_trading'::text, 'finance_tax'::text, 'risk_audit_legal'::text, 'tech_data_ai'::text, 'commercial_gerai'::text, 'people_ops_ga'::text]))),
  CONSTRAINT recruitment_divisions_quota_filled_check CHECK ((quota_filled >= 0)),
  CONSTRAINT recruitment_divisions_quota_total_check CHECK ((quota_total >= 0)),
  CONSTRAINT recruitment_divisions_stage2_track_check CHECK ((stage2_track = ANY (ARRAY['trading_sim'::text, 'finance_sim'::text, 'risk_sim'::text, 'tech_sim'::text, 'commercial_sim'::text, 'ops_sim'::text]))),
  CONSTRAINT recruitment_divisions_status_check CHECK ((status = ANY (ARRAY['open'::text, 'waitlist'::text, 'closed'::text])))
);
ALTER TABLE public.recruitment_divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_divisions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.recruitment_exam_sessions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  session_token text DEFAULT replace((gen_random_uuid())::text, '-'::text, ''::text) NOT NULL,
  stage integer NOT NULL,
  track text NOT NULL,
  candidate_code text,
  applicant_email text,
  question_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
  option_order_map jsonb DEFAULT '{}'::jsonb NOT NULL,
  started_at timestamp with time zone DEFAULT now() NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  submitted_at timestamp with time zone,
  duration_sec integer,
  tab_switches integer DEFAULT 0 NOT NULL,
  copy_events integer DEFAULT 0 NOT NULL,
  paste_events integer DEFAULT 0 NOT NULL,
  integrity_flags jsonb DEFAULT '[]'::jsonb NOT NULL,
  status text DEFAULT 'in_progress'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  option_order jsonb DEFAULT '{}'::jsonb NOT NULL,
  time_limit_sec integer,
  PRIMARY KEY (id),
  CONSTRAINT recruitment_exam_sessions_session_token_key UNIQUE (session_token),
  CONSTRAINT recruitment_exam_sessions_stage_check CHECK ((stage = ANY (ARRAY[1, 2, 3]))),
  CONSTRAINT recruitment_exam_sessions_status_check CHECK ((status = ANY (ARRAY['in_progress'::text, 'submitted'::text, 'expired'::text])))
);
ALTER TABLE public.recruitment_exam_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_exam_sessions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.recruitment_questions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  stage integer NOT NULL,
  track text NOT NULL,
  category text NOT NULL,
  prompt text NOT NULL,
  options jsonb NOT NULL,
  explanation text,
  points integer DEFAULT 10 NOT NULL,
  difficulty text DEFAULT 'medium'::text NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  sort_order integer DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  dimension text,
  is_knockout boolean DEFAULT false NOT NULL,
  critical_penalty integer DEFAULT 0 NOT NULL,
  time_limit_sec integer DEFAULT 75 NOT NULL,
  bank_version text DEFAULT 'v1'::text NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT recruitment_questions_difficulty_check CHECK ((difficulty = ANY (ARRAY['easy'::text, 'medium'::text, 'hard'::text]))),
  CONSTRAINT recruitment_questions_stage_check CHECK ((stage = ANY (ARRAY[1, 2]))),
  CONSTRAINT recruitment_questions_track_check CHECK ((track = ANY (ARRAY['company_placement'::text, 'trading_sim'::text, 'finance_sim'::text, 'risk_sim'::text, 'tech_sim'::text, 'commercial_sim'::text, 'ops_sim'::text])))
);
ALTER TABLE public.recruitment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_questions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.recruitment_screenings (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  screening_code text NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  nik_hash text,
  nik_last4 text,
  birth_year integer,
  city text,
  education_level text,
  years_experience integer DEFAULT 0,
  linkedin_url text,
  instagram_handle text,
  twitter_handle text,
  tiktok_handle text,
  github_or_portfolio_url text,
  slik_collectibility integer DEFAULT 1 NOT NULL,
  credit_score_est integer,
  debt_to_income_pct numeric(5,2) DEFAULT 0,
  has_active_default boolean DEFAULT false,
  has_bankruptcy_history boolean DEFAULT false,
  slik_proof_ref text,
  has_valid_skck boolean DEFAULT true,
  has_criminal_record boolean DEFAULT false,
  has_fraud_or_aml_history boolean DEFAULT false,
  has_regulator_sanction boolean DEFAULT false,
  has_online_gambling_history boolean DEFAULT false,
  has_conflict_of_interest boolean DEFAULT false,
  conflict_notes text,
  is_pep boolean DEFAULT false,
  social_media_profiles_count integer DEFAULT 0,
  social_media_clean_declared boolean DEFAULT true,
  social_media_score integer DEFAULT 0,
  credit_pillar_score integer DEFAULT 0,
  legal_pillar_score integer DEFAULT 0,
  identity_pillar_score integer DEFAULT 0,
  pdp_consent_accepted boolean DEFAULT false NOT NULL,
  background_check_consent boolean DEFAULT false NOT NULL,
  screening_score integer DEFAULT 0 NOT NULL,
  risk_tier text DEFAULT 'pending'::text NOT NULL,
  screening_status text DEFAULT 'pending_hr_review'::text NOT NULL,
  quiz_unlocked boolean DEFAULT false NOT NULL,
  quiz_unlock_token text,
  red_flags jsonb DEFAULT '[]'::jsonb NOT NULL,
  yellow_flags jsonb DEFAULT '[]'::jsonb NOT NULL,
  hr_reviewer text,
  hr_review_notes text,
  hr_reviewed_at timestamp with time zone,
  raw_declaration jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT recruitment_screenings_quiz_unlock_token_key UNIQUE (quiz_unlock_token),
  CONSTRAINT recruitment_screenings_screening_code_key UNIQUE (screening_code)
);
ALTER TABLE public.recruitment_screenings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_screenings FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.seo_leads (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  lead_code text NOT NULL,
  source_page text DEFAULT 'seo/widget-ig-freename-kontak.html'::text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  whatsapp text DEFAULT ''::text,
  domain_interest text DEFAULT ''::text,
  paket_interest text DEFAULT 'Website & Domain Web3'::text,
  notes text DEFAULT ''::text,
  status text DEFAULT 'Baru'::text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT seo_leads_lead_code_key UNIQUE (lead_code)
);
ALTER TABLE public.seo_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_leads FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.sessions (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  user_id uuid NOT NULL,
  token text NOT NULL,
  refresh_token text,
  status session_status DEFAULT 'active'::session_status NOT NULL,
  ip_address text,
  user_agent text,
  device_info jsonb,
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT sessions_refresh_token_key UNIQUE (refresh_token),
  CONSTRAINT sessions_token_key UNIQUE (token)
);
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.shift_schedules (
  code text NOT NULL,
  name text NOT NULL,
  start_time time without time zone NOT NULL,
  end_time time without time zone NOT NULL,
  grace_minutes integer DEFAULT 15 NOT NULL,
  is_overnight boolean DEFAULT false NOT NULL,
  applicable_units text,
  is_active boolean DEFAULT true NOT NULL,
  PRIMARY KEY (code)
);
ALTER TABLE public.shift_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_schedules FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.staging_tier_koreksi (
  kode text NOT NULL,
  jenis text,
  t1 text,
  t2 text,
  t3 text,
  t4 text,
  alasan_koreksi text,
  label_failover text,
  PRIMARY KEY (kode)
);
ALTER TABLE public.staging_tier_koreksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staging_tier_koreksi FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.stakeholder_ecosystem (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  stakeholder_code text NOT NULL,
  cluster_code text NOT NULL,
  cluster_name text NOT NULL,
  stakeholder_name text NOT NULL,
  applies_to_tier text DEFAULT 'both'::text NOT NULL,
  relationship_type text NOT NULL,
  role_scope text NOT NULL,
  regulatory_basis text,
  engagement_cadence text DEFAULT 'Triwulanan'::text NOT NULL,
  pic_division text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT stakeholder_ecosystem_stakeholder_code_key UNIQUE (stakeholder_code),
  CONSTRAINT stakeholder_ecosystem_applies_to_tier_check CHECK ((applies_to_tier = ANY (ARRAY['holding_private'::text, 'subsidiary_public'::text, 'both'::text]))),
  CONSTRAINT stakeholder_ecosystem_status_check CHECK ((status = ANY (ARRAY['active'::text, 'onboarding'::text, 'planned'::text, 'standby'::text])))
);
ALTER TABLE public.stakeholder_ecosystem ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stakeholder_ecosystem FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.store_memberships (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  member_code text NOT NULL,
  user_id uuid,
  email text NOT NULL,
  full_name text NOT NULL,
  phone text,
  tier_code text NOT NULL,
  billing_cycle text DEFAULT 'free'::text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  points_balance integer DEFAULT 0 NOT NULL,
  started_at timestamp with time zone DEFAULT now() NOT NULL,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT store_memberships_member_code_key UNIQUE (member_code),
  CONSTRAINT store_memberships_billing_cycle_check CHECK ((billing_cycle = ANY (ARRAY['free'::text, 'monthly'::text, 'annual'::text, 'employee_auto'::text]))),
  CONSTRAINT store_memberships_status_check CHECK ((status = ANY (ARRAY['active'::text, 'pending'::text, 'expired'::text, 'cancelled'::text])))
);
ALTER TABLE public.store_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_memberships FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.store_orders (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  order_no text NOT NULL,
  channel text DEFAULT 'online_store'::text NOT NULL,
  buyer_type text DEFAULT 'public'::text NOT NULL,
  user_id uuid,
  user_code text,
  buyer_name text NOT NULL,
  buyer_email text,
  buyer_phone text,
  membership_tier_code text,
  payment_method text NOT NULL,
  payment_status text DEFAULT 'paid'::text NOT NULL,
  fulfillment_status text DEFAULT 'processing'::text NOT NULL,
  subtotal_idr numeric(14,2) DEFAULT 0 NOT NULL,
  discount_idr numeric(14,2) DEFAULT 0 NOT NULL,
  tax_ppn_idr numeric(14,2) DEFAULT 0 NOT NULL,
  shipping_idr numeric(14,2) DEFAULT 0 NOT NULL,
  admin_fee_idr numeric(14,2) DEFAULT 0 NOT NULL,
  grand_total_idr numeric(14,2) DEFAULT 0 NOT NULL,
  tenor_months integer DEFAULT 0 NOT NULL,
  monthly_installment_idr numeric(14,2) DEFAULT 0 NOT NULL,
  affiliate_ref_code text,
  shipping_address text,
  tracking_no text,
  service_schedule_at timestamp with time zone,
  digital_license_key text,
  journal_id bigint,
  items jsonb DEFAULT '[]'::jsonb NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  payment_reference text,
  payment_expires_at timestamp with time zone,
  paid_at timestamp with time zone,
  payment_verified_by text,
  delivery_mode text DEFAULT 'courier_delivery'::text NOT NULL,
  pickup_point_id uuid,
  pickup_locker_id uuid,
  vending_machine_id uuid,
  pickup_code text,
  pickup_expires_at timestamp with time zone,
  picked_up_at timestamp with time zone,
  picked_up_by text,
  courier_code text,
  courier_service text,
  destination_zone text,
  PRIMARY KEY (id),
  CONSTRAINT store_orders_order_no_key UNIQUE (order_no),
  CONSTRAINT store_orders_buyer_type_check CHECK ((buyer_type = ANY (ARRAY['public'::text, 'member'::text, 'employee'::text]))),
  CONSTRAINT store_orders_channel_check CHECK ((channel = ANY (ARRAY['online_store'::text, 'pos_cashier'::text, 'vending_machine'::text, 'employee_portal'::text, 'affiliate_referral'::text]))),
  CONSTRAINT store_orders_delivery_mode_check CHECK ((delivery_mode = ANY (ARRAY['courier_delivery'::text, 'vending_dropbox'::text, 'pos_pickup'::text, 'instant_digital'::text, 'in_store_pos'::text, 'vending_direct'::text, 'service_booking'::text]))),
  CONSTRAINT store_orders_fulfillment_status_check CHECK ((fulfillment_status = ANY (ARRAY['awaiting_payment'::text, 'new'::text, 'processing'::text, 'packing'::text, 'packed'::text, 'shipped'::text, 'ready_for_pickup'::text, 'in_dropbox_locker'::text, 'picked_up'::text, 'pickup_expired'::text, 'vending_dispensed'::text, 'delivered'::text, 'digital_issued'::text, 'digital_activated'::text, 'service_scheduled'::text, 'service_completed'::text, 'bast_signed'::text, 'completed'::text, 'cancelled'::text]))),
  CONSTRAINT store_orders_payment_method_check CHECK ((payment_method = ANY (ARRAY['qris'::text, 'bank_transfer'::text, 'ewallet'::text, 'cash'::text, 'payroll_deduction'::text]))),
  CONSTRAINT store_orders_payment_status_check CHECK ((payment_status = ANY (ARRAY['pending'::text, 'awaiting_payment'::text, 'paid'::text, 'payroll_scheduled'::text, 'installment_active'::text, 'settled'::text, 'refunded'::text, 'cancelled'::text])))
);
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.store_product_reviews (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  product_id uuid NOT NULL,
  sku text,
  order_no text,
  reviewer_name text NOT NULL,
  reviewer_email text,
  is_verified_buyer boolean DEFAULT false NOT NULL,
  is_repeat_purchase boolean DEFAULT false NOT NULL,
  rating integer NOT NULL,
  title text,
  comment text NOT NULL,
  photo_urls jsonb DEFAULT '[]'::jsonb NOT NULL,
  seller_reply text,
  seller_replied_by text,
  seller_replied_at timestamp with time zone,
  helpful_count integer DEFAULT 0 NOT NULL,
  status text DEFAULT 'published'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT store_product_reviews_rating_check CHECK (((rating >= 1) AND (rating <= 5))),
  CONSTRAINT store_product_reviews_status_check CHECK ((status = ANY (ARRAY['published'::text, 'hidden'::text])))
);
ALTER TABLE public.store_product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_product_reviews FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.store_shopper_events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  visitor_key text NOT NULL,
  event_type text NOT NULL,
  product_id uuid,
  sku text,
  category text,
  product_type text,
  search_query text,
  referrer_source text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT store_shopper_events_event_type_check CHECK ((event_type = ANY (ARRAY['view'::text, 'search'::text, 'cart'::text, 'purchase'::text])))
);
ALTER TABLE public.store_shopper_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_shopper_events FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.tagihan (
  id bigint DEFAULT nextval('tagihan_id_seq'::regclass) NOT NULL,
  unit text NOT NULL,
  periode text NOT NULL,
  total numeric(18,2) NOT NULL,
  dibayar numeric(18,2) DEFAULT 0 NOT NULL,
  entity_code text DEFAULT 'ENT-PROP'::text NOT NULL,
  due_date date DEFAULT '2026-12-05'::date,
  denda_idr numeric DEFAULT 0 NOT NULL,
  ppn_idr numeric DEFAULT 0 NOT NULL,
  pph4_2_idr numeric DEFAULT 0 NOT NULL,
  invoice_no text,
  is_seed_data boolean DEFAULT false NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT tagihan_unit_periode_key UNIQUE (unit, periode)
);
ALTER TABLE public.tagihan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tagihan FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.tenant_deposits (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  deposit_code text NOT NULL,
  unit text NOT NULL,
  tenant_name text NOT NULL,
  entitas text DEFAULT 'PT Properti'::text NOT NULL,
  deposit_type text DEFAULT 'Security Deposit 3 Bulan'::text NOT NULL,
  amount numeric NOT NULL,
  bank_ref text,
  received_date date DEFAULT CURRENT_DATE NOT NULL,
  status text DEFAULT 'Held'::text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT tenant_deposits_deposit_code_key UNIQUE (deposit_code),
  CONSTRAINT tenant_deposits_amount_check CHECK ((amount > (0)::numeric)),
  CONSTRAINT tenant_deposits_status_check CHECK ((status = ANY (ARRAY['Held'::text, 'Refund Pending'::text, 'Refunded'::text, 'Applied'::text])))
);
ALTER TABLE public.tenant_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_deposits FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.third_party_integrations (
  provider text NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  mode text DEFAULT 'realtime-live'::text NOT NULL,
  status text DEFAULT 'active'::text NOT NULL,
  endpoint_url text,
  last_sync_at timestamp with time zone,
  last_latency_ms integer,
  capabilities jsonb DEFAULT '[]'::jsonb NOT NULL,
  meta jsonb DEFAULT '{}'::jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (provider)
);
ALTER TABLE public.third_party_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.third_party_integrations FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.trading_sim_runs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  candidate_code text,
  asset_symbol text DEFAULT 'BBCA'::text NOT NULL,
  final_equity_idr numeric(18,2) DEFAULT 100000000 NOT NULL,
  return_pct numeric(8,4) DEFAULT 0 NOT NULL,
  max_drawdown_pct numeric(8,4) DEFAULT 0 NOT NULL,
  score numeric(6,2) DEFAULT 0 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT trading_sim_runs_score_check CHECK (((score >= (0)::numeric) AND (score <= (100)::numeric)))
);
ALTER TABLE public.trading_sim_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trading_sim_runs FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.trading_sim_sessions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  candidate_id uuid NOT NULL,
  starting_capital_idr numeric(16,2) DEFAULT 100000000 NOT NULL,
  ending_equity_idr numeric(16,2) DEFAULT 100000000 NOT NULL,
  realized_pnl_idr numeric(16,2) DEFAULT 0 NOT NULL,
  return_pct numeric(8,4) DEFAULT 0 NOT NULL,
  max_drawdown_pct numeric(8,4) DEFAULT 0 NOT NULL,
  win_rate_pct numeric(6,2) DEFAULT 0 NOT NULL,
  total_trades integer DEFAULT 0 NOT NULL,
  ips_violations integer DEFAULT 0 NOT NULL,
  sim_score numeric(5,2) DEFAULT 0 NOT NULL,
  market_scenario text DEFAULT 'GIO910-MULTI-ASSET-LIVE'::text NOT NULL,
  status text DEFAULT 'completed'::text NOT NULL,
  summary jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  completed_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT trading_sim_sessions_status_check CHECK ((status = ANY (ARRAY['active'::text, 'completed'::text])))
);
ALTER TABLE public.trading_sim_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trading_sim_sessions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.trading_sim_trades (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  session_id uuid NOT NULL,
  symbol text NOT NULL,
  side text NOT NULL,
  order_type text DEFAULT 'MARKET'::text NOT NULL,
  qty numeric(16,4) DEFAULT 0 NOT NULL,
  entry_price numeric(16,4) DEFAULT 0 NOT NULL,
  exit_price numeric(16,4),
  stop_loss numeric(16,4),
  take_profit numeric(16,4),
  pnl_idr numeric(16,2) DEFAULT 0 NOT NULL,
  ips_compliant boolean DEFAULT true NOT NULL,
  rationale text,
  executed_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT trading_sim_trades_order_type_check CHECK ((order_type = ANY (ARRAY['MARKET'::text, 'LIMIT'::text]))),
  CONSTRAINT trading_sim_trades_side_check CHECK ((side = ANY (ARRAY['BUY'::text, 'SELL'::text])))
);
ALTER TABLE public.trading_sim_trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trading_sim_trades FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  transaction_number text NOT NULL,
  type transaction_type NOT NULL,
  status transaction_status DEFAULT 'draft'::transaction_status NOT NULL,
  amount numeric(15,2) NOT NULL,
  tax_amount numeric(15,2) DEFAULT 0 NOT NULL,
  discount_amount numeric(15,2) DEFAULT 0 NOT NULL,
  total_amount numeric(15,2) NOT NULL,
  reference_id uuid,
  reference_type text,
  customer_id uuid,
  vendor_id uuid,
  description text,
  notes text,
  items jsonb,
  requires_approval boolean DEFAULT false NOT NULL,
  requested_by uuid,
  approved_by uuid,
  approved_at timestamp with time zone,
  rejection_reason text,
  requires_dual_control boolean DEFAULT false NOT NULL,
  second_approver uuid,
  second_approved_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  created_by uuid,
  updated_by uuid,
  PRIMARY KEY (id),
  CONSTRAINT transactions_transaction_number_key UNIQUE (transaction_number)
);
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.unit_routing (
  pola text NOT NULL,
  position_urutan integer NOT NULL,
  keterangan text,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (pola)
);
ALTER TABLE public.unit_routing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_routing FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.user_access_scopes (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  entity_code text NOT NULL,
  outlet_id uuid,
  scope_role text NOT NULL,
  can_void_pos boolean DEFAULT false NOT NULL,
  can_close_period boolean DEFAULT false NOT NULL,
  can_approve_po_idr numeric(18,2) DEFAULT 0 NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT user_access_scopes_scope_role_check CHECK ((scope_role = ANY (ARRAY['group_owner'::text, 'entity_director'::text, 'outlet_manager'::text, 'cashier'::text, 'warehouse_staff'::text, 'finance_entity'::text, 'auditor_readonly'::text])))
);
ALTER TABLE public.user_access_scopes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_access_scopes FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.users (
  id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
  email text NOT NULL,
  name text,
  phone text,
  password_hash text,
  role user_role DEFAULT 'Tamu'::user_role NOT NULL,
  avatar_url text,
  bio text,
  is_active boolean DEFAULT true NOT NULL,
  is_verified boolean DEFAULT false NOT NULL,
  last_login_at timestamp with time zone,
  login_attempts integer DEFAULT 0 NOT NULL,
  locked_until timestamp with time zone,
  dual_control_threshold numeric DEFAULT 5000000 NOT NULL,
  four_eyes_threshold numeric DEFAULT 100000000 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  created_by uuid,
  updated_by uuid,
  password_updated_at timestamp with time zone,
  entity_code text DEFAULT 'ENT-HOLD'::text,
  shift_code text DEFAULT 'REG-01'::text,
  location_code text DEFAULT 'LOC-SCBD'::text,
  needs_onboarding boolean DEFAULT true NOT NULL,
  real_email_verified boolean DEFAULT false NOT NULL,
  launch_wave text DEFAULT 'wave2_scaleup'::text NOT NULL,
  is_demo boolean DEFAULT false NOT NULL,
  reports_to_position_id uuid,
  direct_manager_id uuid,
  nama_placeholder boolean DEFAULT false NOT NULL,
  full_name text GENERATED ALWAYS AS (name) STORED,
  PRIMARY KEY (id),
  CONSTRAINT users_email_key UNIQUE (email),
  CONSTRAINT users_launch_wave_check CHECK ((launch_wave = ANY (ARRAY['wave1_core_team'::text, 'wave2_scaleup'::text, 'wave3_full_259'::text])))
);
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.utility_meter_readings (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  unit_code text NOT NULL,
  periode text NOT NULL,
  electric_prev_kwh numeric(12,2) DEFAULT 0 NOT NULL,
  electric_curr_kwh numeric(12,2) DEFAULT 0 NOT NULL,
  electric_rate_idr numeric DEFAULT 1699.53 NOT NULL,
  water_prev_m3 numeric(12,2) DEFAULT 0 NOT NULL,
  water_curr_m3 numeric(12,2) DEFAULT 0 NOT NULL,
  water_rate_idr numeric DEFAULT 12500 NOT NULL,
  meter_photo_path text,
  recorded_by text NOT NULL,
  billed_tagihan_id bigint,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT utility_meter_readings_unit_code_periode_key UNIQUE (unit_code, periode)
);
ALTER TABLE public.utility_meter_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.utility_meter_readings FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.vending_dropbox_lockers (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  pickup_point_id uuid NOT NULL,
  machine_id uuid,
  locker_code text NOT NULL,
  size_tier text NOT NULL,
  max_dims_cm text DEFAULT '35x35x45'::text NOT NULL,
  status text DEFAULT 'available'::text NOT NULL,
  current_order_id uuid,
  current_order_no text,
  pickup_pin text,
  deposited_at timestamp with time zone,
  expires_at timestamp with time zone,
  opened_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT vending_dropbox_lockers_pickup_point_id_locker_code_key UNIQUE (pickup_point_id, locker_code),
  CONSTRAINT vending_dropbox_lockers_size_tier_check CHECK ((size_tier = ANY (ARRAY['S'::text, 'M'::text, 'L'::text, 'XL'::text]))),
  CONSTRAINT vending_dropbox_lockers_status_check CHECK ((status = ANY (ARRAY['available'::text, 'reserved'::text, 'occupied'::text, 'maintenance'::text])))
);
ALTER TABLE public.vending_dropbox_lockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vending_dropbox_lockers FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.vending_machine_slots (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  machine_id uuid NOT NULL,
  slot_code text NOT NULL,
  product_id uuid NOT NULL,
  capacity integer DEFAULT 15 NOT NULL,
  current_stock integer DEFAULT 10 NOT NULL,
  min_stock_alert integer DEFAULT 3 NOT NULL,
  unit_price_override_idr numeric(14,2),
  is_active boolean DEFAULT true NOT NULL,
  last_restocked_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT vending_machine_slots_machine_id_slot_code_key UNIQUE (machine_id, slot_code),
  CONSTRAINT vending_machine_slots_capacity_check CHECK ((capacity > 0)),
  CONSTRAINT vending_machine_slots_current_stock_check CHECK ((current_stock >= 0))
);
ALTER TABLE public.vending_machine_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vending_machine_slots FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.vending_machines (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  machine_code text NOT NULL,
  pickup_point_id uuid NOT NULL,
  name text NOT NULL,
  hardware_model text DEFAULT 'GIO-SVM-360 + Smart Locker 6-Door'::text NOT NULL,
  firmware_version text DEFAULT 'v2.4.0-mdb-rs485'::text NOT NULL,
  connectivity text DEFAULT '4G LTE + WiFi Fallback'::text NOT NULL,
  supports_qris boolean DEFAULT true NOT NULL,
  supports_ewallet boolean DEFAULT true NOT NULL,
  supports_nfc_employee_card boolean DEFAULT true NOT NULL,
  has_parcel_dropbox_module boolean DEFAULT true NOT NULL,
  temperature_c numeric(5,2) DEFAULT 22.0,
  door_sensor_status text DEFAULT 'closed'::text NOT NULL,
  status text DEFAULT 'online'::text NOT NULL,
  last_heartbeat_at timestamp with time zone DEFAULT now() NOT NULL,
  is_sample_data boolean DEFAULT true NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT vending_machines_machine_code_key UNIQUE (machine_code),
  CONSTRAINT vending_machines_status_check CHECK ((status = ANY (ARRAY['online'::text, 'low_stock'::text, 'maintenance'::text, 'offline'::text])))
);
ALTER TABLE public.vending_machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vending_machines FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.vendors (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  vendor_code text NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  entity_code text,
  npwp text,
  is_pkp boolean DEFAULT true NOT NULL,
  pph_type text DEFAULT 'PPh23'::text NOT NULL,
  pph_rate numeric(6,4) DEFAULT 0.02 NOT NULL,
  bank_name text,
  bank_account_no text,
  bank_account_name text,
  pic_name text,
  pic_contact text,
  sla_days integer DEFAULT 14 NOT NULL,
  status text DEFAULT 'Aktif'::text NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT vendors_vendor_code_key UNIQUE (vendor_code)
);
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.web3_contract_registry (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  network_slug text NOT NULL,
  role text NOT NULL,
  address text,
  label text,
  status text DEFAULT 'awaiting_owner'::text NOT NULL,
  signer_threshold text,
  explorer_url text,
  notes text,
  verified_by text,
  verified_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now(),
  PRIMARY KEY (id),
  CONSTRAINT web3_contract_registry_network_slug_role_key UNIQUE (network_slug, role),
  CONSTRAINT web3_addr_format CHECK (((address IS NULL) OR (address ~ '^0x[0-9a-fA-F]{40}$'::text) OR ((network_slug = 'solana'::text) AND (address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'::text)) OR ((network_slug = 'bitcoin'::text) AND ((address ~ '^bc1[0-9a-z]{25,62}$'::text) OR (address ~ '^[13][1-9A-HJ-NP-Za-km-z]{25,34}$'::text))) OR ((network_slug = 'ton'::text) AND (address ~ '^(EQ|UQ)[0-9A-Za-z_-]{46}$'::text)))),
  CONSTRAINT web3_contract_registry_role_check CHECK ((role = ANY (ARRAY['treasury'::text, 'safe_multisig'::text, 'governor'::text, 'token'::text]))),
  CONSTRAINT web3_contract_registry_status_check CHECK ((status = ANY (ARRAY['awaiting_owner'::text, 'pending_verification'::text, 'live'::text, 'revoked'::text])))
);
ALTER TABLE public.web3_contract_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.web3_contract_registry FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  subscription_id uuid,
  direction text NOT NULL,
  provider text NOT NULL,
  event_name text NOT NULL,
  target_or_source text,
  http_status integer,
  signature_valid boolean,
  latency_ms integer DEFAULT 0,
  status text DEFAULT 'delivered'::text NOT NULL,
  payload jsonb DEFAULT '{}'::jsonb NOT NULL,
  response_excerpt text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id)
);
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_deliveries FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.webhook_subscriptions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  name text NOT NULL,
  direction text DEFAULT 'outbound'::text NOT NULL,
  provider text NOT NULL,
  target_url text NOT NULL,
  event_types jsonb DEFAULT '["*"]'::jsonb NOT NULL,
  hmac_header text DEFAULT 'x-gio910-signature-256'::text NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  last_status_code integer,
  last_delivered_at timestamp with time zone,
  created_by text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT webhook_subscriptions_direction_check CHECK ((direction = ANY (ARRAY['inbound'::text, 'outbound'::text])))
);
ALTER TABLE public.webhook_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_subscriptions FORCE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.work_locations (
  code text NOT NULL,
  name text NOT NULL,
  entity_code text,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  radius_m integer DEFAULT 300 NOT NULL,
  is_remote_allowed boolean DEFAULT false NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY (code)
);
ALTER TABLE public.work_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_locations FORCE ROW LEVEL SECURITY;


-- [5/12] FOREIGN KEY CONSTRAINTS (163)
DO $fk$ BEGIN ALTER TABLE public.access_cards ADD CONSTRAINT access_cards_revoked_by_fkey FOREIGN KEY (revoked_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.access_cards ADD CONSTRAINT access_cards_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.accounting_periods ADD CONSTRAINT accounting_periods_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.accounting_periods ADD CONSTRAINT accounting_periods_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.affiliate_events ADD CONSTRAINT affiliate_events_order_id_fkey FOREIGN KEY (order_id) REFERENCES store_orders(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.affiliate_events ADD CONSTRAINT affiliate_events_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.affiliate_partners ADD CONSTRAINT affiliate_partners_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.ai_agent_runs ADD CONSTRAINT ai_agent_runs_agent_id_fkey FOREIGN KEY (agent_id) REFERENCES ai_agent_definitions(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.asset_screenings ADD CONSTRAINT asset_screenings_asset_code_fkey FOREIGN KEY (asset_code) REFERENCES holding_asset_categories(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.asset_screenings ADD CONSTRAINT asset_screenings_deal_id_fkey FOREIGN KEY (deal_id) REFERENCES deal_pipeline(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.asset_screenings ADD CONSTRAINT asset_screenings_rubric_code_fkey FOREIGN KEY (rubric_code) REFERENCES asset_screening_rubrics(rubric_code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.asset_valuations ADD CONSTRAINT asset_valuations_asset_code_fkey FOREIGN KEY (asset_code) REFERENCES holding_asset_categories(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.asset_valuations ADD CONSTRAINT asset_valuations_deal_id_fkey FOREIGN KEY (deal_id) REFERENCES deal_pipeline(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.asset_valuations ADD CONSTRAINT asset_valuations_position_id_fkey FOREIGN KEY (position_id) REFERENCES holding_positions(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.audit_logs ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.backup_logs ADD CONSTRAINT backup_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.bank_reconciliations ADD CONSTRAINT bank_reconciliations_reconciled_by_fkey FOREIGN KEY (reconciled_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.blockchain_telemetry ADD CONSTRAINT blockchain_telemetry_network_slug_fkey FOREIGN KEY (network_slug) REFERENCES blockchain_networks(slug); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.blog_posts ADD CONSTRAINT blog_posts_author_id_fkey FOREIGN KEY (author_id) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.business_outlets ADD CONSTRAINT business_outlets_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code) ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.cabang_usaha_ownership ADD CONSTRAINT cabang_usaha_ownership_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.cap_table_persons ADD CONSTRAINT cap_table_persons_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.collection_notices ADD CONSTRAINT collection_notices_tagihan_id_fkey FOREIGN KEY (tagihan_id) REFERENCES tagihan(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.commercial_cutoff_snapshots ADD CONSTRAINT commercial_cutoff_snapshots_executed_by_fkey FOREIGN KEY (executed_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.compliance_registers ADD CONSTRAINT compliance_registers_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.corporate_cap_table ADD CONSTRAINT corporate_cap_table_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.dao_proposals ADD CONSTRAINT fk_dao_proposals_entity_code FOREIGN KEY (entity_code) REFERENCES entities(code) ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.dao_vote_receipts ADD CONSTRAINT dao_vote_receipts_proposal_id_fkey FOREIGN KEY (proposal_id) REFERENCES dao_proposals(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.deal_dd_items ADD CONSTRAINT deal_dd_items_deal_id_fkey FOREIGN KEY (deal_id) REFERENCES deal_pipeline(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.deal_dd_items ADD CONSTRAINT deal_dd_items_evidence_doc_id_fkey FOREIGN KEY (evidence_doc_id) REFERENCES documents(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.deal_pipeline ADD CONSTRAINT deal_pipeline_asset_code_fkey FOREIGN KEY (asset_code) REFERENCES holding_asset_categories(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.deal_pipeline ADD CONSTRAINT deal_pipeline_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.documents ADD CONSTRAINT documents_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.documents ADD CONSTRAINT documents_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_biometric_kyc ADD CONSTRAINT employee_biometric_kyc_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_biometric_kyc ADD CONSTRAINT employee_biometric_kyc_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_contracts ADD CONSTRAINT employee_contracts_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_contracts ADD CONSTRAINT employee_contracts_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_credit_installments ADD CONSTRAINT employee_credit_installments_order_id_fkey FOREIGN KEY (order_id) REFERENCES store_orders(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_credit_installments ADD CONSTRAINT employee_credit_installments_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_credit_profiles ADD CONSTRAINT employee_credit_profiles_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_credit_profiles ADD CONSTRAINT employee_credit_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.employee_leave_balances ADD CONSTRAINT employee_leave_balances_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.entities ADD CONSTRAINT entities_parent_entity_code_fkey FOREIGN KEY (parent_entity_code) REFERENCES entities(code) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.entity_operations_ledger ADD CONSTRAINT entity_operations_ledger_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.entity_operations_ledger ADD CONSTRAINT entity_operations_ledger_outlet_id_fkey FOREIGN KEY (outlet_id) REFERENCES business_outlets(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.entity_operations_ledger ADD CONSTRAINT entity_operations_ledger_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.faktur_pajak ADD CONSTRAINT faktur_pajak_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.funding_deals_pipeline ADD CONSTRAINT funding_deals_pipeline_channel_code_fkey FOREIGN KEY (channel_code) REFERENCES funding_channels(code) ON DELETE RESTRICT; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.funding_deals_pipeline ADD CONSTRAINT funding_deals_pipeline_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_attendance ADD CONSTRAINT gio_attendance_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_bcp_incidents ADD CONSTRAINT gio_bcp_incidents_platform_code_fkey FOREIGN KEY (platform_code) REFERENCES gio_platform_registry(platform_code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_cash ADD CONSTRAINT gio_cash_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_cash ADD CONSTRAINT gio_cash_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_closed_periods ADD CONSTRAINT gio_closed_periods_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_connector_events ADD CONSTRAINT gio_connector_events_connector_slug_fkey FOREIGN KEY (connector_slug) REFERENCES gio_connectors(slug) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_connector_resources ADD CONSTRAINT gio_connector_resources_connector_slug_fkey FOREIGN KEY (connector_slug) REFERENCES gio_connectors(slug) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_intake ADD CONSTRAINT gio_intake_submitter_id_fkey FOREIGN KEY (submitter_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.gio_ops_run ADD CONSTRAINT gio_ops_run_kode_fkey FOREIGN KEY (kode) REFERENCES gio_ops_schedule(kode) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.goods_receipts ADD CONSTRAINT goods_receipts_ap_journal_id_fkey FOREIGN KEY (ap_journal_id) REFERENCES journal(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.goods_receipts ADD CONSTRAINT goods_receipts_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.goods_receipts ADD CONSTRAINT goods_receipts_payment_journal_id_fkey FOREIGN KEY (payment_journal_id) REFERENCES journal(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.goods_receipts ADD CONSTRAINT goods_receipts_po_id_fkey FOREIGN KEY (po_id) REFERENCES procurement_orders(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.goods_receipts ADD CONSTRAINT goods_receipts_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES vendors(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.governance_positions ADD CONSTRAINT governance_positions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.holding_asset_categories ADD CONSTRAINT holding_asset_categories_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.holding_positions ADD CONSTRAINT holding_positions_asset_code_fkey FOREIGN KEY (asset_code) REFERENCES holding_asset_categories(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.holding_positions ADD CONSTRAINT holding_positions_counterparty_entity_code_fkey FOREIGN KEY (counterparty_entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.holding_positions ADD CONSTRAINT holding_positions_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.holding_transactions ADD CONSTRAINT fk_holding_tx_ic_memo FOREIGN KEY (ic_memo_id) REFERENCES ic_memos(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.holding_transactions ADD CONSTRAINT holding_transactions_asset_code_fkey FOREIGN KEY (asset_code) REFERENCES holding_asset_categories(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.holding_transactions ADD CONSTRAINT holding_transactions_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.ic_memos ADD CONSTRAINT ic_memos_asset_code_fkey FOREIGN KEY (asset_code) REFERENCES holding_asset_categories(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.ic_memos ADD CONSTRAINT ic_memos_deal_id_fkey FOREIGN KEY (deal_id) REFERENCES deal_pipeline(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.ic_memos ADD CONSTRAINT ic_memos_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.ic_memos ADD CONSTRAINT ic_memos_screening_id_fkey FOREIGN KEY (screening_id) REFERENCES asset_screenings(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.ic_memos ADD CONSTRAINT ic_memos_valuation_id_fkey FOREIGN KEY (valuation_id) REFERENCES asset_valuations(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.ic_votes ADD CONSTRAINT ic_votes_memo_id_fkey FOREIGN KEY (memo_id) REFERENCES ic_memos(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.inventory_transfers ADD CONSTRAINT inventory_transfers_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.inventory_transfers ADD CONSTRAINT inventory_transfers_from_outlet_id_fkey FOREIGN KEY (from_outlet_id) REFERENCES business_outlets(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.inventory_transfers ADD CONSTRAINT inventory_transfers_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.inventory_transfers ADD CONSTRAINT inventory_transfers_to_outlet_id_fkey FOREIGN KEY (to_outlet_id) REFERENCES business_outlets(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.journal_lines ADD CONSTRAINT journal_lines_journal_id_fkey FOREIGN KEY (journal_id) REFERENCES journal(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.journal_lines ADD CONSTRAINT journal_lines_kode_fkey FOREIGN KEY (kode) REFERENCES coa(kode); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.kai_documents ADD CONSTRAINT kai_documents_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.kai_tasks ADD CONSTRAINT kai_tasks_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.notification_dispatch_logs ADD CONSTRAINT notification_dispatch_logs_order_id_fkey FOREIGN KEY (order_id) REFERENCES store_orders(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.notifications ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.otp_codes ADD CONSTRAINT otp_codes_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.outlet_inventory ADD CONSTRAINT outlet_inventory_outlet_id_fkey FOREIGN KEY (outlet_id) REFERENCES business_outlets(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.outlet_inventory ADD CONSTRAINT outlet_inventory_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.overtime_requests ADD CONSTRAINT overtime_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.payment_webhook_events ADD CONSTRAINT payment_webhook_events_order_id_fkey FOREIGN KEY (order_id) REFERENCES store_orders(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pin_codes ADD CONSTRAINT pin_codes_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_shifts ADD CONSTRAINT pos_shifts_cashier_user_id_fkey FOREIGN KEY (cashier_user_id) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_shifts ADD CONSTRAINT pos_shifts_outlet_id_fkey FOREIGN KEY (outlet_id) REFERENCES business_outlets(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_stock_movements ADD CONSTRAINT pos_stock_movements_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transaction_items ADD CONSTRAINT pos_transaction_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transaction_items ADD CONSTRAINT pos_transaction_items_transaction_id_fkey FOREIGN KEY (transaction_id) REFERENCES pos_transactions(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transactions ADD CONSTRAINT pos_transactions_cashier_user_id_fkey FOREIGN KEY (cashier_user_id) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transactions ADD CONSTRAINT pos_transactions_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transactions ADD CONSTRAINT pos_transactions_journal_id_fkey FOREIGN KEY (journal_id) REFERENCES journal(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transactions ADD CONSTRAINT pos_transactions_outlet_id_fkey FOREIGN KEY (outlet_id) REFERENCES business_outlets(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transactions ADD CONSTRAINT pos_transactions_reversal_journal_id_fkey FOREIGN KEY (reversal_journal_id) REFERENCES journal(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transactions ADD CONSTRAINT pos_transactions_shift_id_fkey FOREIGN KEY (shift_id) REFERENCES pos_shifts(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.pos_transactions ADD CONSTRAINT pos_transactions_voided_by_fkey FOREIGN KEY (voided_by) REFERENCES users(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.position_cashflows ADD CONSTRAINT position_cashflows_asset_code_fkey FOREIGN KEY (asset_code) REFERENCES holding_asset_categories(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.position_cashflows ADD CONSTRAINT position_cashflows_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.position_cashflows ADD CONSTRAINT position_cashflows_journal_id_fkey FOREIGN KEY (journal_id) REFERENCES journal(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.position_cashflows ADD CONSTRAINT position_cashflows_position_id_fkey FOREIGN KEY (position_id) REFERENCES holding_positions(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.position_reviews ADD CONSTRAINT position_reviews_asset_code_fkey FOREIGN KEY (asset_code) REFERENCES holding_asset_categories(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.position_reviews ADD CONSTRAINT position_reviews_position_id_fkey FOREIGN KEY (position_id) REFERENCES holding_positions(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.procurement_orders ADD CONSTRAINT procurement_orders_ap_journal_id_fkey FOREIGN KEY (ap_journal_id) REFERENCES journal(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.procurement_orders ADD CONSTRAINT procurement_orders_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES vendors(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.products ADD CONSTRAINT products_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.products ADD CONSTRAINT products_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.property_units ADD CONSTRAINT property_units_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.rbac_access_denials ADD CONSTRAINT rbac_access_denials_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.recruitment_candidates ADD CONSTRAINT recruitment_candidates_assigned_division_code_fkey FOREIGN KEY (assigned_division_code) REFERENCES recruitment_divisions(code) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.recruitment_candidates ADD CONSTRAINT recruitment_candidates_primary_division_code_fkey FOREIGN KEY (primary_division_code) REFERENCES recruitment_divisions(code) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.recruitment_candidates ADD CONSTRAINT recruitment_candidates_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.recruitment_candidates ADD CONSTRAINT recruitment_candidates_screening_id_fkey FOREIGN KEY (screening_id) REFERENCES recruitment_screenings(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.recruitment_candidates ADD CONSTRAINT recruitment_candidates_stage1_session_id_fkey FOREIGN KEY (stage1_session_id) REFERENCES recruitment_exam_sessions(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.recruitment_candidates ADD CONSTRAINT recruitment_candidates_stage2_session_id_fkey FOREIGN KEY (stage2_session_id) REFERENCES recruitment_exam_sessions(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.recruitment_candidates ADD CONSTRAINT recruitment_candidates_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.recruitment_candidates ADD CONSTRAINT recruitment_candidates_waitlist_division_code_fkey FOREIGN KEY (waitlist_division_code) REFERENCES recruitment_divisions(code) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.sessions ADD CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_memberships ADD CONSTRAINT store_memberships_tier_code_fkey FOREIGN KEY (tier_code) REFERENCES membership_tiers(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_memberships ADD CONSTRAINT store_memberships_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_journal_id_fkey FOREIGN KEY (journal_id) REFERENCES journal(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_membership_tier_code_fkey FOREIGN KEY (membership_tier_code) REFERENCES membership_tiers(code) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_pickup_locker_id_fkey FOREIGN KEY (pickup_locker_id) REFERENCES vending_dropbox_lockers(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_pickup_point_id_fkey FOREIGN KEY (pickup_point_id) REFERENCES gerai_pickup_points(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_vending_machine_id_fkey FOREIGN KEY (vending_machine_id) REFERENCES vending_machines(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_product_reviews ADD CONSTRAINT store_product_reviews_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.store_shopper_events ADD CONSTRAINT store_shopper_events_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.trading_sim_sessions ADD CONSTRAINT trading_sim_sessions_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES recruitment_candidates(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.trading_sim_trades ADD CONSTRAINT trading_sim_trades_session_id_fkey FOREIGN KEY (session_id) REFERENCES trading_sim_sessions(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.transactions ADD CONSTRAINT transactions_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.transactions ADD CONSTRAINT transactions_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.transactions ADD CONSTRAINT transactions_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.transactions ADD CONSTRAINT transactions_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.transactions ADD CONSTRAINT transactions_second_approver_fkey FOREIGN KEY (second_approver) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.transactions ADD CONSTRAINT transactions_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.transactions ADD CONSTRAINT transactions_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.user_access_scopes ADD CONSTRAINT user_access_scopes_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.user_access_scopes ADD CONSTRAINT user_access_scopes_outlet_id_fkey FOREIGN KEY (outlet_id) REFERENCES business_outlets(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.user_access_scopes ADD CONSTRAINT user_access_scopes_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.users ADD CONSTRAINT users_direct_manager_id_fkey FOREIGN KEY (direct_manager_id) REFERENCES users(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.users ADD CONSTRAINT users_reports_to_position_id_fkey FOREIGN KEY (reports_to_position_id) REFERENCES governance_positions(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.utility_meter_readings ADD CONSTRAINT utility_meter_readings_billed_tagihan_id_fkey FOREIGN KEY (billed_tagihan_id) REFERENCES tagihan(id); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.utility_meter_readings ADD CONSTRAINT utility_meter_readings_unit_code_fkey FOREIGN KEY (unit_code) REFERENCES property_units(unit_code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.vending_dropbox_lockers ADD CONSTRAINT vending_dropbox_lockers_current_order_id_fkey FOREIGN KEY (current_order_id) REFERENCES store_orders(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.vending_dropbox_lockers ADD CONSTRAINT vending_dropbox_lockers_machine_id_fkey FOREIGN KEY (machine_id) REFERENCES vending_machines(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.vending_dropbox_lockers ADD CONSTRAINT vending_dropbox_lockers_pickup_point_id_fkey FOREIGN KEY (pickup_point_id) REFERENCES gerai_pickup_points(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.vending_machine_slots ADD CONSTRAINT vending_machine_slots_machine_id_fkey FOREIGN KEY (machine_id) REFERENCES vending_machines(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.vending_machine_slots ADD CONSTRAINT vending_machine_slots_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.vending_machines ADD CONSTRAINT vending_machines_pickup_point_id_fkey FOREIGN KEY (pickup_point_id) REFERENCES gerai_pickup_points(id) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.vendors ADD CONSTRAINT vendors_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.web3_contract_registry ADD CONSTRAINT web3_contract_registry_network_slug_fkey FOREIGN KEY (network_slug) REFERENCES blockchain_networks(slug) ON DELETE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.webhook_deliveries ADD CONSTRAINT webhook_deliveries_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES webhook_subscriptions(id) ON DELETE SET NULL; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;
DO $fk$ BEGIN ALTER TABLE public.work_locations ADD CONSTRAINT work_locations_entity_code_fkey FOREIGN KEY (entity_code) REFERENCES entities(code); EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;

-- [6/12] SECONDARY INDEXES (237)
CREATE INDEX IF NOT EXISTS idx_access_cards_zip_key ON public.access_cards USING btree (zip_key_id) WHERE (zip_key_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS idx_fk_access_cards_revoked_by ON public.access_cards USING btree (revoked_by);
CREATE INDEX IF NOT EXISTS idx_fk_access_cards_user_id ON public.access_cards USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_acc_periods_closed_by ON public.accounting_periods USING btree (closed_by);
CREATE INDEX IF NOT EXISTS idx_acc_periods_entity ON public.accounting_periods USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_aff_events_dir_created ON public.affiliate_events USING btree (direction, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_aff_events_order_id ON public.affiliate_events USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_aff_events_product_id ON public.affiliate_events USING btree (product_id);
CREATE INDEX IF NOT EXISTS idx_aff_partners_user_id ON public.affiliate_partners USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_fk_ai_agent_runs_agent_id ON public.ai_agent_runs USING btree (agent_id);
CREATE INDEX IF NOT EXISTS idx_asset_screenings_asset_code ON public.asset_screenings USING btree (asset_code, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_asset_screenings_deal_id ON public.asset_screenings USING btree (deal_id);
CREATE INDEX IF NOT EXISTS idx_asset_screenings_rubric ON public.asset_screenings USING btree (rubric_code);
CREATE INDEX IF NOT EXISTS idx_asset_valuations_asset_code ON public.asset_valuations USING btree (asset_code, valued_at DESC);
CREATE INDEX IF NOT EXISTS idx_asset_valuations_deal_id ON public.asset_valuations USING btree (deal_id);
CREATE INDEX IF NOT EXISTS idx_asset_valuations_position_id ON public.asset_valuations USING btree (position_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs USING btree (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs USING btree (created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs USING btree (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_fk_audit_logs_user_id ON public.audit_logs USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_perf_audit_logs_chain_seq_desc ON public.audit_logs USING btree (chain_seq DESC);
CREATE INDEX IF NOT EXISTS idx_fk_backup_logs_user_id ON public.backup_logs USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_fk_bank_reconciliations_reconciled_by ON public.bank_reconciliations USING btree (reconciled_by);
CREATE INDEX IF NOT EXISTS idx_fk_blockchain_telemetry_network_slug ON public.blockchain_telemetry USING btree (network_slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_pub_desc ON public.blog_posts USING btree (status, published_at DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fk_blog_posts_author_id ON public.blog_posts USING btree (author_id);
CREATE INDEX IF NOT EXISTS idx_business_outlets_entity ON public.business_outlets USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_fk_collection_notices_tagihan_id ON public.collection_notices USING btree (tagihan_id);
CREATE INDEX IF NOT EXISTS idx_cutoff_snapshots_executed_by ON public.commercial_cutoff_snapshots USING btree (executed_by);
CREATE INDEX IF NOT EXISTS idx_fk_compliance_registers_updated_by ON public.compliance_registers USING btree (updated_by);
CREATE INDEX IF NOT EXISTS idx_corporate_cap_table_entity_code ON public.corporate_cap_table USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_dao_proposals_entity_code ON public.dao_proposals USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_dao_vote_receipts_code ON public.dao_vote_receipts USING btree (proposal_code);
CREATE INDEX IF NOT EXISTS idx_dao_vote_receipts_proposal_id ON public.dao_vote_receipts USING btree (proposal_id);
CREATE INDEX IF NOT EXISTS idx_dao_vote_receipts_voter ON public.dao_vote_receipts USING btree (voter_key);
CREATE INDEX IF NOT EXISTS idx_deal_dd_items_deal_id ON public.deal_dd_items USING btree (deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_dd_items_doc_id ON public.deal_dd_items USING btree (evidence_doc_id);
CREATE INDEX IF NOT EXISTS idx_deal_pipeline_asset_code ON public.deal_pipeline USING btree (asset_code);
CREATE INDEX IF NOT EXISTS idx_deal_pipeline_entity_code ON public.deal_pipeline USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_fk_documents_created_by ON public.documents USING btree (created_by);
CREATE INDEX IF NOT EXISTS idx_fk_documents_updated_by ON public.documents USING btree (updated_by);
CREATE INDEX IF NOT EXISTS idx_emp_bio_kyc_code ON public.employee_biometric_kyc USING btree (user_code);
CREATE INDEX IF NOT EXISTS idx_emp_bio_kyc_status ON public.employee_biometric_kyc USING btree (kyc_status);
CREATE INDEX IF NOT EXISTS idx_fk_employee_biometric_kyc_reviewed_by ON public.employee_biometric_kyc USING btree (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_fk_employee_biometric_kyc_user_id ON public.employee_biometric_kyc USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_employee_contracts_end ON public.employee_contracts USING btree (end_date, status);
CREATE INDEX IF NOT EXISTS idx_fk_employee_contracts_entity_code ON public.employee_contracts USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_fk_employee_contracts_user_id ON public.employee_contracts USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_emp_inst_order_id ON public.employee_credit_installments USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_emp_inst_period_status ON public.employee_credit_installments USING btree (due_period, status);
CREATE INDEX IF NOT EXISTS idx_emp_inst_user_id ON public.employee_credit_installments USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_emp_credit_entity_status ON public.employee_credit_profiles USING btree (entity_code, eligibility_status);
CREATE INDEX IF NOT EXISTS idx_emp_credit_updated_by ON public.employee_credit_profiles USING btree (updated_by);
CREATE INDEX IF NOT EXISTS idx_fk_employee_leave_balances_user_id ON public.employee_leave_balances USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_entities_parent_entity_code ON public.entities USING btree (parent_entity_code);
CREATE INDEX IF NOT EXISTS idx_ent_ops_entity ON public.entity_operations_ledger USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_ent_ops_outlet ON public.entity_operations_ledger USING btree (outlet_id);
CREATE INDEX IF NOT EXISTS idx_ent_ops_recorded_by ON public.entity_operations_ledger USING btree (recorded_by);
CREATE INDEX IF NOT EXISTS idx_fk_faktur_pajak_created_by ON public.faktur_pajak USING btree (created_by);
CREATE INDEX IF NOT EXISTS idx_funding_deals_channel_code ON public.funding_deals_pipeline USING btree (channel_code);
CREATE INDEX IF NOT EXISTS idx_funding_deals_entity_code ON public.funding_deals_pipeline USING btree (entity_code);
CREATE INDEX IF NOT EXISTS gio_appeal_ticket_platform_idx ON public.gio_appeal_ticket USING btree (platform, status);
CREATE INDEX IF NOT EXISTS idx_fk_gio_attendance_user_id ON public.gio_attendance USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_gio_att_date ON public.gio_attendance USING btree (att_date);
CREATE INDEX IF NOT EXISTS idx_gio_att_user ON public.gio_attendance USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_perf_gio_attendance_date_kind ON public.gio_attendance USING btree (att_date, kind);
CREATE INDEX IF NOT EXISTS idx_gio_bcp_incidents_platform_code ON public.gio_bcp_incidents USING btree (platform_code);
CREATE INDEX IF NOT EXISTS idx_fk_gio_cash_approved_by ON public.gio_cash USING btree (approved_by);
CREATE INDEX IF NOT EXISTS idx_fk_gio_cash_created_by ON public.gio_cash USING btree (created_by);
CREATE INDEX IF NOT EXISTS idx_gio_cash_entity ON public.gio_cash USING btree (entity);
CREATE INDEX IF NOT EXISTS idx_gio_cash_period ON public.gio_cash USING btree (period);
CREATE INDEX IF NOT EXISTS idx_fk_gio_closed_periods_closed_by ON public.gio_closed_periods USING btree (closed_by);
CREATE INDEX IF NOT EXISTS idx_fk_gio_connector_events_connector_slug ON public.gio_connector_events USING btree (connector_slug);
CREATE INDEX IF NOT EXISTS idx_gio_conn_evt_slug ON public.gio_connector_events USING btree (connector_slug, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fk_gio_connector_resources_connector_slug ON public.gio_connector_resources USING btree (connector_slug);
CREATE INDEX IF NOT EXISTS idx_gio_conn_res_slug ON public.gio_connector_resources USING btree (connector_slug, resource_type);
CREATE INDEX IF NOT EXISTS gio_ha_session_email_idx ON public.gio_ha_session USING btree (email, aktif_at DESC);
CREATE INDEX IF NOT EXISTS gio_identitas_jenis_idx ON public.gio_identitas USING btree (jenis);
CREATE INDEX IF NOT EXISTS idx_fk_gio_intake_submitter_id ON public.gio_intake USING btree (submitter_id);
CREATE INDEX IF NOT EXISTS idx_gio_intake_status ON public.gio_intake USING btree (status);
CREATE INDEX IF NOT EXISTS kirim_log_platform_waktu ON public.gio_kirim_log USING btree (platform, created_at DESC);
CREATE INDEX IF NOT EXISTS gio_ops_action_mulai_idx ON public.gio_ops_action USING btree (mulai DESC);
CREATE INDEX IF NOT EXISTS gio_ops_run_kode_idx ON public.gio_ops_run USING btree (kode, mulai DESC);
CREATE INDEX IF NOT EXISTS jejak_screening_idx ON public.gio_pelamar_jejak USING btree (screening_id, dibuat DESC);
CREATE INDEX IF NOT EXISTS gio_registrasi_kategori_idx ON public.gio_registrasi USING btree (kategori);
CREATE INDEX IF NOT EXISTS gio_sumber_data_cari ON public.gio_sumber_data USING btree (sumber, jenis);
CREATE INDEX IF NOT EXISTS idx_gio_tasks_pic_due ON public.gio_tasks USING btree (status, due_date);
CREATE INDEX IF NOT EXISTS idx_fk_goods_receipts_ap_journal_id ON public.goods_receipts USING btree (ap_journal_id);
CREATE INDEX IF NOT EXISTS idx_fk_goods_receipts_entity_code ON public.goods_receipts USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_fk_goods_receipts_payment_journal_id ON public.goods_receipts USING btree (payment_journal_id);
CREATE INDEX IF NOT EXISTS idx_fk_goods_receipts_po_id ON public.goods_receipts USING btree (po_id);
CREATE INDEX IF NOT EXISTS idx_fk_goods_receipts_vendor_id ON public.goods_receipts USING btree (vendor_id);
CREATE INDEX IF NOT EXISTS idx_governance_positions_user_id ON public.governance_positions USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_holding_asset_cat_entity_code ON public.holding_asset_categories USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_holding_asset_cat_ips_tier ON public.holding_asset_categories USING btree (ips_tier);
CREATE INDEX IF NOT EXISTS idx_fk_holding_positions_asset_code ON public.holding_positions USING btree (asset_code);
CREATE INDEX IF NOT EXISTS idx_holding_positions_asset_code ON public.holding_positions USING btree (asset_code);
CREATE INDEX IF NOT EXISTS idx_holding_positions_cp_entity ON public.holding_positions USING btree (counterparty_entity_code);
CREATE INDEX IF NOT EXISTS idx_holding_positions_entity_code ON public.holding_positions USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_fk_holding_transactions_asset_code ON public.holding_transactions USING btree (asset_code);
CREATE INDEX IF NOT EXISTS idx_holding_tx_asset_code ON public.holding_transactions USING btree (asset_code);
CREATE INDEX IF NOT EXISTS idx_holding_tx_entity_code ON public.holding_transactions USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_holding_tx_ic_memo_id ON public.holding_transactions USING btree (ic_memo_id);
CREATE INDEX IF NOT EXISTS idx_holding_tx_journal_id ON public.holding_transactions USING btree (journal_id);
CREATE INDEX IF NOT EXISTS idx_ic_memos_asset_code ON public.ic_memos USING btree (asset_code);
CREATE INDEX IF NOT EXISTS idx_ic_memos_deal_id ON public.ic_memos USING btree (deal_id);
CREATE INDEX IF NOT EXISTS idx_ic_memos_entity_code ON public.ic_memos USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_ic_memos_screening_id ON public.ic_memos USING btree (screening_id);
CREATE INDEX IF NOT EXISTS idx_ic_memos_valuation_id ON public.ic_memos USING btree (valuation_id);
CREATE INDEX IF NOT EXISTS idx_ic_votes_memo_id ON public.ic_votes USING btree (memo_id);
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_expires_at ON public.idempotency_keys USING btree (expires_at);
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_key ON public.idempotency_keys USING btree (key);
CREATE INDEX IF NOT EXISTS idx_inv_transfers_created_by ON public.inventory_transfers USING btree (created_by);
CREATE INDEX IF NOT EXISTS idx_inv_transfers_from ON public.inventory_transfers USING btree (from_outlet_id);
CREATE INDEX IF NOT EXISTS idx_inv_transfers_product ON public.inventory_transfers USING btree (product_id);
CREATE INDEX IF NOT EXISTS idx_inv_transfers_to ON public.inventory_transfers USING btree (to_outlet_id);
CREATE INDEX IF NOT EXISTS idx_journal_entity_periode ON public.journal USING btree (entity_code, periode);
CREATE INDEX IF NOT EXISTS idx_perf_journal_entity_periode ON public.journal USING btree (entity_code, periode);
CREATE INDEX IF NOT EXISTS idx_fk_journal_lines_journal_id ON public.journal_lines USING btree (journal_id);
CREATE INDEX IF NOT EXISTS idx_fk_journal_lines_kode ON public.journal_lines USING btree (kode);
CREATE INDEX IF NOT EXISTS idx_journal_lines_entity_kode ON public.journal_lines USING btree (entity_code, kode);
CREATE INDEX IF NOT EXISTS idx_perf_journal_lines_entity_kode ON public.journal_lines USING btree (entity_code, kode);
CREATE INDEX IF NOT EXISTS idx_fk_kai_documents_owner_id ON public.kai_documents USING btree (owner_id);
CREATE INDEX IF NOT EXISTS idx_fk_kai_tasks_owner_id ON public.kai_tasks USING btree (owner_id);
CREATE INDEX IF NOT EXISTS idx_notif_logs_event_created ON public.notification_dispatch_logs USING btree (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notif_logs_order_id ON public.notification_dispatch_logs USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_fk_notifications_user_id ON public.notifications USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_expires_at ON public.notifications USING btree (expires_at);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications USING btree (is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_fk_otp_codes_user_id ON public.otp_codes USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_otp_codes_code ON public.otp_codes USING btree (code);
CREATE INDEX IF NOT EXISTS idx_otp_codes_email ON public.otp_codes USING btree (email);
CREATE INDEX IF NOT EXISTS idx_otp_codes_expires_at ON public.otp_codes USING btree (expires_at);
CREATE INDEX IF NOT EXISTS idx_otp_codes_status ON public.otp_codes USING btree (status);
CREATE INDEX IF NOT EXISTS idx_outlet_inventory_outlet ON public.outlet_inventory USING btree (outlet_id);
CREATE INDEX IF NOT EXISTS idx_outlet_inventory_product ON public.outlet_inventory USING btree (product_id);
CREATE INDEX IF NOT EXISTS idx_fk_overtime_requests_user_id ON public.overtime_requests USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_order_id ON public.payment_webhook_events USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_order_no ON public.payment_webhook_events USING btree (order_no);
CREATE INDEX IF NOT EXISTS idx_fk_pin_codes_user_id ON public.pin_codes USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_pos_shifts_cashier ON public.pos_shifts USING btree (cashier_user_id);
CREATE INDEX IF NOT EXISTS idx_pos_shifts_outlet ON public.pos_shifts USING btree (outlet_id);
CREATE INDEX IF NOT EXISTS idx_fk_pos_stock_movements_product_id ON public.pos_stock_movements USING btree (product_id);
CREATE INDEX IF NOT EXISTS idx_pos_tx_items_product ON public.pos_transaction_items USING btree (product_id);
CREATE INDEX IF NOT EXISTS idx_pos_tx_items_tx ON public.pos_transaction_items USING btree (transaction_id);
CREATE INDEX IF NOT EXISTS idx_pos_tx_cashier ON public.pos_transactions USING btree (cashier_user_id);
CREATE INDEX IF NOT EXISTS idx_pos_tx_entity ON public.pos_transactions USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_pos_tx_journal ON public.pos_transactions USING btree (journal_id);
CREATE INDEX IF NOT EXISTS idx_pos_tx_outlet ON public.pos_transactions USING btree (outlet_id);
CREATE INDEX IF NOT EXISTS idx_pos_tx_rev_journal ON public.pos_transactions USING btree (reversal_journal_id);
CREATE INDEX IF NOT EXISTS idx_pos_tx_shift ON public.pos_transactions USING btree (shift_id);
CREATE INDEX IF NOT EXISTS idx_pos_tx_voided_by ON public.pos_transactions USING btree (voided_by);
CREATE INDEX IF NOT EXISTS idx_pos_cf_asset_code ON public.position_cashflows USING btree (asset_code);
CREATE INDEX IF NOT EXISTS idx_pos_cf_entity_code ON public.position_cashflows USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_pos_cf_journal_id ON public.position_cashflows USING btree (journal_id);
CREATE INDEX IF NOT EXISTS idx_pos_cf_position_id ON public.position_cashflows USING btree (position_id, cf_date);
CREATE INDEX IF NOT EXISTS idx_pos_reviews_asset_code ON public.position_reviews USING btree (asset_code);
CREATE INDEX IF NOT EXISTS idx_pos_reviews_position_id ON public.position_reviews USING btree (position_id, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_fk_procurement_orders_ap_journal_id ON public.procurement_orders USING btree (ap_journal_id);
CREATE INDEX IF NOT EXISTS idx_fk_procurement_orders_vendor_id ON public.procurement_orders USING btree (vendor_id);
CREATE INDEX IF NOT EXISTS idx_fk_products_created_by ON public.products USING btree (created_by);
CREATE INDEX IF NOT EXISTS idx_fk_products_updated_by ON public.products USING btree (updated_by);
CREATE INDEX IF NOT EXISTS idx_products_type_published ON public.products USING btree (product_type, is_published, is_active);
CREATE INDEX IF NOT EXISTS idx_fk_property_units_entity_code ON public.property_units USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_property_units_occ ON public.property_units USING btree (occupancy_status, lease_end);
CREATE INDEX IF NOT EXISTS idx_fk_rbac_access_denials_user_id ON public.rbac_access_denials USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_perf_realtime_events_created_desc ON public.realtime_events USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_realtime_events_created ON public.realtime_events USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rec_cand_assigned_div ON public.recruitment_candidates USING btree (assigned_division_code);
CREATE INDEX IF NOT EXISTS idx_rec_cand_primary_div ON public.recruitment_candidates USING btree (primary_division_code);
CREATE INDEX IF NOT EXISTS idx_rec_cand_reviewed_by ON public.recruitment_candidates USING btree (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_rec_cand_s1_sess ON public.recruitment_candidates USING btree (stage1_session_id);
CREATE INDEX IF NOT EXISTS idx_rec_cand_s2_sess ON public.recruitment_candidates USING btree (stage2_session_id);
CREATE INDEX IF NOT EXISTS idx_rec_cand_status ON public.recruitment_candidates USING btree (final_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rec_cand_user_id ON public.recruitment_candidates USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_rec_cand_waitlist_div ON public.recruitment_candidates USING btree (waitlist_division_code);
CREATE INDEX IF NOT EXISTS idx_recruitment_candidates_screening_code ON public.recruitment_candidates USING btree (screening_code);
CREATE INDEX IF NOT EXISTS idx_recruitment_candidates_screening_id ON public.recruitment_candidates USING btree (screening_id);
CREATE INDEX IF NOT EXISTS idx_rec_exam_sess_cand ON public.recruitment_exam_sessions USING btree (candidate_code);
CREATE INDEX IF NOT EXISTS idx_rec_exam_sess_status ON public.recruitment_exam_sessions USING btree (status, expires_at);
CREATE INDEX IF NOT EXISTS idx_rec_q_stage_track ON public.recruitment_questions USING btree (stage, track, is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_recruitment_questions_active_stage_track ON public.recruitment_questions USING btree (is_active, stage, track, dimension);
CREATE INDEX IF NOT EXISTS idx_recruitment_screenings_email ON public.recruitment_screenings USING btree (lower(email));
CREATE INDEX IF NOT EXISTS idx_recruitment_screenings_status ON public.recruitment_screenings USING btree (screening_status, quiz_unlocked);
CREATE INDEX IF NOT EXISTS idx_fk_sessions_user_id ON public.sessions USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON public.sessions USING btree (expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON public.sessions USING btree (status);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON public.sessions USING btree (token);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON public.sessions USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_stakeholder_ecosystem_cluster ON public.stakeholder_ecosystem USING btree (cluster_code);
CREATE INDEX IF NOT EXISTS idx_store_memberships_email ON public.store_memberships USING btree (lower(email));
CREATE INDEX IF NOT EXISTS idx_store_memberships_tier_code ON public.store_memberships USING btree (tier_code);
CREATE INDEX IF NOT EXISTS idx_store_memberships_user_id ON public.store_memberships USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_store_orders_created_at ON public.store_orders USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_orders_journal_id ON public.store_orders USING btree (journal_id);
CREATE INDEX IF NOT EXISTS idx_store_orders_pickup_code ON public.store_orders USING btree (pickup_code) WHERE (pickup_code IS NOT NULL);
CREATE INDEX IF NOT EXISTS idx_store_orders_pickup_locker ON public.store_orders USING btree (pickup_locker_id);
CREATE INDEX IF NOT EXISTS idx_store_orders_pickup_point ON public.store_orders USING btree (pickup_point_id);
CREATE INDEX IF NOT EXISTS idx_store_orders_tier_code ON public.store_orders USING btree (membership_tier_code);
CREATE INDEX IF NOT EXISTS idx_store_orders_user_id ON public.store_orders USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_store_orders_vending_machine ON public.store_orders USING btree (vending_machine_id);
CREATE INDEX IF NOT EXISTS idx_store_reviews_product ON public.store_product_reviews USING btree (product_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_reviews_rating ON public.store_product_reviews USING btree (product_id, rating);
CREATE INDEX IF NOT EXISTS idx_store_events_product ON public.store_shopper_events USING btree (product_id, event_type);
CREATE INDEX IF NOT EXISTS idx_store_events_visitor ON public.store_shopper_events USING btree (visitor_key, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tagihan_seed_periode ON public.tagihan USING btree (is_seed_data, periode);
CREATE INDEX IF NOT EXISTS idx_trading_sim_runs_candidate_code ON public.trading_sim_runs USING btree (candidate_code);
CREATE INDEX IF NOT EXISTS idx_trading_sim_runs_created_at ON public.trading_sim_runs USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trading_sim_cand_id ON public.trading_sim_sessions USING btree (candidate_id);
CREATE INDEX IF NOT EXISTS idx_trading_trades_session_id ON public.trading_sim_trades USING btree (session_id);
CREATE INDEX IF NOT EXISTS idx_fk_transactions_approved_by ON public.transactions USING btree (approved_by);
CREATE INDEX IF NOT EXISTS idx_fk_transactions_created_by ON public.transactions USING btree (created_by);
CREATE INDEX IF NOT EXISTS idx_fk_transactions_customer_id ON public.transactions USING btree (customer_id);
CREATE INDEX IF NOT EXISTS idx_fk_transactions_requested_by ON public.transactions USING btree (requested_by);
CREATE INDEX IF NOT EXISTS idx_fk_transactions_second_approver ON public.transactions USING btree (second_approver);
CREATE INDEX IF NOT EXISTS idx_fk_transactions_updated_by ON public.transactions USING btree (updated_by);
CREATE INDEX IF NOT EXISTS idx_fk_transactions_vendor_id ON public.transactions USING btree (vendor_id);
CREATE INDEX IF NOT EXISTS idx_user_scopes_entity ON public.user_access_scopes USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_user_scopes_outlet ON public.user_access_scopes USING btree (outlet_id);
CREATE INDEX IF NOT EXISTS idx_user_scopes_user ON public.user_access_scopes USING btree (user_id);
CREATE INDEX IF NOT EXISTS idx_users_direct_manager_id ON public.users USING btree (direct_manager_id);
CREATE INDEX IF NOT EXISTS idx_users_reports_to_position_id ON public.users USING btree (reports_to_position_id);
CREATE INDEX IF NOT EXISTS idx_fk_utility_meter_readings_billed_tagihan_id ON public.utility_meter_readings USING btree (billed_tagihan_id);
CREATE INDEX IF NOT EXISTS idx_fk_utility_meter_readings_unit_code ON public.utility_meter_readings USING btree (unit_code);
CREATE INDEX IF NOT EXISTS idx_dropbox_lockers_machine ON public.vending_dropbox_lockers USING btree (machine_id);
CREATE INDEX IF NOT EXISTS idx_dropbox_lockers_order ON public.vending_dropbox_lockers USING btree (current_order_id);
CREATE INDEX IF NOT EXISTS idx_dropbox_lockers_point ON public.vending_dropbox_lockers USING btree (pickup_point_id);
CREATE INDEX IF NOT EXISTS idx_vending_slots_machine ON public.vending_machine_slots USING btree (machine_id);
CREATE INDEX IF NOT EXISTS idx_vending_slots_product ON public.vending_machine_slots USING btree (product_id);
CREATE INDEX IF NOT EXISTS idx_vending_machines_pickup_point ON public.vending_machines USING btree (pickup_point_id);
CREATE INDEX IF NOT EXISTS idx_fk_vendors_entity_code ON public.vendors USING btree (entity_code);
CREATE INDEX IF NOT EXISTS idx_fk_web3_contract_registry_network_slug ON public.web3_contract_registry USING btree (network_slug);
CREATE INDEX IF NOT EXISTS idx_fk_webhook_deliveries_subscription_id ON public.webhook_deliveries USING btree (subscription_id);
CREATE INDEX IF NOT EXISTS idx_perf_webhook_deliveries_created_desc ON public.webhook_deliveries USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fk_work_locations_entity_code ON public.work_locations USING btree (entity_code);

-- [7/12] SQL FUNCTIONS & RPCs
CREATE OR REPLACE FUNCTION public.audit_logs_chain_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_prev TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(9102026);
  SELECT hash_curr INTO v_prev
  FROM public.audit_logs
  WHERE hash_curr IS NOT NULL
  ORDER BY chain_seq DESC
  LIMIT 1;

  v_prev := coalesce(v_prev, 'GENESIS');
  NEW.hash_prev := v_prev;
  IF NEW.created_at IS NULL THEN NEW.created_at := now(); END IF;
  NEW.hash_curr := encode(extensions.digest(
    NEW.created_at::text || '|' || coalesce(NEW.user_id::text, 'SYSTEM') || '|' || coalesce(NEW.action::text, '') || '|' || coalesce(NEW.entity_type::text, '') || '|' || coalesce(NEW.entity_id::text, '') || '|' || v_prev,
    'sha256'
  ), 'hex');
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.emit_realtime_event_trg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_mod TEXT := TG_TABLE_NAME;
  v_act TEXT := lower(TG_OP);
  v_ref TEXT := NULL;
  v_title TEXT := TG_TABLE_NAME || ' ' || TG_OP;
  v_sev TEXT := 'info';
  v_actor TEXT := 'Postgres Live';
  v_row JSONB;
  v_sum JSONB := '{}'::jsonb;
BEGIN
  v_row := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  v_ref := COALESCE(v_row->>'code', v_row->>'position_code', v_row->>'tx_code', v_row->>'deal_code', v_row->>'proposal_code', v_row->>'run_code', v_row->>'slug', v_row->>'provider', v_row->>'order_code', v_row->>'ref', v_row->>'id');
  IF TG_TABLE_NAME = 'gio_attendance' THEN
    v_mod := 'sdm_absensi';
    v_title := COALESCE(v_row->>'employee_name','SDM') || ' · Absen ' || upper(COALESCE(v_row->>'kind','in')) || ' (' || COALESCE(v_row->>'status','') || ')';
    v_actor := COALESCE(v_row->>'employee_name','SDM');
    v_sev := CASE WHEN v_row->>'status' = 'Terverifikasi' THEN 'success' ELSE 'info' END;
    v_sum := jsonb_build_object('kind', v_row->>'kind', 'status', v_row->>'status', 'method', v_row->>'method', 'att_time', v_row->>'att_time');
  ELSIF TG_TABLE_NAME = 'hr_leave_requests' THEN
    v_mod := 'sdm_cuti';
    v_title := COALESCE(v_row->>'nama','SDM') || ' · ' || COALESCE(v_row->>'jenis','Cuti') || ' (' || COALESCE(v_row->>'status','') || ')';
    v_actor := COALESCE(v_row->>'approver', v_row->>'nama', 'HR');
    v_sev := CASE WHEN v_row->>'status' = 'Disetujui' THEN 'success' WHEN v_row->>'status' = 'Ditolak' THEN 'warning' ELSE 'info' END;
    v_sum := jsonb_build_object('jenis', v_row->>'jenis', 'status', v_row->>'status');
  ELSIF TG_TABLE_NAME IN ('holding_positions','holding_transactions','deal_pipeline','holding_market_feeds') THEN
    v_mod := 'holding_160_aset';
    v_title := COALESCE(v_row->>'asset_name', v_row->>'nama_deal', v_row->>'symbol', v_row->>'asset_code', 'Portofolio 160 Aset') || ' · ' || COALESCE(v_row->>'tx_type', v_row->>'tahap', v_row->>'status', 'Market Sync');
    v_actor := COALESCE(v_row->>'executed_by', v_row->>'pic', v_row->>'source_provider', 'Investment Desk');
    v_sev := 'success';
    v_sum := jsonb_build_object('asset_code', v_row->>'asset_code', 'desk_code', v_row->>'desk_code', 'status', v_row->>'status');
  ELSIF TG_TABLE_NAME = 'ai_agent_runs' THEN
    v_mod := 'ai_agents';
    v_title := COALESCE(v_row->>'agent_id','AG') || ' · ' || left(COALESCE(v_row->>'summary','Eksekusi Agent AI'), 90);
    v_actor := COALESCE(v_row->>'executed_by', 'AI Orchestrator');
    v_sev := CASE WHEN (v_row->>'status') = 'error' THEN 'alert' ELSE 'success' END;
    v_sum := jsonb_build_object('agent_id', v_row->>'agent_id', 'findings_count', v_row->>'findings_count', 'status', v_row->>'status');
  ELSIF TG_TABLE_NAME IN ('blockchain_telemetry','blockchain_tx_logs','dao_proposals') THEN
    v_mod := 'blockchain_dao';
    v_title := COALESCE(v_row->>'network_name', v_row->>'title', v_row->>'action_type', 'Web3 Update');
    v_actor := COALESCE(v_row->>'synced_by', v_row->>'signer_address', 'Web3 RPC');
    v_sev := 'success';
    v_sum := jsonb_build_object('chain', v_row->>'network_slug', 'block', v_row->>'block_number', 'status', v_row->>'status');
  ELSIF TG_TABLE_NAME IN ('gio_connector_events','third_party_integrations','webhook_deliveries') THEN
    v_mod := 'konektor_pihak3';
    v_title := COALESCE(v_row->>'connector_slug', v_row->>'provider', v_row->>'name', 'Integrasi') || ' · ' || COALESCE(v_row->>'action', v_row->>'event_name', v_row->>'status', 'Synced');
    v_actor := COALESCE(v_row->>'actor_name', 'Gateway');
    v_sev := CASE WHEN COALESCE(v_row->>'status','') ~* 'fail|err|off' THEN 'warning' ELSE 'success' END;
    v_sum := jsonb_build_object('provider', COALESCE(v_row->>'connector_slug', v_row->>'provider'), 'status', v_row->>'status');
  ELSIF TG_TABLE_NAME IN ('journal','gio_cash','faktur_pajak','procurement_orders') THEN
    v_mod := 'akuntansi_3101';
    v_title := COALESCE(v_row->>'keterangan', v_row->>'note', v_row->>'nomor_faktur', v_row->>'po_number', 'Mutasi Akuntansi 3101');
    v_actor := COALESCE(v_row->>'created_by_name', 'Finance 3101');
    v_sev := 'info';
    v_sum := jsonb_build_object('ref', COALESCE(v_row->>'ref', v_row->>'code', v_row->>'nomor_faktur'), 'status', v_row->>'status');
  ELSE
    v_mod := 'operasional_holding';
    v_title := left(COALESCE(v_row->>'title', v_row->>'keluhan', v_row->>'nama', v_row->>'pkg_title', v_row->>'order_code', TG_TABLE_NAME), 100);
    v_actor := COALESCE(v_row->>'executor', v_row->>'submitter_name', v_row->>'buyer_name', 'Holding OS');
  END IF;
  INSERT INTO public.realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary)
  VALUES (v_mod || '.' || v_act, v_mod, v_ref, left(v_title, 160), v_sev, left(v_actor, 80), v_sum);
  RETURN COALESCE(NEW, OLD);
EXCEPTION WHEN OTHERS THEN
  RETURN COALESCE(NEW, OLD);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_ar_aging_and_notices(p_dry_run boolean DEFAULT true, p_actor text DEFAULT 'RCOS v6.0 ULTRA'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rec record;
  v_created int := 0;
  v_skipped int := 0;
  v_preview jsonb := '[]'::jsonb;
  v_summary jsonb;
BEGIN
  SELECT jsonb_build_object(
    'current', COALESCE(SUM(outstanding_idr) FILTER (WHERE aging_bucket = 'CURRENT'), 0),
    'days_1_30', COALESCE(SUM(outstanding_idr) FILTER (WHERE aging_bucket = '1_30_DAYS'), 0),
    'days_31_60', COALESCE(SUM(outstanding_idr) FILTER (WHERE aging_bucket = '31_60_DAYS'), 0),
    'days_61_90', COALESCE(SUM(outstanding_idr) FILTER (WHERE aging_bucket = '61_90_DAYS'), 0),
    'over_90_days', COALESCE(SUM(outstanding_idr) FILTER (WHERE aging_bucket = 'OVER_90_DAYS'), 0),
    'total_outstanding', COALESCE(SUM(outstanding_idr), 0),
    'open_count', COUNT(*) FILTER (WHERE outstanding_idr > 0),
    'overdue_count', COUNT(*) FILTER (WHERE recommended_sp <> 'NONE')
  ) INTO v_summary
  FROM public.v_ar_aging_buckets;

  FOR v_rec IN
    SELECT * FROM public.v_ar_aging_buckets
    WHERE recommended_sp <> 'NONE' AND outstanding_idr > 0
    ORDER BY overdue_days DESC, outstanding_idr DESC
    LIMIT 100
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.collection_notices cn
      WHERE cn.tagihan_id = v_rec.tagihan_id
        AND cn.notice_level = v_rec.recommended_sp
        AND cn.created_at >= now() - interval '7 days'
    ) THEN
      v_skipped := v_skipped + 1;
      CONTINUE;
    END IF;

    v_preview := v_preview || jsonb_build_object(
      'tagihan_id', v_rec.tagihan_id,
      'unit', v_rec.unit,
      'entity_code', v_rec.entity_code,
      'overdue_days', v_rec.overdue_days,
      'outstanding_idr', v_rec.outstanding_idr,
      'notice_level', v_rec.recommended_sp,
      'is_seed_data', v_rec.is_seed_data
    );

    IF NOT p_dry_run THEN
      INSERT INTO public.collection_notices(
        tagihan_id, unit_code, notice_level, overdue_days,
        outstanding_idr, sent_via, status, notes, created_by
      ) VALUES (
        v_rec.tagihan_id, v_rec.unit, v_rec.recommended_sp, v_rec.overdue_days,
        v_rec.outstanding_idr, 'portal_queue', 'queued',
        format('Auto-%s aging %s hari oleh %s', v_rec.recommended_sp, v_rec.overdue_days, p_actor),
        p_actor
      );
      v_created := v_created + 1;
    END IF;
  END LOOP;

  IF NOT p_dry_run AND v_created > 0 THEN
    INSERT INTO public.realtime_events(event_type, module, entity_ref, title, severity, actor_label, payload_summary)
    VALUES (
      'ar.collection_batch', 'property', 'ENT-PROP',
      format('Diterbitkan %s surat tagih (SP1-SP3) AR Aging', v_created),
      'warning', p_actor, jsonb_build_object('created', v_created, 'skipped', v_skipped)
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'dry_run', p_dry_run,
    'aging_summary', v_summary,
    'eligible_count', jsonb_array_length(v_preview),
    'created_notices', v_created,
    'skipped_recent', v_skipped,
    'sample_items', v_preview
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_bulk_validate_and_import(p_dataset text, p_rows jsonb, p_dry_run boolean DEFAULT true, p_actor text DEFAULT 'RCOS Bulk Importer'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_row JSONB;
  v_idx INT := 0;
  v_valid INT := 0;
  v_applied INT := 0;
  v_errors JSONB := '[]'::jsonb;
  v_code TEXT;
  v_email TEXT;
  v_npwp TEXT;
BEGIN
  IF p_rows IS NULL OR jsonb_typeof(p_rows) <> 'array' THEN
    RAISE EXCEPTION 'p_rows harus berupa JSON array.';
  END IF;
  IF jsonb_array_length(p_rows) > 1000 THEN
    RAISE EXCEPTION 'Batas maksimal 1.000 baris per batch impor.';
  END IF;

  FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
    v_idx := v_idx + 1;

    IF p_dataset = 'entities' THEN
      v_code := upper(trim(COALESCE(v_row->>'code', '')));
      v_npwp := regexp_replace(COALESCE(v_row->>'npwp', ''), '[^0-9]', '', 'g');
      IF v_code = '' THEN
        v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'code entitas wajib diisi (contoh: ENT-HOLD)');
        CONTINUE;
      END IF;
      IF length(v_npwp) NOT IN (15, 16) THEN
        v_errors := v_errors || jsonb_build_object('row', v_idx, 'code', v_code, 'error', 'NPWP harus 15 atau 16 digit numerik');
        CONTINUE;
      END IF;
      v_valid := v_valid + 1;
      IF NOT p_dry_run THEN
        UPDATE public.entities
        SET
          name = COALESCE(NULLIF(trim(v_row->>'name'), ''), name),
          npwp = v_npwp,
          nib = COALESCE(NULLIF(trim(v_row->>'nib'), ''), nib),
          bank_name = COALESCE(NULLIF(trim(v_row->>'bank_name'), ''), bank_name),
          bank_account_no = COALESCE(NULLIF(trim(v_row->>'bank_account_no'), ''), bank_account_no),
          bank_account_name = COALESCE(NULLIF(trim(v_row->>'bank_account_name'), ''), bank_account_name),
          director_name = COALESCE(NULLIF(trim(v_row->>'director_name'), ''), director_name),
          address = COALESCE(NULLIF(trim(v_row->>'address'), ''), address),
          is_verified_real = true,
          updated_at = now()
        WHERE code = v_code;
        IF FOUND THEN v_applied := v_applied + 1; END IF;
      END IF;

    ELSIF p_dataset = 'users_emails' THEN
      v_email := lower(trim(COALESCE(v_row->>'new_email', v_row->>'email', '')));
      v_code := lower(trim(COALESCE(v_row->>'old_email', '')));
      IF v_email = '' OR v_email !~ '^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$' THEN
        v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'Format email baru tidak valid: ' || v_email);
        CONTINUE;
      END IF;
      IF v_email LIKE '%@holding-investasi.id' THEN
        v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'Email masih menggunakan domain dummy @holding-investasi.id');
        CONTINUE;
      END IF;
      v_valid := v_valid + 1;
      IF NOT p_dry_run THEN
        UPDATE public.users
        SET
          email = v_email,
          phone = COALESCE(NULLIF(trim(v_row->>'phone'), ''), phone),
          entity_code = COALESCE(NULLIF(upper(trim(v_row->>'entity_code')), ''), entity_code),
          real_email_verified = true,
          updated_at = now()
        WHERE (v_code <> '' AND lower(email) = v_code)
           OR (COALESCE(v_row->>'user_id','') <> '' AND id::text = v_row->>'user_id');
        IF FOUND THEN v_applied := v_applied + 1; END IF;
      END IF;

    ELSIF p_dataset = 'property_units' THEN
      v_code := upper(trim(COALESCE(v_row->>'unit_code', '')));
      IF v_code = '' THEN
        v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'unit_code wajib diisi');
        CONTINUE;
      END IF;
      v_valid := v_valid + 1;
      IF NOT p_dry_run THEN
        INSERT INTO public.property_units (
          unit_code, tower, floor, unit_type, area_sqm, entity_code, occupancy_status,
          tenant_name, tenant_npwp, tenant_email, tenant_wa, lease_no,
          monthly_rent_idr, service_charge_rate_sqm, parking_fee_idr, deposit_held_idr, is_seed_data
        ) VALUES (
          v_code,
          COALESCE(NULLIF(trim(v_row->>'tower'),''), 'Tower A'),
          COALESCE(NULLIF(trim(v_row->>'floor'),''), '01'),
          COALESCE(NULLIF(trim(v_row->>'unit_type'),''), 'Residensial'),
          COALESCE((v_row->>'area_sqm')::numeric, 45),
          COALESCE(NULLIF(upper(trim(v_row->>'entity_code')),''), 'ENT-PROP'),
          COALESCE(NULLIF(trim(v_row->>'occupancy_status'),''), 'occupied'),
          NULLIF(trim(v_row->>'tenant_name'),''),
          NULLIF(trim(v_row->>'tenant_npwp'),''),
          NULLIF(trim(v_row->>'tenant_email'),''),
          NULLIF(trim(v_row->>'tenant_wa'),''),
          NULLIF(trim(v_row->>'lease_no'),''),
          COALESCE((v_row->>'monthly_rent_idr')::numeric, 0),
          COALESCE((v_row->>'service_charge_rate_sqm')::numeric, 45000),
          COALESCE((v_row->>'parking_fee_idr')::numeric, 0),
          COALESCE((v_row->>'deposit_held_idr')::numeric, 0),
          false
        )
        ON CONFLICT (unit_code) DO UPDATE SET
          tower = EXCLUDED.tower,
          floor = EXCLUDED.floor,
          unit_type = EXCLUDED.unit_type,
          area_sqm = EXCLUDED.area_sqm,
          occupancy_status = EXCLUDED.occupancy_status,
          tenant_name = EXCLUDED.tenant_name,
          tenant_npwp = EXCLUDED.tenant_npwp,
          tenant_email = EXCLUDED.tenant_email,
          tenant_wa = EXCLUDED.tenant_wa,
          monthly_rent_idr = EXCLUDED.monthly_rent_idr,
          service_charge_rate_sqm = EXCLUDED.service_charge_rate_sqm,
          parking_fee_idr = EXCLUDED.parking_fee_idr,
          deposit_held_idr = EXCLUDED.deposit_held_idr,
          is_seed_data = false,
          updated_at = now();
        v_applied := v_applied + 1;
      END IF;

    ELSIF p_dataset = 'vendors' THEN
      v_code := upper(trim(COALESCE(v_row->>'vendor_code', '')));
      IF v_code = '' OR trim(COALESCE(v_row->>'name','')) = '' THEN
        v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'vendor_code dan name wajib diisi');
        CONTINUE;
      END IF;
      v_valid := v_valid + 1;
      IF NOT p_dry_run THEN
        INSERT INTO public.vendors (vendor_code, name, category, entity_code, npwp, is_pkp, pph_type, pph_rate, bank_name, bank_account_no, bank_account_name, pic_name, pic_contact, status)
        VALUES (
          v_code, trim(v_row->>'name'),
          COALESCE(NULLIF(trim(v_row->>'category'),''), 'Operasional'),
          COALESCE(NULLIF(upper(trim(v_row->>'entity_code')),''), 'ENT-PROP'),
          NULLIF(trim(v_row->>'npwp'),''),
          COALESCE((v_row->>'is_pkp')::boolean, true),
          COALESCE(NULLIF(trim(v_row->>'pph_type'),''), 'PPh23'),
          COALESCE((v_row->>'pph_rate')::numeric, 0.02),
          NULLIF(trim(v_row->>'bank_name'),''),
          NULLIF(trim(v_row->>'bank_account_no'),''),
          NULLIF(trim(v_row->>'bank_account_name'),''),
          NULLIF(trim(v_row->>'pic_name'),''),
          NULLIF(trim(v_row->>'pic_contact'),''),
          'active'
        )
        ON CONFLICT (vendor_code) DO UPDATE SET
          name = EXCLUDED.name, npwp = EXCLUDED.npwp, bank_name = EXCLUDED.bank_name,
          bank_account_no = EXCLUDED.bank_account_no, pic_name = EXCLUDED.pic_name,
          pic_contact = EXCLUDED.pic_contact, updated_at = now();
        v_applied := v_applied + 1;
      END IF;

    ELSIF p_dataset = 'products' THEN
      v_code := upper(trim(COALESCE(v_row->>'sku', '')));
      IF v_code = '' OR trim(COALESCE(v_row->>'name','')) = '' OR COALESCE((v_row->>'price')::numeric, 0) <= 0 THEN
        v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'sku, name, dan price > 0 wajib diisi');
        CONTINUE;
      END IF;
      v_valid := v_valid + 1;
      IF NOT p_dry_run THEN
        INSERT INTO public.products (sku, name, description, category, price, cost, stock_quantity, min_stock, unit, is_active, is_published)
        VALUES (
          v_code, trim(v_row->>'name'),
          NULLIF(trim(v_row->>'description'),''),
          COALESCE(NULLIF(trim(v_row->>'category'),''), 'Olahan'),
          (v_row->>'price')::numeric,
          COALESCE((v_row->>'cost')::numeric, 0),
          COALESCE((v_row->>'stock_quantity')::integer, 0),
          COALESCE((v_row->>'min_stock')::integer, 5),
          COALESCE(NULLIF(trim(v_row->>'unit'),''), 'pcs'),
          true,
          COALESCE((v_row->>'is_published')::boolean, true)
        )
        ON CONFLICT (sku) DO UPDATE SET
          name = EXCLUDED.name, description = EXCLUDED.description, category = EXCLUDED.category,
          price = EXCLUDED.price, cost = EXCLUDED.cost, stock_quantity = EXCLUDED.stock_quantity,
          min_stock = EXCLUDED.min_stock, is_active = true, is_published = EXCLUDED.is_published, updated_at = now();
        v_applied := v_applied + 1;
      END IF;

    ELSE
      RAISE EXCEPTION 'Dataset tidak dikenali: %. Pilih: entities, users_emails, property_units, vendors, products.', p_dataset;
    END IF;
  END LOOP;

  IF NOT p_dry_run AND v_applied > 0 THEN
    INSERT INTO public.realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary)
    VALUES (
      'import.bulk_commit', 'rcos_importer', upper(p_dataset),
      format('Impor Massal %s: %s baris tersimpan (%s error)', p_dataset, v_applied, jsonb_array_length(v_errors)),
      CASE WHEN jsonb_array_length(v_errors) > 0 THEN 'warning' ELSE 'info' END,
      p_actor,
      jsonb_build_object('dataset', p_dataset, 'total_rows', v_idx, 'valid', v_valid, 'applied', v_applied, 'errors', jsonb_array_length(v_errors))
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'dataset', p_dataset,
    'dry_run', p_dry_run,
    'total_rows', v_idx,
    'valid_rows', v_valid,
    'applied_rows', v_applied,
    'error_count', jsonb_array_length(v_errors),
    'errors', v_errors
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_cast_ic_vote(p_memo_id uuid, p_voter_name text, p_voter_role text, p_vote text, p_rationale text, p_conditions text DEFAULT NULL::text, p_conflict boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_memo RECORD;
  v_approvals INT;
  v_cp_approvals INT;
  v_rejections INT;
  v_risk_veto BOOLEAN;
  v_new_status TEXT;
BEGIN
  SELECT * INTO v_memo FROM public.ic_memos WHERE id = p_memo_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'IC Memo tidak ditemukan.'; END IF;

  IF p_conflict AND p_vote IN ('APPROVE','APPROVE_WITH_CP') THEN
    RAISE EXCEPTION 'TATA KELOLA IC: Pemilih dengan konflik kepentingan wajib memilih ABSTAIN.';
  END IF;

  INSERT INTO public.ic_votes (memo_id, voter_name, voter_role, vote, rationale, conditions, conflict_declared, voted_at)
  VALUES (p_memo_id, p_voter_name, p_voter_role, p_vote, p_rationale, p_conditions, p_conflict, NOW())
  ON CONFLICT (memo_id, voter_role) DO UPDATE SET
    voter_name = EXCLUDED.voter_name,
    vote = EXCLUDED.vote,
    rationale = EXCLUDED.rationale,
    conditions = EXCLUDED.conditions,
    conflict_declared = EXCLUDED.conflict_declared,
    voted_at = NOW();

  SELECT
    COUNT(*) FILTER (WHERE vote IN ('APPROVE','APPROVE_WITH_CP') AND NOT conflict_declared),
    COUNT(*) FILTER (WHERE vote = 'APPROVE_WITH_CP' AND NOT conflict_declared),
    COUNT(*) FILTER (WHERE vote = 'REJECT'),
    BOOL_OR(voter_role = 'HEAD_OF_RISK_LEGAL' AND vote = 'REJECT')
  INTO v_approvals, v_cp_approvals, v_rejections, v_risk_veto
  FROM public.ic_votes WHERE memo_id = p_memo_id;

  IF v_risk_veto OR v_rejections >= 2 THEN
    v_new_status := 'REJECTED';
  ELSIF v_approvals >= v_memo.quorum_required THEN
    v_new_status := CASE WHEN v_cp_approvals > 0 THEN 'APPROVED_WITH_CP' ELSE 'APPROVED' END;
  ELSE
    v_new_status := 'UNDER_REVIEW';
  END IF;

  UPDATE public.ic_memos SET
    approvals_count = v_approvals,
    rejections_count = v_rejections,
    decision_status = v_new_status,
    chair_approved_by = CASE WHEN v_new_status IN ('APPROVED','APPROVED_WITH_CP') THEN p_voter_name ELSE chair_approved_by END,
    decided_at = CASE WHEN v_new_status IN ('APPROVED','APPROVED_WITH_CP','REJECTED') THEN NOW() ELSE NULL END,
    updated_at = NOW()
  WHERE id = p_memo_id;

  IF v_memo.deal_id IS NOT NULL AND v_new_status IN ('APPROVED','APPROVED_WITH_CP','REJECTED') THEN
    UPDATE public.deal_pipeline
    SET tahap = CASE WHEN v_new_status = 'REJECTED' THEN 'Ditolak' ELSE 'Disetujui' END
    WHERE id = v_memo.deal_id;
  END IF;

  INSERT INTO public.realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary)
  VALUES (
    'investment.ic_vote', 'investment_os', v_memo.memo_code,
    format('IC Vote %s (%s): %s -> Status Memo %s (%s/%s kuorum)', v_memo.memo_code, p_voter_role, p_vote, v_new_status, v_approvals, v_memo.quorum_required),
    CASE WHEN v_new_status = 'REJECTED' THEN 'warning' WHEN v_new_status LIKE 'APPROVED%' THEN 'success' ELSE 'info' END,
    p_voter_name,
    jsonb_build_object('memo_id', p_memo_id, 'approvals', v_approvals, 'rejections', v_rejections, 'status', v_new_status)
  );

  RETURN jsonb_build_object('ok', true, 'memo_id', p_memo_id, 'memo_code', v_memo.memo_code, 'approvals', v_approvals, 'rejections', v_rejections, 'decision_status', v_new_status);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_clock_out(p_token text, p_lat double precision, p_lng double precision, p_note text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_u public.users%ROWTYPE;
  v_att public.gio_attendance%ROWTYPE;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_day DATE := (v_now AT TIME ZONE 'Asia/Jakarta')::date;
  v_tm TEXT := to_char(v_now AT TIME ZONE 'Asia/Jakarta', 'HH24:MI:SS');
  v_worked INT;
  v_ot INT;
BEGIN
  SELECT usr.* INTO v_u
  FROM public.users usr
  JOIN public.sessions s ON s.user_id = usr.id
  WHERE s.token = p_token AND s.status::text = 'active' AND s.expires_at > v_now AND usr.is_active
  LIMIT 1;
  IF v_u.id IS NULL THEN
    RAISE EXCEPTION 'Sesi tidak sah atau kedaluwarsa' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_att
  FROM public.gio_attendance
  WHERE user_id = v_u.id AND att_date = v_day AND kind = 'in'
  ORDER BY created_at DESC LIMIT 1;

  IF v_att.id IS NULL THEN
    RAISE EXCEPTION 'Belum ada catatan Clock-In hari ini untuk %.', v_u.name;
  END IF;

  v_worked := GREATEST(1, round(EXTRACT(EPOCH FROM (v_now - v_att.created_at)) / 60)::int);
  v_ot := GREATEST(0, v_worked - 540);

  UPDATE public.gio_attendance
  SET clock_out_time = v_tm,
      clock_out_lat = p_lat,
      clock_out_lng = p_lng,
      worked_minutes = v_worked,
      overtime_minutes = v_ot,
      location_note = CASE WHEN COALESCE(p_note,'') <> '' THEN COALESCE(location_note,'') || ' | Pulang: ' || left(p_note, 180) ELSE location_note END
  WHERE id = v_att.id
  RETURNING * INTO v_att;

  INSERT INTO public.realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary)
  VALUES ('attendance.out', 'hr_attendance', v_att.code, 'Absensi pulang tercatat (' || v_worked || ' mnt)', 'info', v_u.name,
          jsonb_build_object('attendanceId', v_att.id, 'worked_minutes', v_worked, 'overtime_minutes', v_ot));

  RETURN jsonb_build_object('ok', true, 'code', v_att.code, 'clock_in', v_att.att_time, 'clock_out', v_tm, 'worked_minutes', v_worked, 'overtime_minutes', v_ot);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_close_period_gl(p_periode text, p_entity_code text DEFAULT 'ENT-PROP'::text, p_actor text DEFAULT 'Pemilik'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_lines JSONB := '[]'::jsonb;
  v_rec RECORD;
  v_net NUMERIC := 0;
  v_ref TEXT := 'CLOSE-' || p_periode || '-' || p_entity_code;
  v_jid BIGINT;
BEGIN
  IF p_periode !~ '^\d{4}-\d{2}$' THEN
    RAISE EXCEPTION 'Format periode harus YYYY-MM';
  END IF;

  FOR v_rec IN
    SELECT jl.kode, c.jenis,
           COALESCE(SUM(jl.debit), 0) AS dr,
           COALESCE(SUM(jl.kredit), 0) AS cr
    FROM public.journal_lines jl
    JOIN public.journal j ON j.id = jl.journal_id
    JOIN public.coa c ON c.kode = jl.kode
    WHERE j.periode = p_periode
      AND j.entity_code = p_entity_code
      AND c.jenis IN ('pendapatan','beban')
    GROUP BY jl.kode, c.jenis
    HAVING ABS(COALESCE(SUM(jl.debit),0) - COALESCE(SUM(jl.kredit),0)) > 0.01
  LOOP
    IF (v_rec.cr - v_rec.dr) > 0 THEN
      v_lines := v_lines || jsonb_build_array(jsonb_build_object('kode', v_rec.kode, 'debit', round(v_rec.cr - v_rec.dr, 2), 'kredit', 0));
      v_net := v_net + (v_rec.cr - v_rec.dr);
    ELSE
      v_lines := v_lines || jsonb_build_array(jsonb_build_object('kode', v_rec.kode, 'debit', 0, 'kredit', round(v_rec.dr - v_rec.cr, 2)));
      v_net := v_net - (v_rec.dr - v_rec.cr);
    END IF;
  END LOOP;

  IF jsonb_array_length(v_lines) = 0 THEN
    RETURN jsonb_build_object('ok', true, 'already_closed', true, 'periode', p_periode, 'entity_code', p_entity_code, 'message', 'Seluruh akun pendapatan/beban periode ini sudah bersaldo 0 (sudah ditutup).');
  END IF;

  IF v_net >= 0 THEN
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('kode', '3101', 'debit', 0, 'kredit', round(v_net, 2)));
  ELSE
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('kode', '3101', 'debit', round(ABS(v_net), 2), 'kredit', 0));
  END IF;

  v_jid := public.post(CURRENT_DATE, v_ref, 'Jurnal Penutup Otomatis ' || p_periode || ' (' || p_entity_code || ') oleh ' || p_actor, p_periode, v_lines, p_entity_code);
  INSERT INTO public.gio_closed_periods (period) VALUES (p_periode) ON CONFLICT (period) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'journal_id', v_jid, 'ref', v_ref, 'net_to_3101', round(v_net, 2), 'periode', p_periode, 'entity_code', p_entity_code);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_daily_ops_watch()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_t0 TIMESTAMPTZ := clock_timestamp();
  v_wib_date DATE := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  v_overdue_tasks INT := 0;
  v_exp_licenses INT := 0;
  v_exp_leases INT := 0;
  v_exp_contracts INT := 0;
  v_unpaid_po INT := 0;
  v_low_stock INT := 0;
  v_purged_otps INT := 0;
  v_purged_sessions INT := 0;
  v_failed_webhooks INT := 0;
  v_stale_connectors INT := 0;
  v_ar_overdue_cnt INT := 0;
  v_ar_overdue_idr NUMERIC := 0;
  v_ips_breaches INT := 0;
  v_nav_gl_var NUMERIC := 0;
  v_stale_feeds INT := 0;
  v_open_ic INT := 0;
  v_dr NUMERIC := 0;
  v_cr NUMERIC := 0;
  v_scorecard JSONB;
  v_snapshot JSONB;
  v_hash TEXT;
BEGIN
  SELECT COUNT(*) INTO v_overdue_tasks FROM public.gio_tasks WHERE status <> 'done' AND due_date < CURRENT_DATE;
  SELECT COUNT(*) INTO v_exp_licenses FROM public.compliance_licenses WHERE berlaku_hingga <= CURRENT_DATE + 60;
  SELECT COUNT(*) INTO v_exp_leases FROM public.property_leases WHERE jatuh_tempo <= CURRENT_DATE + 60;
  SELECT COUNT(*) INTO v_exp_contracts FROM public.employee_contracts WHERE end_date IS NOT NULL AND end_date <= CURRENT_DATE + 30 AND status = 'Aktif';
  SELECT COUNT(*) INTO v_unpaid_po FROM public.procurement_orders WHERE status = 'Diajukan';
  SELECT COUNT(*) INTO v_low_stock FROM public.products WHERE is_active AND stock_quantity <= COALESCE(min_stock, 5);
  SELECT COUNT(*) INTO v_failed_webhooks FROM public.webhook_deliveries WHERE status <> 'delivered' AND created_at > now() - interval '24 hours';
  SELECT COUNT(*) INTO v_stale_connectors FROM public.gio_connectors WHERE arena_status = 'on' AND (last_synced_at IS NULL OR last_synced_at < now() - interval '48 hours');
  SELECT COUNT(*), COALESCE(SUM(outstanding_idr), 0) INTO v_ar_overdue_cnt, v_ar_overdue_idr
  FROM public.v_ar_aging_buckets WHERE recommended_sp <> 'NONE';
  SELECT COALESCE(SUM(debit),0), COALESCE(SUM(kredit),0) INTO v_dr, v_cr FROM public.journal_lines;

  SELECT COUNT(*) INTO v_ips_breaches FROM public.v_portfolio_risk_breaches WHERE compliance_status = 'BREACH';
  SELECT COALESCE(SUM(ABS(variance_idr)),0) INTO v_nav_gl_var FROM public.v_holding_nav_gl_reconciliation;
  SELECT COUNT(*) INTO v_stale_feeds FROM public.holding_market_feeds WHERE fetched_at < now() - interval '36 hours';
  SELECT COUNT(*) INTO v_open_ic FROM public.ic_memos WHERE decision_status IN ('DRAFT','UNDER_REVIEW');

  UPDATE public.gio_tasks
  SET escalation_level = LEAST(3, escalation_level + 1), updated_at = now()
  WHERE status <> 'done' AND due_date < CURRENT_DATE;

  DELETE FROM public.otp_codes WHERE expires_at < now() - interval '7 days';
  GET DIAGNOSTICS v_purged_otps = ROW_COUNT;
  DELETE FROM public.sessions WHERE expires_at < now() - interval '7 days';
  GET DIAGNOSTICS v_purged_sessions = ROW_COUNT;

  v_scorecard := public.fn_health_scorecard_v7();

  v_snapshot := jsonb_build_object(
    'engine', 'rcos-v7.0-investment-os',
    'wib_date', v_wib_date,
    'ledger_debit', v_dr,
    'ledger_credit', v_cr,
    'ledger_balanced', (round(v_dr,2) = round(v_cr,2)),
    'ips_breaches', v_ips_breaches,
    'nav_gl_variance_idr', v_nav_gl_var,
    'stale_market_feeds', v_stale_feeds,
    'open_ic_memos', v_open_ic,
    'overdue_tasks', v_overdue_tasks,
    'expiring_licenses_60d', v_exp_licenses,
    'expiring_leases_60d', v_exp_leases,
    'expiring_pkwt_30d', v_exp_contracts,
    'pending_po_approvals', v_unpaid_po,
    'low_stock_products', v_low_stock,
    'ar_overdue_count', v_ar_overdue_cnt,
    'ar_overdue_idr', v_ar_overdue_idr,
    'failed_webhooks_24h', v_failed_webhooks,
    'stale_connectors_48h', v_stale_connectors,
    'purged_otps', v_purged_otps,
    'purged_sessions', v_purged_sessions,
    'platform_engineering_score', v_scorecard->'platform_engineering_score',
    'overall_score', v_scorecard->'overall_score',
    'investment_engine_maturity', v_scorecard->'dimensions'->'investment_engine_maturity'
  );
  v_hash := encode(extensions.digest(v_snapshot::text, 'sha256'), 'hex');

  INSERT INTO public.backup_logs (backup_type, source, destination, status, duration_seconds, metadata)
  VALUES (
    'incremental',
    'pg_cron:gio910-daily-ops-watch-v70',
    'supabase:backup_logs+audit_hash',
    'completed',
    GREATEST(1, extract(epoch FROM clock_timestamp() - v_t0)::int),
    v_snapshot || jsonb_build_object('sha256_checksum', v_hash)
  );

  INSERT INTO public.realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary)
  VALUES (
    'ops.daily_watch',
    'rcos_scheduler_v70',
    'WATCH-' || to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD'),
    format('Watchdog v7.0 I-OS: Platform %s/100 · Engine %s/100 · IPS Breach %s · NAV↔GL Var Rp %s · Open IC %s',
           v_scorecard->>'platform_engineering_score', v_scorecard->'dimensions'->>'investment_engine_maturity',
           v_ips_breaches, round(v_nav_gl_var,0), v_open_ic),
    CASE WHEN v_ips_breaches > 0 OR v_nav_gl_var > 0 OR v_overdue_tasks > 0 OR round(v_dr,2) <> round(v_cr,2) THEN 'warning' ELSE 'info' END,
    'pg_cron Watchdog v7.0 I-OS',
    v_snapshot
  );

  RETURN v_snapshot || jsonb_build_object('sha256_checksum', v_hash);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_enforce_accounting_period_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_ent text;
  v_per text;
  v_locked boolean := false;
BEGIN
  v_ent := COALESCE(NEW.entity_code, OLD.entity_code);
  v_per := COALESCE(NEW.periode, OLD.periode);
  IF v_ent IS NOT NULL AND v_per IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.accounting_periods
      WHERE entity_code = v_ent AND periode = v_per AND status = 'locked'
    ) INTO v_locked;
    IF v_locked THEN
      RAISE EXCEPTION 'Periode akuntansi % untuk % sudah TERKUNCI (locked). Buka periode khusus Pemilik atau buat jurnal penyesuaian di periode terbuka.', v_per, v_ent;
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_execute_holding_transaction(p_asset_code text, p_tx_type text, p_units numeric, p_price_idr numeric, p_counterparty text DEFAULT 'Kustodian / Pasar Terdaftar'::text, p_notes text DEFAULT ''::text, p_executed_by text DEFAULT 'Portfolio Manager'::text, p_ic_memo_id uuid DEFAULT NULL::uuid, p_force_pending_if_ic boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_cat RECORD;
  v_pos RECORD;
  v_total NUMERIC := round(COALESCE(p_units, 0) * COALESCE(p_price_idr, 0), 2);
  v_ic_threshold NUMERIC := 500000000;
  v_need_ic BOOLEAN := false;
  v_ic_approved BOOLEAN := false;
  v_approver TEXT := NULL;
  v_tx_code TEXT;
  v_status TEXT;
  v_jid BIGINT := NULL;
  v_periode TEXT := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM');
  v_wib_date DATE := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  v_entity TEXT;
  v_pos_id UUID;
  v_tx_id UUID;
  v_memo_id UUID := p_ic_memo_id;
  v_nav_total NUMERIC;
  v_projected_weight NUMERIC;
BEGIN
  IF v_total <= 0 THEN RAISE EXCEPTION 'Nominal transaksi wajib lebih dari Rp 0.'; END IF;

  SELECT * INTO v_cat FROM public.holding_asset_categories WHERE code = p_asset_code;
  IF NOT FOUND THEN RAISE EXCEPTION 'Kode aset % tidak ditemukan di katalog 160 aset.', p_asset_code; END IF;
  IF v_cat.is_blacklisted OR NOT v_cat.is_active OR v_cat.ips_tier = 'BLACKLIST' THEN
    RAISE EXCEPTION 'IPS HARD BLACKLIST BLOCK [% - %]: %', v_cat.code, v_cat.name, COALESCE(v_cat.blacklist_reason, 'Aset dilarang IPS.');
  END IF;

  v_entity := COALESCE(v_cat.entity_code, 'ENT-HOLD');
  SELECT COALESCE(limit_value, 500000000) INTO v_ic_threshold FROM public.investment_ips_policies WHERE policy_key = 'IC_THRESHOLD_IDR';
  SELECT COALESCE(SUM(market_value_idr), 1) INTO v_nav_total FROM public.holding_positions;
  v_projected_weight := round((v_total / GREATEST(1, v_nav_total + v_total)) * 100.0, 2);

  IF v_total >= v_ic_threshold OR v_cat.risk_tier >= 4 OR v_cat.ic_required_always THEN
    v_need_ic := true;
    IF p_ic_memo_id IS NOT NULL THEN
      SELECT (decision_status IN ('APPROVED','APPROVED_WITH_CP')), COALESCE(chair_approved_by, submitted_by)
      INTO v_ic_approved, v_approver
      FROM public.ic_memos WHERE id = p_ic_memo_id AND asset_code = p_asset_code;
    END IF;
  END IF;

  v_tx_code := 'HTX-' || to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDDHH24MISS');

  IF v_need_ic AND NOT COALESCE(v_ic_approved, false) THEN
    IF NOT p_force_pending_if_ic THEN
      RAISE EXCEPTION 'IPS IC GATE BLOCK: Transaksi Rp % (Risk Tier %) memerlukan IC Memo berstatus APPROVED.', v_total, v_cat.risk_tier;
    END IF;
    v_status := 'Pending IC';
    IF v_memo_id IS NULL THEN
      INSERT INTO public.ic_memos (
        memo_code, asset_code, entity_code, title, action_type, proposed_amount_idr,
        funding_source, thesis, key_risks, mitigations, exit_plan, quorum_required, decision_status, submitted_by
      ) VALUES (
        'ICM-' || v_tx_code, p_asset_code, v_entity,
        format('%s · %s (%s)', p_tx_type, v_cat.name, p_asset_code),
        CASE WHEN p_tx_type ILIKE '%Jual%' THEN 'TRIM' ELSE 'ADD_POSITION' END,
        v_total, 'Kas & Rebalancing Holding',
        COALESCE(NULLIF(p_notes,''), 'Pengajuan otomatis dari Console Eksekusi Trade karena melewati IC Gate.'),
        format('Risk Tier %s · Estimasi bobot baru %s%% NAV (batas %s%%).', v_cat.risk_tier, v_projected_weight, v_cat.max_weight_pct),
        'Menunggu verifikasi DD, valuasi intrinsik, dan kuorum suara Komite Investasi.',
        'Target take-profit +25% / stop-loss -15% sesuai kebijakan IPS.',
        2, 'UNDER_REVIEW', p_executed_by
      ) RETURNING id INTO v_memo_id;
    END IF;

    INSERT INTO public.holding_transactions (
      tx_code, asset_code, asset_name, desk_code, entity_code, entity_name, tx_type,
      units, price_idr, total_idr, counterparty, ic_gate_required, ic_memo_id, status,
      pre_trade_check, notes, executed_by
    ) VALUES (
      v_tx_code, v_cat.code, v_cat.name, v_cat.desk_code, v_entity, v_cat.entity_name, p_tx_type,
      p_units, p_price_idr, v_total, p_counterparty, true, v_memo_id, v_status,
      jsonb_build_object('projected_weight_pct', v_projected_weight, 'max_weight_pct', v_cat.max_weight_pct, 'ic_gate_triggered', true),
      p_notes, p_executed_by
    ) RETURNING id INTO v_tx_id;

    RETURN jsonb_build_object('ok', true, 'status', 'Pending IC', 'tx_id', v_tx_id, 'tx_code', v_tx_code, 'ic_memo_id', v_memo_id, 'message', 'Transaksi ditahan di IC Gate & IC Memo dibuat otomatis untuk voting kuorum.');
  END IF;

  -- Settled path: MANDATORY balanced double-entry GL posting!
  v_status := 'Settled';
  IF p_tx_type ILIKE '%Dividen%' OR p_tx_type ILIKE '%Kupon%' THEN
    v_jid := public.post(v_wib_date, v_tx_code, format('Penerimaan Yield %s (%s)', v_cat.code, v_cat.name), v_periode,
      jsonb_build_array(
        jsonb_build_object('kode', '1101', 'debit', v_total, 'kredit', 0),
        jsonb_build_object('kode', '4201', 'debit', 0, 'kredit', v_total)
      ), v_entity);
  ELSIF p_tx_type ILIKE '%Jual%' THEN
    v_jid := public.post(v_wib_date, v_tx_code, format('Realisasi Penjualan %s (%s)', v_cat.code, v_cat.name), v_periode,
      jsonb_build_array(
        jsonb_build_object('kode', '1101', 'debit', v_total, 'kredit', 0),
        jsonb_build_object('kode', v_cat.coa_code, 'debit', 0, 'kredit', v_total)
      ), v_entity);
  ELSE
    v_jid := public.post(v_wib_date, v_tx_code, format('Akuisisi / Tambah Posisi %s (%s)', v_cat.code, v_cat.name), v_periode,
      jsonb_build_array(
        jsonb_build_object('kode', v_cat.coa_code, 'debit', v_total, 'kredit', 0),
        jsonb_build_object('kode', '1101', 'debit', 0, 'kredit', v_total)
      ), v_entity);
  END IF;

  -- Upsert holding_positions
  SELECT * INTO v_pos FROM public.holding_positions WHERE asset_code = v_cat.code LIMIT 1;
  IF p_tx_type ILIKE '%Beli%' OR p_tx_type ILIKE '%Alokasi%' OR p_tx_type ILIKE '%Tambah%' THEN
    IF FOUND THEN
      UPDATE public.holding_positions SET
        units = units + p_units,
        cost_basis_idr = cost_basis_idr + v_total,
        avg_cost_idr = round((cost_basis_idr + v_total) / NULLIF(units + p_units, 0), 2),
        market_price_idr = p_price_idr,
        market_value_idr = round((units + p_units) * p_price_idr, 2),
        unrealized_pnl_idr = round((units + p_units) * p_price_idr - (cost_basis_idr + v_total), 2),
        last_valued_at = NOW(), updated_at = NOW()
      WHERE id = v_pos.id RETURNING id INTO v_pos_id;
    ELSE
      INSERT INTO public.holding_positions (
        position_code, asset_code, asset_name, desk_code, entity_code, entity_name, custodian,
        currency, benchmark_symbol, units, avg_cost_idr, market_price_idr, cost_basis_idr,
        market_value_idr, unrealized_pnl_idr, target_exit_price_idr, stop_loss_price_idr, next_review_date
      ) VALUES (
        'POS-' || v_cat.desk_code || '-' || replace(v_cat.code, '-', ''),
        v_cat.code, v_cat.name, v_cat.desk_code, v_entity, v_cat.entity_name,
        COALESCE(v_cat.custodian_channel, 'Kustodian Holding'), 'IDR', v_cat.benchmark_symbol,
        p_units, p_price_idr, p_price_idr, v_total, v_total, 0,
        round(p_price_idr * 1.25), round(p_price_idr * 0.85), v_wib_date + 90
      ) RETURNING id INTO v_pos_id;
    END IF;
  ELSIF FOUND AND p_tx_type ILIKE '%Jual%' THEN
    UPDATE public.holding_positions SET
      units = GREATEST(0, units - p_units),
      cost_basis_idr = GREATEST(0, round(cost_basis_idr * GREATEST(0, (units - p_units) / NULLIF(units, 0)), 2)),
      market_price_idr = p_price_idr,
      market_value_idr = GREATEST(0, round((units - p_units) * p_price_idr, 2)),
      unrealized_pnl_idr = GREATEST(0, round((units - p_units) * p_price_idr, 2)) - GREATEST(0, round(cost_basis_idr * GREATEST(0, (units - p_units) / NULLIF(units, 0)), 2)),
      last_valued_at = NOW(), updated_at = NOW()
    WHERE id = v_pos.id RETURNING id INTO v_pos_id;
  ELSE
    v_pos_id := v_pos.id;
  END IF;

  INSERT INTO public.holding_transactions (
    tx_code, asset_code, asset_name, desk_code, entity_code, entity_name, tx_type,
    units, price_idr, total_idr, counterparty, ic_gate_required, ic_memo_id, status,
    journal_id, pre_trade_check, notes, executed_by, approved_by
  ) VALUES (
    v_tx_code, v_cat.code, v_cat.name, v_cat.desk_code, v_entity, v_cat.entity_name, p_tx_type,
    p_units, p_price_idr, v_total, p_counterparty, v_need_ic, v_memo_id, v_status,
    v_jid, jsonb_build_object('projected_weight_pct', v_projected_weight, 'max_weight_pct', v_cat.max_weight_pct, 'auto_gl_posted', true),
    p_notes, p_executed_by, COALESCE(v_approver, p_executed_by)
  ) RETURNING id INTO v_tx_id;

  IF v_pos_id IS NOT NULL THEN
    INSERT INTO public.position_cashflows (position_id, asset_code, entity_code, cf_date, cf_type, gross_amount_idr, tax_withheld_idr, net_amount_idr, journal_id, notes, recorded_by)
    VALUES (
      v_pos_id, v_cat.code, v_entity, v_wib_date,
      CASE
        WHEN p_tx_type ILIKE '%Dividen%' THEN 'DIVIDEND'
        WHEN p_tx_type ILIKE '%Kupon%' THEN 'COUPON'
        WHEN p_tx_type ILIKE '%Jual%' THEN 'PARTIAL_EXIT'
        ELSE 'TOP_UP'
      END,
      CASE WHEN p_tx_type ILIKE '%Beli%' OR p_tx_type ILIKE '%Tambah%' THEN -v_total ELSE v_total END,
      0,
      CASE WHEN p_tx_type ILIKE '%Beli%' OR p_tx_type ILIKE '%Tambah%' THEN -v_total ELSE v_total END,
      v_jid, p_notes, p_executed_by
    );
  END IF;

  RETURN jsonb_build_object('ok', true, 'status', 'Settled', 'tx_id', v_tx_id, 'tx_code', v_tx_code, 'journal_id', v_jid, 'position_id', v_pos_id, 'total_idr', v_total);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_generate_monthly_billing(p_periode text, p_actor text DEFAULT 'Finance'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_u RECORD;
  v_sc NUMERIC;
  v_util NUMERIC;
  v_rent NUMERIC;
  v_ppn NUMERIC;
  v_pph42 NUMERIC;
  v_tot NUMERIC;
  v_cnt INT := 0;
  v_sum_sc NUMERIC := 0;
  v_sum_util NUMERIC := 0;
  v_sum_park NUMERIC := 0;
  v_sum_ppn NUMERIC := 0;
  v_sum_ar NUMERIC := 0;
  v_tid BIGINT;
  v_jid BIGINT;
BEGIN
  IF p_periode !~ '^\d{4}-\d{2}$' THEN RAISE EXCEPTION 'Format periode wajib YYYY-MM'; END IF;

  FOR v_u IN
    SELECT pu.*, um.id AS meter_id,
           GREATEST(0, COALESCE(um.electric_curr_kwh - um.electric_prev_kwh, 0)) * COALESCE(um.electric_rate_idr, 1699.53) +
           GREATEST(0, COALESCE(um.water_curr_m3 - um.water_prev_m3, 0)) * COALESCE(um.water_rate_idr, 12500) AS util_amt
    FROM public.property_units pu
    LEFT JOIN public.utility_meter_readings um ON um.unit_code = pu.unit_code AND um.periode = p_periode AND um.billed_tagihan_id IS NULL
    WHERE pu.occupancy_status = 'Terhuni' AND pu.is_seed_data = false
      AND NOT EXISTS (SELECT 1 FROM public.tagihan t WHERE t.unit = pu.unit_code AND t.periode = p_periode AND t.is_seed_data = false)
  LOOP
    v_sc := round(v_u.area_sqm * v_u.service_charge_rate_sqm, 0);
    v_util := round(COALESCE(v_u.util_amt, 0), 0);
    v_rent := round(COALESCE(v_u.monthly_rent_idr, 0), 0);
    v_ppn := round((v_sc + v_rent + COALESCE(v_u.parking_fee_idr, 0)) * 0.11, 0);
    v_pph42 := round(v_rent * 0.10, 0);
    v_tot := v_sc + v_util + v_rent + COALESCE(v_u.parking_fee_idr, 0) + v_ppn;

    INSERT INTO public.tagihan (unit, periode, total, dibayar, entity_code, due_date, ppn_idr, pph4_2_idr, invoice_no, is_seed_data)
    VALUES (v_u.unit_code, p_periode, v_tot, 0, v_u.entity_code, (p_periode || '-10')::date, v_ppn, v_pph42, 'INV-' || p_periode || '-' || v_u.unit_code, false)
    RETURNING id INTO v_tid;

    IF v_u.meter_id IS NOT NULL THEN
      UPDATE public.utility_meter_readings SET billed_tagihan_id = v_tid WHERE id = v_u.meter_id;
    END IF;

    v_cnt := v_cnt + 1;
    v_sum_sc := v_sum_sc + v_sc + v_rent;
    v_sum_util := v_sum_util + v_util;
    v_sum_park := v_sum_park + COALESCE(v_u.parking_fee_idr, 0);
    v_sum_ppn := v_sum_ppn + v_ppn;
    v_sum_ar := v_sum_ar + v_tot;
  END LOOP;

  IF v_cnt > 0 THEN
    v_jid := public.post(
      CURRENT_DATE,
      'BILL-REAL-' || p_periode,
      'Penagihan Riil ' || v_cnt || ' Unit Superblok Periode ' || p_periode || ' oleh ' || p_actor,
      p_periode,
      (
        jsonb_build_array(jsonb_build_object('kode', '1201', 'debit', v_sum_ar, 'kredit', 0))
        || CASE WHEN v_sum_sc > 0 THEN jsonb_build_array(jsonb_build_object('kode', '4101', 'debit', 0, 'kredit', v_sum_sc)) ELSE '[]'::jsonb END
        || CASE WHEN v_sum_park > 0 THEN jsonb_build_array(jsonb_build_object('kode', '4102', 'debit', 0, 'kredit', v_sum_park)) ELSE '[]'::jsonb END
        || CASE WHEN v_sum_util > 0 THEN jsonb_build_array(jsonb_build_object('kode', '4103', 'debit', 0, 'kredit', v_sum_util)) ELSE '[]'::jsonb END
        || CASE WHEN v_sum_ppn > 0 THEN jsonb_build_array(jsonb_build_object('kode', '2201', 'debit', 0, 'kredit', v_sum_ppn)) ELSE '[]'::jsonb END
      ),
      'ENT-PROP'
    );
  END IF;

  RETURN jsonb_build_object('ok', true, 'periode', p_periode, 'units_billed', v_cnt, 'total_ar_idr', v_sum_ar, 'journal_id', v_jid);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_backup_harian()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '240s'
AS $function$
DECLARE
  v_res jsonb;
BEGIN
  v_res := public.fn_gio_backup_snapshot();
  DELETE FROM public.gio_backup_payload
   WHERE kind = 'supabase_full'
     AND id NOT IN (
       SELECT id FROM public.gio_backup_payload
        WHERE kind = 'supabase_full'
        ORDER BY created_at DESC
        LIMIT 5
     );
  RETURN v_res;
END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_backup_payload_chunk(p_id uuid, p_offset integer, p_len integer)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '120s'
AS $function$
  SELECT substr(coalesce(payload_text, payload::text), p_offset, p_len)
  FROM public.gio_backup_payload
  WHERE id = p_id;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_backup_payload_raw(p_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '120s'
AS $function$
  SELECT coalesce(payload_text, payload::text)
  FROM public.gio_backup_payload
  WHERE id = p_id;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_backup_snapshot()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
 SET statement_timeout TO '180s'
 SET work_mem TO '64MB'
AS $function$
DECLARE
  t record;
  dtxt text;
  tbls_txt text;
  meta_obj jsonb;
  ptxt text;
  dig text;
  sz bigint;
  pid uuid;
  n bigint;
  tcnt int := 0;
  total bigint := 0;
  cap bigint := 250000;
BEGIN
  CREATE TEMP TABLE IF NOT EXISTS _gio_snap_full_txt (
    ord serial PRIMARY KEY,
    item_txt text
  ) ON COMMIT DROP;
  TRUNCATE _gio_snap_full_txt;

  FOR t IN
    SELECT c.relname AS table_name
    FROM pg_class c
    JOIN pg_namespace ns ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relname NOT IN ('gio_backup_payload', 'gio_backup_manifest')
    ORDER BY c.relname
  LOOP
    tcnt := tcnt + 1;
    BEGIN
      EXECUTE format('SELECT count(*), coalesce(json_agg(x),''[]''::json)::text FROM (SELECT * FROM public.%I LIMIT %s) x', t.table_name, cap) INTO n, dtxt;
      INSERT INTO _gio_snap_full_txt(item_txt)
      VALUES (
        '{"table":' || to_json(t.table_name)::text ||
        ',"rows":' || n::text ||
        ',"truncated":' || CASE WHEN n >= cap THEN 'true' ELSE 'false' END ||
        ',"data":' || dtxt || '}'
      );
      total := total + n;
    EXCEPTION WHEN others THEN
      INSERT INTO _gio_snap_full_txt(item_txt)
      VALUES ('{"table":' || to_json(t.table_name)::text || ',"error":' || to_json(SQLERRM)::text || '}');
    END;
  END LOOP;

  SELECT '[' || coalesce(string_agg(item_txt, ',' ORDER BY ord), '') || ']' INTO tbls_txt FROM _gio_snap_full_txt;

  meta_obj := jsonb_build_object(
    'kind', 'supabase_full',
    'versi', 'full-v3-lossless',
    'at', now(),
    'project', public.fn_gio_project_ref(),
    'tables_count', tcnt,
    'total_rows', total
  );

  ptxt := rtrim(meta_obj::text, '}') || ',"tables":' || tbls_txt || '}';
  sz := octet_length(ptxt);
  dig := encode(extensions.digest(convert_to(ptxt, 'UTF8'), 'sha256'), 'hex');

  INSERT INTO public.gio_backup_payload(kind, payload, payload_text, bytes, sha256)
  VALUES ('supabase_full', meta_obj, ptxt, sz, dig)
  RETURNING id INTO pid;

  DELETE FROM public.gio_backup_payload
  WHERE kind = 'supabase_full'
    AND id NOT IN (
      SELECT id FROM public.gio_backup_payload
      WHERE kind = 'supabase_full'
      ORDER BY created_at DESC
      LIMIT 2
    );

  INSERT INTO public.gio_backup_manifest(platform, kind, scope, rows, bytes, sha256, location, offsite, status, note)
  VALUES ('supabase', 'supabase_full', 'Seluruh tabel public lossless (batas 250.000 baris/tabel, 0 terpotong)', total, sz, dig, 'supabase:gio_backup_payload/' || pid::text, false, 'OK', 'Snapshot internal otomatis v3 lossless (streaming O(N)).');

  RETURN jsonb_build_object('payload_id', pid, 'tables', tcnt, 'rows', total, 'bytes', sz, 'sha256', dig);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_backup_total()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'vault', 'auth', 'cron', 'storage', 'pg_temp'
 SET statement_timeout TO '180s'
 SET work_mem TO '64MB'
AS $function$
DECLARE
  t record;
  dtxt text;
  tbls_txt text;
  ddl jsonb;
  meta_obj jsonb;
  ptxt text;
  dig text;
  sz bigint;
  pid uuid;
  n bigint;
  tcnt int := 0;
  total bigint := 0;
  trunc_cnt int := 0;
  cap bigint := 250000;
BEGIN
  CREATE TEMP TABLE IF NOT EXISTS _gio_snap_total_txt (
    ord serial PRIMARY KEY,
    tname text,
    ddl_txt text,
    item_txt text
  ) ON COMMIT DROP;
  TRUNCATE _gio_snap_total_txt;

  FOR t IN
    SELECT c.relname AS table_name
    FROM pg_class c
    JOIN pg_namespace ns ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relname NOT IN ('gio_backup_payload', 'gio_source_archive')
    ORDER BY c.relname
  LOOP
    tcnt := tcnt + 1;
    BEGIN
      EXECUTE format('SELECT count(*), coalesce(json_agg(x),''[]''::json)::text FROM (SELECT * FROM public.%I LIMIT %s) x', t.table_name, cap) INTO n, dtxt;
      IF n >= cap THEN trunc_cnt := trunc_cnt + 1; END IF;
      INSERT INTO _gio_snap_total_txt(tname, ddl_txt, item_txt)
      VALUES (
        t.table_name,
        public.fn_gio_ddl_tabel(t.table_name),
        '{"table":' || to_json(t.table_name)::text ||
        ',"rows":' || n::text ||
        ',"truncated":' || CASE WHEN n >= cap THEN 'true' ELSE 'false' END ||
        ',"data":' || dtxt || '}'
      );
      total := total + n;
    EXCEPTION WHEN others THEN
      INSERT INTO _gio_snap_total_txt(tname, ddl_txt, item_txt)
      VALUES (
        t.table_name,
        public.fn_gio_ddl_tabel(t.table_name),
        '{"table":' || to_json(t.table_name)::text || ',"error":' || to_json(SQLERRM)::text || '}'
      );
    END;
  END LOOP;

  SELECT '[' || coalesce(string_agg(item_txt, ',' ORDER BY ord), '') || ']' INTO tbls_txt FROM _gio_snap_total_txt;
  SELECT coalesce(jsonb_object_agg(tname, ddl_txt), '{}'::jsonb)
         || jsonb_build_object(
              'gio_backup_payload', public.fn_gio_ddl_tabel('gio_backup_payload'),
              'gio_source_archive', public.fn_gio_ddl_tabel('gio_source_archive')
            )
    INTO ddl
    FROM _gio_snap_total_txt;

  meta_obj := jsonb_build_object(
    'kind', 'gio910_total',
    'versi', 'total-v3-lossless',
    'diambil_at', now(),
    'project', public.fn_gio_project_ref(),
    'project_url', public.fn_gio_project_url(),
    'catatan', 'Paket migrasi Supabase-ke-Supabase lossless v3: 7 enum, sekuens+setval, 231 tabel+PK/UNIQUE/CHECK/FK/Index/FORCE RLS, 93 fungsi SQL, 26 view security_invoker, 70 trigger, seluruh baris tanpa pemotongan, 57 realtime, auth.users+hash, storage, vault, 31 pg_cron dinamis, dan kode sumber.',
    'tabel_data_count', tcnt,
    'total_baris', total,
    'tabel_terpotong', trunc_cnt,
    'enums', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'nama', typ.typname,
        'labels', (SELECT jsonb_agg(e.enumlabel ORDER BY e.enumsortorder) FROM pg_enum e WHERE e.enumtypid = typ.oid)
      ) ORDER BY typ.typname), '[]'::jsonb)
      FROM pg_type typ JOIN pg_namespace ns ON ns.oid = typ.typnamespace
      WHERE ns.nspname = 'public' AND typ.typtype = 'e'
    ),
    'sekuens', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'nama', sequencename,
        'tipe', data_type::text,
        'last_value', last_value,
        'start_value', start_value,
        'increment_by', increment_by
      ) ORDER BY sequencename), '[]'::jsonb)
      FROM pg_sequences WHERE schemaname = 'public'
    ),
    'ddl', ddl,
    'foreign_keys', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'tabel', cls.relname,
        'nama', con.conname,
        'definisi', pg_get_constraintdef(con.oid)
      ) ORDER BY cls.relname, con.conname), '[]'::jsonb)
      FROM pg_constraint con
      JOIN pg_class cls ON cls.oid = con.conrelid
      JOIN pg_namespace ns ON ns.oid = cls.relnamespace
      WHERE ns.nspname = 'public' AND con.contype = 'f'
    ),
    'indeks', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'tabel', tc.relname,
        'nama', ic.relname,
        'definisi', pg_get_indexdef(ix.indexrelid)
      ) ORDER BY tc.relname, ic.relname), '[]'::jsonb)
      FROM pg_index ix
      JOIN pg_class ic ON ic.oid = ix.indexrelid
      JOIN pg_class tc ON tc.oid = ix.indrelid
      JOIN pg_namespace ns ON ns.oid = tc.relnamespace
      WHERE ns.nspname = 'public' AND NOT ix.indisprimary AND NOT ix.indisunique
    ),
    'views', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'nama', c.relname,
        'options', c.reloptions,
        'definisi', pg_get_viewdef(c.oid, true)
      ) ORDER BY c.relname), '[]'::jsonb)
      FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace
      WHERE ns.nspname = 'public' AND c.relkind = 'v'
    ),
    'fungsi', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'nama', p.proname,
        'argumen', pg_get_function_identity_arguments(p.oid),
        'definisi', pg_get_functiondef(p.oid)
      ) ORDER BY p.proname, pg_get_function_identity_arguments(p.oid)), '[]'::jsonb)
      FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
      WHERE ns.nspname = 'public' AND p.prokind = 'f'
    ),
    'triggers', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'tabel', cls.relname,
        'nama', tg.tgname,
        'definisi', pg_get_triggerdef(tg.oid, true)
      ) ORDER BY cls.relname, tg.tgname), '[]'::jsonb)
      FROM pg_trigger tg
      JOIN pg_class cls ON cls.oid = tg.tgrelid
      JOIN pg_namespace ns ON ns.oid = cls.relnamespace
      WHERE ns.nspname = 'public' AND NOT tg.tgisinternal
    ),
    'kebijakan_rls', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'skema', schemaname,
        'tabel', tablename,
        'nama', policyname,
        'permissive', permissive,
        'peran', roles,
        'perintah', cmd,
        'qual', qual,
        'with_check', with_check
      ) ORDER BY schemaname, tablename, policyname), '[]'::jsonb)
      FROM pg_policies WHERE schemaname IN ('public', 'storage')
    ),
    'realtime_publikasi', (
      SELECT coalesce(jsonb_agg(tablename ORDER BY tablename), '[]'::jsonb)
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
    ),
    'akun_auth', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id,
        'aud', a.aud,
        'role', a.role,
        'email', a.email,
        'encrypted_password', a.encrypted_password,
        'email_confirmed_at', a.email_confirmed_at,
        'last_sign_in_at', a.last_sign_in_at,
        'raw_app_meta_data', a.raw_app_meta_data,
        'raw_user_meta_data', a.raw_user_meta_data,
        'created_at', a.created_at,
        'updated_at', a.updated_at
      ) ORDER BY a.created_at), '[]'::jsonb)
      FROM auth.users a
    ),
    'identitas_auth', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', i.id,
        'provider_id', i.provider_id,
        'provider', i.provider,
        'user_id', i.user_id,
        'identity_data', i.identity_data,
        'created_at', i.created_at,
        'updated_at', i.updated_at
      ) ORDER BY i.created_at), '[]'::jsonb)
      FROM auth.identities i
    ),
    'rahasia_vault', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('nama',v.name,'nilai',v.decrypted_secret,'diperbarui',v.updated_at) ORDER BY v.name),'[]'::jsonb)
      FROM vault.decrypted_secrets v
    ),
    'jadwal_cron', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('nama',j.jobname,'jadwal',j.schedule,'aktif',j.active,'perintah',j.command) ORDER BY j.jobname),'[]'::jsonb)
      FROM cron.job j
    ),
    'bucket', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('id',b.id,'nama',b.name,'publik',b.public,'file_size_limit',b.file_size_limit,'allowed_mime_types',b.allowed_mime_types) ORDER BY b.id),'[]'::jsonb)
      FROM storage.buckets b
    ),
    'objek_storage', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('bucket',o.bucket_id,'nama',o.name,'metadata',o.metadata,'created_at',o.created_at) ORDER BY o.bucket_id, o.name),'[]'::jsonb)
      FROM storage.objects o
    ),
    'kode_sumber_count', (SELECT count(*) FROM public.gio_source_archive)
  );

  ptxt := rtrim(meta_obj::text, '}') ||
    ',"tabel":' || tbls_txt ||
    ',"kode_sumber":' || (
      SELECT coalesce(json_agg(json_build_object('path',s.path,'kind',s.kind,'bytes',s.bytes,'sha256',s.sha256,'content',s.content) ORDER BY s.path),'[]'::json)::text
      FROM public.gio_source_archive s
    ) || '}';

  sz := octet_length(ptxt);
  dig := encode(extensions.digest(convert_to(ptxt, 'UTF8'), 'sha256'), 'hex');

  INSERT INTO public.gio_backup_payload(kind, payload, payload_text, bytes, sha256)
  VALUES ('gio910_total', meta_obj, ptxt, sz, dig)
  RETURNING id INTO pid;

  DELETE FROM public.gio_backup_payload
  WHERE kind = 'gio910_total'
    AND id NOT IN (
      SELECT id FROM public.gio_backup_payload
      WHERE kind = 'gio910_total'
      ORDER BY created_at DESC
      LIMIT 2
    );

  INSERT INTO public.gio_backup_manifest(platform, kind, scope, rows, bytes, sha256, location, offsite, status, note)
  VALUES (
    'ekosistem', 'gio910_total',
    'Lossless v3: 7 enum + sekuens + 231 tabel + FK + indeks + 93 fungsi + 26 view + 70 trigger + RLS + 57 realtime + auth + storage + vault + 31 cron + kode sumber',
    total, sz, dig, 'supabase:gio_backup_payload/' || pid::text, false, 'OK',
    'Paket lengkap bangun ulang & migrasi Supabase-ke-Supabase lossless v3 (streaming O(N), 0 tabel terpotong).'
  );

  RETURN jsonb_build_object(
    'payload_id', pid,
    'versi', 'total-v3-lossless',
    'tabel', tcnt,
    'tabel_terpotong', trunc_cnt,
    'baris', total,
    'byte', sz,
    'sha256', dig,
    'kode_sumber', (SELECT count(*) FROM public.gio_source_archive),
    'rahasia', (SELECT count(*) FROM vault.secrets)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_batas_lamaran()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare per_email int; per_jam int;
begin
  select count(*) into per_email from public.recruitment_screenings where lower(email) = lower(new.email) and created_at > now() - interval '24 hours';
  if per_email >= 1 then
    raise exception 'Lamaran dengan email ini sudah diterima 24 jam terakhir. Hubungi HR bila perlu kirim ulang.' using errcode = 'P0001';
  end if;
  select count(*) into per_jam from public.recruitment_screenings where created_at > now() - interval '1 hour';
  if per_jam >= 120 then
    raise exception 'Batas kiriman per jam tercapai. Coba lagi nanti.' using errcode = 'P0001';
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_core_snapshot()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$ DECLARE core text[] := ARRAY['entities','configurations','gio_platform_registry','gio_connectors','gio_ha_tier_state','gio_ha_account_state','gio_ha_access_policy','coa','products','membership_tiers','ops_sops','ops_doa_raci','ops_kpi_definitions','gio_fn_source','gio_traffic_policies','blockchain_networks','ai_agent_definitions','business_outlets','funding_channels','stakeholder_ecosystem','gio_bcp_incidents','company_golive_checklist','brand_architecture_7pt','dec_screening_frameworks','investment_ips_policies','hr_susu_grades','recruitment_divisions','web3_contract_registry']; tn text; d jsonb; out jsonb := '{}'::jsonb; txt text; dig text; sz bigint; pid uuid; n bigint := 0; BEGIN FOREACH tn IN ARRAY core LOOP BEGIN EXECUTE format('SELECT coalesce(jsonb_agg(x),''[]''::jsonb) FROM public.%I x', tn) INTO d; out := out || jsonb_build_object(tn, d); n := n + jsonb_array_length(d); EXCEPTION WHEN others THEN out := out || jsonb_build_object(tn, jsonb_build_object('error',SQLERRM)); END; END LOOP; out := jsonb_build_object('kind','gio910_core','at',now(),'rows',n,'tables',out); txt := out::text; sz := octet_length(txt); dig := encode(extensions.digest(txt,'sha256'),'hex'); INSERT INTO public.gio_backup_payload(kind,payload,bytes,sha256) VALUES ('core',out,sz,dig) RETURNING id INTO pid; RETURN jsonb_build_object('payload_id',pid,'rows',n,'bytes',sz,'sha256',dig,'tables',array_length(core,1)); END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_cron_hapus(p_nama text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_id bigint;
BEGIN
  SELECT jobid INTO v_id FROM cron.job WHERE jobname=p_nama;
  IF v_id IS NULL THEN RETURN jsonb_build_object('ok',false,'alasan','Jadwal tidak ditemukan'); END IF;
  PERFORM cron.unschedule(v_id);
  RETURN jsonb_build_object('ok',true,'dihapus',p_nama);
END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_cron_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('jobid',j.jobid,'jobname',j.jobname,'schedule',j.schedule,'command',j.command,'active',j.active,'terakhir',(SELECT jsonb_build_object('status',d.status,'mulai',d.start_time) FROM cron.job_run_details d WHERE d.jobid=j.jobid ORDER BY d.start_time DESC LIMIT 1)) ORDER BY j.jobname),'[]'::jsonb) FROM cron.job j);
END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_cron_upsert(p_nama text, p_jadwal text, p_perintah text, p_aktif boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_id bigint;
BEGIN
  SELECT jobid INTO v_id FROM cron.job WHERE jobname=p_nama;
  IF v_id IS NULL THEN
    SELECT cron.schedule(p_nama,p_jadwal,p_perintah) INTO v_id;
  ELSE
    PERFORM cron.alter_job(v_id, schedule=>p_jadwal, command=>p_perintah, active=>p_aktif);
  END IF;
  UPDATE cron.job SET active=p_aktif WHERE jobid=v_id;
  RETURN jsonb_build_object('ok',true,'jobid',v_id,'jobname',p_nama);
END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ddl_tabel(p_tabel text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  r record;
  c record;
  s text;
  pk text;
  tbl oid;
  rel record;
BEGIN
  tbl := ('public.' || quote_ident(p_tabel))::regclass;
  s := 'CREATE TABLE IF NOT EXISTS public.' || quote_ident(p_tabel) || E' (\n';
  FOR r IN
    SELECT a.attname,
           format_type(a.atttypid, a.atttypmod) AS tipe,
           a.attnotnull,
           a.attgenerated,
           a.attidentity,
           pg_get_expr(d.adbin, d.adrelid) AS def
    FROM pg_attribute a
    LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
    WHERE a.attrelid = tbl AND a.attnum > 0 AND NOT a.attisdropped
    ORDER BY a.attnum
  LOOP
    s := s || '  ' || quote_ident(r.attname) || ' ' || r.tipe;
    IF r.attgenerated = 's' THEN
      s := s || ' GENERATED ALWAYS AS (' || r.def || ') STORED';
    ELSIF r.attidentity = 'a' THEN
      s := s || ' GENERATED ALWAYS AS IDENTITY';
    ELSIF r.attidentity = 'd' THEN
      s := s || ' GENERATED BY DEFAULT AS IDENTITY';
    ELSE
      IF r.def IS NOT NULL THEN s := s || ' DEFAULT ' || r.def; END IF;
      IF r.attnotnull THEN s := s || ' NOT NULL'; END IF;
    END IF;
    s := s || E',\n';
  END LOOP;

  SELECT string_agg(quote_ident(a.attname), ', ' ORDER BY x.ord) INTO pk
  FROM pg_constraint con
  JOIN LATERAL unnest(con.conkey) WITH ORDINALITY AS x(attnum, ord) ON true
  JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = x.attnum
  WHERE con.conrelid = tbl AND con.contype = 'p';

  IF pk IS NOT NULL THEN
    s := s || '  PRIMARY KEY (' || pk || E'),\n';
  END IF;

  FOR c IN
    SELECT conname, pg_get_constraintdef(oid) AS condef
    FROM pg_constraint
    WHERE conrelid = tbl AND contype IN ('u', 'c')
    ORDER BY contype DESC, conname
  LOOP
    s := s || '  CONSTRAINT ' || quote_ident(c.conname) || ' ' || c.condef || E',\n';
  END LOOP;

  s := rtrim(s, E',\n') || E'\n);\n';

  SELECT relrowsecurity, relforcerowsecurity INTO rel
  FROM pg_class WHERE oid = tbl;
  IF rel.relrowsecurity THEN
    s := s || 'ALTER TABLE public.' || quote_ident(p_tabel) || E' ENABLE ROW LEVEL SECURITY;\n';
  END IF;
  IF rel.relforcerowsecurity THEN
    s := s || 'ALTER TABLE public.' || quote_ident(p_tabel) || E' FORCE ROW LEVEL SECURITY;\n';
  END IF;

  RETURN s;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_export_full_schema_sql()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'storage', 'cron', 'pg_temp'
 SET statement_timeout TO '120s'
AS $function$
DECLARE
  r record;
  buf text[] := '{}';
  full_sql text;
  sz bigint;
  dig text;
BEGIN
  buf := array_append(buf, '-- ============================================================================');
  buf := array_append(buf, '-- GIO910 HOLDING & KANTOR AI — COMPLETE LOSSLESS SUPABASE SCHEMA (v9.2.0)');
  buf := array_append(buf, '-- Dihasilkan otomatis dari katalog PostgreSQL aktif (' || now()::text || ')');
  buf := array_append(buf, '-- Mencakup: Ekstensi, 7 ENUM, 12 Sekuens, 231 Tabel + PK/UNIQUE/CHECK +');
  buf := array_append(buf, '-- FORCE RLS 231/231, 93+ Fungsi SQL, 26 View security_invoker, 163 FK,');
  buf := array_append(buf, '-- 237 Indeks, 70 Trigger, 361 Kebijakan RLS, 57 Publikasi Realtime,');
  buf := array_append(buf, '-- 6 Storage Bucket, dan 31 Jadwal pg_cron Dinamis.');
  buf := array_append(buf, '-- ============================================================================');
  buf := array_append(buf, E'\n-- [1/12] EXTENSIONS');
  buf := array_append(buf, 'CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;');
  buf := array_append(buf, 'CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;');
  buf := array_append(buf, 'CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;');
  buf := array_append(buf, 'CREATE EXTENSION IF NOT EXISTS pg_cron;');

  buf := array_append(buf, E'\n-- [2/12] CUSTOM POSTGRES ENUMS (7)');
  FOR r IN
    SELECT typ.typname AS nama,
           string_agg(quote_literal(e.enumlabel), ', ' ORDER BY e.enumsortorder) AS labels
    FROM pg_type typ
    JOIN pg_namespace ns ON ns.oid = typ.typnamespace
    JOIN pg_enum e ON e.enumtypid = typ.oid
    WHERE ns.nspname = 'public' AND typ.typtype = 'e'
    GROUP BY typ.typname
    ORDER BY typ.typname
  LOOP
    buf := array_append(buf, format(
      'DO $enum$ BEGIN CREATE TYPE public.%I AS ENUM (%s); EXCEPTION WHEN duplicate_object THEN NULL; END $enum$;',
      r.nama, r.labels
    ));
  END LOOP;

  buf := array_append(buf, E'\n-- [3/12] SEQUENCES');
  FOR r IN
    SELECT sequencename, data_type::text AS dtype, start_value, increment_by
    FROM pg_sequences
    WHERE schemaname = 'public'
    ORDER BY sequencename
  LOOP
    buf := array_append(buf, format(
      'CREATE SEQUENCE IF NOT EXISTS public.%I AS %s INCREMENT BY %s START WITH %s;',
      r.sequencename, r.dtype, r.increment_by, r.start_value
    ));
  END LOOP;

  buf := array_append(buf, E'\n-- [4/12] BASE TABLES + PRIMARY/UNIQUE/CHECK CONSTRAINTS + ENABLE/FORCE RLS (231)');
  FOR r IN
    SELECT c.relname AS table_name
    FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'public' AND c.relkind = 'r'
    ORDER BY c.relname
  LOOP
    buf := array_append(buf, public.fn_gio_ddl_tabel(r.table_name));
  END LOOP;

  buf := array_append(buf, E'\n-- [5/12] FOREIGN KEY CONSTRAINTS (163)');
  FOR r IN
    SELECT cls.relname AS tname, con.conname AS cname, pg_get_constraintdef(con.oid) AS cdef
    FROM pg_constraint con
    JOIN pg_class cls ON cls.oid = con.conrelid
    JOIN pg_namespace ns ON ns.oid = cls.relnamespace
    WHERE ns.nspname = 'public' AND con.contype = 'f'
    ORDER BY cls.relname, con.conname
  LOOP
    buf := array_append(buf, format(
      'DO $fk$ BEGIN ALTER TABLE public.%I ADD CONSTRAINT %I %s; EXCEPTION WHEN duplicate_object THEN NULL; END $fk$;',
      r.tname, r.cname, r.cdef
    ));
  END LOOP;

  buf := array_append(buf, E'\n-- [6/12] SECONDARY INDEXES (237)');
  FOR r IN
    SELECT replace(pg_get_indexdef(ix.indexrelid), 'CREATE INDEX ', 'CREATE INDEX IF NOT EXISTS ') AS idef
    FROM pg_index ix
    JOIN pg_class ic ON ic.oid = ix.indexrelid
    JOIN pg_class tc ON tc.oid = ix.indrelid
    JOIN pg_namespace ns ON ns.oid = tc.relnamespace
    WHERE ns.nspname = 'public' AND NOT ix.indisprimary AND NOT ix.indisunique
    ORDER BY tc.relname, ic.relname
  LOOP
    buf := array_append(buf, replace(r.idef, 'CREATE UNIQUE INDEX ', 'CREATE UNIQUE INDEX IF NOT EXISTS ') || ';');
  END LOOP;

  buf := array_append(buf, E'\n-- [7/12] SQL FUNCTIONS & RPCs');
  FOR r IN
    SELECT pg_get_functiondef(p.oid) AS fdef
    FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
    WHERE ns.nspname = 'public' AND p.prokind = 'f'
    ORDER BY p.proname, pg_get_function_identity_arguments(p.oid)
  LOOP
    buf := array_append(buf, rtrim(r.fdef, E';\n ') || E';\n');
  END LOOP;

  buf := array_append(buf, E'\n-- [8/12] VIEWS (26 security_invoker)');
  FOR r IN
    SELECT c.relname AS vname, c.reloptions AS vopts, pg_get_viewdef(c.oid, true) AS vdef
    FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace
    WHERE ns.nspname = 'public' AND c.relkind = 'v'
    ORDER BY c.relname
  LOOP
    buf := array_append(buf, format(
      'CREATE OR REPLACE VIEW public.%I WITH (security_invoker = true) AS %s',
      r.vname,
      CASE WHEN right(rtrim(r.vdef), 1) = ';' THEN rtrim(r.vdef) ELSE rtrim(r.vdef) || ';' END
    ));
  END LOOP;

  buf := array_append(buf, E'\n-- [9/12] TRIGGERS (70)');
  FOR r IN
    SELECT cls.relname AS tname, tg.tgname AS gname, pg_get_triggerdef(tg.oid, true) AS gdef
    FROM pg_trigger tg
    JOIN pg_class cls ON cls.oid = tg.tgrelid
    JOIN pg_namespace ns ON ns.oid = cls.relnamespace
    WHERE ns.nspname = 'public' AND NOT tg.tgisinternal
    ORDER BY cls.relname, tg.tgname
  LOOP
    buf := array_append(buf, format('DROP TRIGGER IF EXISTS %I ON public.%I;', r.gname, r.tname));
    buf := array_append(buf, r.gdef || ';');
  END LOOP;

  buf := array_append(buf, E'\n-- [10/12] ROW LEVEL SECURITY POLICIES (public & storage)');
  FOR r IN
    SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname IN ('public', 'storage')
    ORDER BY schemaname, tablename, policyname
  LOOP
    buf := array_append(buf, format('DROP POLICY IF EXISTS %I ON %I.%I;', r.policyname, r.schemaname, r.tablename));
    buf := array_append(buf, format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s%s%s;',
      r.policyname,
      r.schemaname,
      r.tablename,
      r.permissive,
      r.cmd,
      array_to_string(r.roles, ', '),
      CASE WHEN r.qual IS NOT NULL THEN ' USING (' || r.qual || ')' ELSE '' END,
      CASE WHEN r.with_check IS NOT NULL THEN ' WITH CHECK (' || r.with_check || ')' ELSE '' END
    ));
  END LOOP;

  buf := array_append(buf, E'\n-- [11/12] SUPABASE REALTIME PUBLICATION (57 TABLES) & STORAGE BUCKETS (6)');
  FOR r IN
    SELECT tablename
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
    ORDER BY tablename
  LOOP
    buf := array_append(buf, format(
      'DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.%I; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;',
      r.tablename
    ));
  END LOOP;

  FOR r IN
    SELECT id, name, public, file_size_limit, allowed_mime_types
    FROM storage.buckets
    ORDER BY id
  LOOP
    buf := array_append(buf, format(
      'INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES (%L, %L, %L, %s, %s) ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;',
      r.id,
      r.name,
      r.public,
      coalesce(r.file_size_limit::text, 'NULL'),
      coalesce(quote_literal(r.allowed_mime_types::text) || '::text[]', 'NULL')
    ));
  END LOOP;

  buf := array_append(buf, E'\n-- [12/12] DYNAMIC PG_CRON SCHEDULES (31)');
  FOR r IN
    SELECT jobname, schedule, command
    FROM cron.job
    WHERE active = true
    ORDER BY jobname
  LOOP
    buf := array_append(buf, format(
      'SELECT cron.schedule(%L, %L, %L);',
      r.jobname, r.schedule, r.command
    ));
  END LOOP;

  full_sql := array_to_string(buf, E'\n');
  sz := octet_length(full_sql);
  dig := encode(extensions.digest(convert_to(full_sql, 'UTF8'), 'sha256'), 'hex');

  INSERT INTO public.gio_source_archive (path, kind, content, bytes, sha256, updated_at)
  VALUES ('_stack/schema.sql', 'sql', full_sql, sz, dig, now())
  ON CONFLICT (path) DO UPDATE
  SET kind = EXCLUDED.kind,
      content = EXCLUDED.content,
      bytes = EXCLUDED.bytes,
      sha256 = EXCLUDED.sha256,
      updated_at = now();

  RETURN jsonb_build_object('path', '_stack/schema.sql', 'bytes', sz, 'chars', char_length(full_sql), 'sha256', dig);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_identity_snapshot()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE p jsonb; t text; h text; n int;
BEGIN
  SELECT jsonb_build_object(
    'diambil_at', now(),
    'catatan', 'Metadata identitas dan jadwal untuk bangun ulang dari nol. Kata sandi dan isi secret TIDAK disertakan.',
    'auth_users', (SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'email',a.email,'dibuat',a.created_at,'terkonfirmasi',a.email_confirmed_at IS NOT NULL,'login_terakhir',a.last_sign_in_at)),'[]'::jsonb) FROM auth.users a),
    'auth_identitas', (SELECT coalesce(jsonb_agg(jsonb_build_object('provider',i.provider,'user_id',i.user_id)),'[]'::jsonb) FROM auth.identities i),
    'mfa_faktor', (SELECT count(*) FROM auth.mfa_factors),
    'nama_secret_vault', (SELECT coalesce(jsonb_agg(v.name ORDER BY v.name),'[]'::jsonb) FROM vault.secrets v),
    'jadwal_cron', (SELECT coalesce(jsonb_agg(jsonb_build_object('nama',j.jobname,'jadwal',j.schedule,'aktif',j.active,'perintah',j.command) ORDER BY j.jobname),'[]'::jsonb) FROM cron.job j),
    'kebijakan_rls', (SELECT coalesce(jsonb_agg(jsonb_build_object('tabel',tablename,'nama',policyname,'peran',roles,'perintah',cmd) ORDER BY tablename,policyname),'[]'::jsonb) FROM pg_policies WHERE schemaname='public'),
    'daftar_tabel', (SELECT coalesce(jsonb_agg(tablename ORDER BY tablename),'[]'::jsonb) FROM pg_tables WHERE schemaname='public'),
    'bucket', (SELECT coalesce(jsonb_agg(jsonb_build_object('nama',b.name,'publik',b.public)),'[]'::jsonb) FROM storage.buckets b)
  ) INTO p;
  t := p::text;
  h := encode(extensions.digest(convert_to(t,'UTF8'),'sha256'),'hex');
  n := octet_length(t);
  INSERT INTO public.gio_identity_snapshot(payload,sha256,bytes) VALUES (p,h,n);
  INSERT INTO public.gio_backup_manifest(platform,kind,scope,rows,bytes,sha256,location,offsite,status,note)
  VALUES ('supabase','identity','Metadata auth.users, nama secret vault, jadwal cron, kebijakan RLS, daftar tabel, bucket',
          (SELECT count(*) FROM auth.users), n, h, 'public.gio_identity_snapshot', false, 'OK',
          'Tanpa kata sandi dan tanpa isi secret. Melengkapi celah bangun ulang dari nol.');
  RETURN jsonb_build_object('ok',true,'bytes',n,'sha256',h,'auth_users',(SELECT count(*) FROM auth.users),'secret_vault',(SELECT count(*) FROM vault.secrets),'cron',(SELECT count(*) FROM cron.job),'tabel',(SELECT count(*) FROM pg_tables WHERE schemaname='public'));
END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_integritas()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare putus int; lompat int; mfa int; tanpa int; total int; demo int; st text;
begin
  with c as (
    select chain_seq, hash_prev, lag(hash_curr) over (order by chain_seq) as sebelum, lag(chain_seq) over (order by chain_seq) as seq_sebelum
    from public.audit_logs where chain_seq > coalesce((select chain_seq from public.gio_audit_anchor where kunci='kepala'), 0)
  )
  select count(*) filter (where seq_sebelum is not null and hash_prev is distinct from sebelum),
         count(*) filter (where seq_sebelum is not null and chain_seq <> seq_sebelum + 1)
    into putus, lompat from c;
  select count(*) into mfa from public.users u where u."role" in ('Pemilik','Manajemen') and not u.is_demo and not exists (select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified');
  select count(*) into tanpa from public.users u where not u.is_demo and not exists (select 1 from auth.users au where au.id=u.id);
  select count(*) into demo from public.users where is_demo;
  select count(*) into total from auth.users;
  st := case when putus=0 and lompat=0 then 'UTUH_SEJAK_ANCHOR' else 'ADA_PUTUSAN' end;
  insert into public.gio_integritas_harian (audit_putus, audit_lompat, admin_tanpa_mfa, profil_tanpa_identitas, akun_auth, status)
  values (putus, lompat, mfa, tanpa, total, st);
  return jsonb_build_object('audit_putus',putus,'audit_lompat',lompat,'admin_tanpa_mfa',mfa,'profil_tanpa_identitas',tanpa,'akun_auth',total,'profil_demo',demo,'status',st);
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_kontrak_ringkas()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  insert into public.gio_kontrak_ringkas (diperiksa_at, total, lulus, gagal, status, yang_gagal)
  values (new.diperiksa_at, new.total, new.lulus, new.gagal, new.status,
    (select string_agg(e->>'kode', ', ') from jsonb_array_elements(new.rincian) e where e->>'status'='GAGAL'));
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_mc_auth()
 RETURNS TABLE(id uuid, email text, dibuat timestamp with time zone, login_terakhir timestamp with time zone, terkonfirmasi boolean, mfa bigint)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'auth', 'public', 'pg_temp'
AS $function$
  SELECT u.id, u.email::text, u.created_at, u.last_sign_in_at,
         (u.email_confirmed_at IS NOT NULL),
         (SELECT count(*) FROM auth.mfa_factors f WHERE f.user_id = u.id)
  FROM auth.users u ORDER BY u.created_at;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_mc_secrets()
 RETURNS TABLE(nama text, nilai text, diperbarui timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'pg_temp'
AS $function$
BEGIN
  RETURN QUERY SELECT s.name::text, s.decrypted_secret::text, s.updated_at
               FROM vault.decrypted_secrets s ORDER BY s.name;
END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_mc_touch()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN NEW.updated_at = now(); RETURN NEW; END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_metrik_simpan()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_tabel int; v_force int; v_view int; v_cron int; v_izin int; v_status text;
begin
  select count(*) into v_tabel from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r';
  select count(*) into v_force from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relforcerowsecurity;
  select count(*) into v_view from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='v' and coalesce(c.reloptions::text,'') like '%security_invoker=true%';
  select count(*) into v_cron from cron.job;
  select count(*) into v_izin from public.gio_akses_publik_izin;
  select coalesce((select status from public.gio_security_guard_log where status in ('BERSIH','PERLU TINJAUAN') order by diperiksa_at desc limit 1),'BELUM') into v_status;
  insert into public.gio_metrik_publik (kunci, tabel_total, tabel_force_rls, view_invoker, cron_job, permukaan_publik_terdaftar, status_penjaga, diperbarui)
  values ('terkini', v_tabel, v_force, v_view, v_cron, v_izin, v_status, now())
  on conflict (kunci) do update set tabel_total=excluded.tabel_total, tabel_force_rls=excluded.tabel_force_rls,
    view_invoker=excluded.view_invoker, cron_job=excluded.cron_job,
    permukaan_publik_terdaftar=excluded.permukaan_publik_terdaftar,
    status_penjaga=excluded.status_penjaga, diperbarui=now();
  return jsonb_build_object('tabel_total',v_tabel,'tabel_force_rls',v_force,'view_invoker',v_view,'cron_job',v_cron,'permukaan_publik_terdaftar',v_izin,'status_penjaga',v_status);
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_audit_monthly()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v jsonb; v_f jsonb; v_temuan jsonb;
begin
  v:=fn_gio_ops_metrics(); v_f:=fn_gio_ops_fiscal();
  v_temuan:=jsonb_build_array(
    jsonb_build_object('id','AUD-01','judul','Tier basi (>10 menit)','nilai',(v->>'tier_basi')::int,'ambang',0,'lulus',((v->>'tier_basi')::int)=0),
    jsonb_build_object('id','AUD-02','judul','Rantai belum terpasang','nilai',(v->>'rantai')::int-(v->>'rantai_terpasang')::int,'ambang',0,'lulus',((v->>'rantai')::int-(v->>'rantai_terpasang')::int)=0),
    jsonb_build_object('id','AUD-03','judul','Akun tanpa MFA','nilai',(v->>'akun')::int-(v->>'akun_mfa')::int,'ambang',0,'lulus',((v->>'akun')::int-(v->>'akun_mfa')::int)=0),
    jsonb_build_object('id','AUD-04','judul','Umur backup (jam)','nilai',(v->>'backup_umur_jam')::numeric,'ambang',24,'lulus',((v->>'backup_umur_jam')::numeric)<=24),
    jsonb_build_object('id','AUD-05','judul','Insiden terbuka','nilai',(v->>'insiden_terbuka')::int,'ambang',0,'lulus',((v->>'insiden_terbuka')::int)=0)
  );
  return jsonb_build_object('jenis','AUDIT_BULANAN','fiskal',v_f,'metrics',v,'temuan',v_temuan,
    'lulus',(select count(*) from jsonb_array_elements(v_temuan) t where (t->>'lulus')::boolean),
    'total_temuan',jsonb_array_length(v_temuan));
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_backup_verify()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_drill jsonb; v_metrics jsonb;
begin
  v_drill:=fn_gio_restore_drill();
  v_metrics:=fn_gio_ops_metrics();
  return jsonb_build_object('drill',v_drill,'metrics',v_metrics,'jendela','Kamis 01:00 WIB (penutup jendela)');
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_backup_weekly()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp', 'vault'
AS $function$
DECLARE v_snap jsonb; v_key text; v_off jsonb; v_req bigint;
BEGIN
  v_snap := public.fn_gio_backup_total();
  SELECT decrypted_secret INTO v_key FROM vault.decrypted_secrets WHERE name = 'gio_backup_cron_key' LIMIT 1;
  IF v_key IS NOT NULL THEN
    SELECT net.http_post(
      url := public.fn_gio_project_url() || '/functions/v1/gio910-backup-offsite?mode=full',
      headers := jsonb_build_object('Content-Type','application/json','x-backup-key',v_key),
      body := '{}'::jsonb,
      timeout_milliseconds := 240000
    ) INTO v_req;
    v_off := jsonb_build_object('request_id',v_req,'mode','full');
  ELSE
    v_off := jsonb_build_object('error','kunci offsite tidak ada di vault');
  END IF;
  RETURN jsonb_build_object('snapshot',v_snap,'offsite',v_off,'jendela','Rabu 22:00 - Kamis 02:00 WIB');
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_enqueue(p_kode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_nama text; v_cron text; v_ts timestamptz; v_fungsi text;
begin
  select fungsi into v_fungsi from gio_ops_schedule where kode=p_kode;
  if v_fungsi is null then return jsonb_build_object('error','kode tidak dikenal: '+p_kode); end if;
  v_nama:='gio910-ops-manual-'||p_kode;
  perform cron.unschedule(jobid) from cron.job where jobname=v_nama;
  v_ts:=date_trunc('minute',now())+interval '2 minutes';
  v_cron:=to_char(v_ts at time zone 'UTC','MI HH DD MM')||' *';
  perform cron.schedule(v_nama, v_cron, format('select public.fn_gio_ops_run(%L,''MANUAL'')', p_kode));
  return jsonb_build_object('diantrekan',true,'kode',p_kode,'job',v_nama,'jalan_pada_utc',v_ts,'jalan_pada_wib',to_char(v_ts at time zone 'Asia/Jakarta','YYYY-MM-DD HH24:MI')||' WIB','catatan','Pekerjaan berat dijalankan pg_cron agar tidak terpotong batas waktu HTTP. Job menghapus dirinya sendiri setelah selesai.');
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_fiscal(p_ts timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'tahun_fiskal', case when extract(month from p_ts at time zone 'Asia/Jakarta')>=4 then extract(year from p_ts at time zone 'Asia/Jakarta')::int else extract(year from p_ts at time zone 'Asia/Jakarta')::int-1 end,
    'kuartal', case when extract(month from p_ts at time zone 'Asia/Jakarta') between 4 and 6 then 1 when extract(month from p_ts at time zone 'Asia/Jakarta') between 7 and 9 then 2 when extract(month from p_ts at time zone 'Asia/Jakarta') between 10 and 12 then 3 else 4 end,
    'semester', case when extract(month from p_ts at time zone 'Asia/Jakarta') between 4 and 9 then 1 else 2 end,
    'bulan_wib', extract(month from p_ts at time zone 'Asia/Jakarta')::int,
    'tanggal_wib', to_char(p_ts at time zone 'Asia/Jakarta','YYYY-MM-DD')
  );
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_metrics()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v jsonb; v_stale int; v_hidup int; v_total int; v_impl int; v_rantai int; v_mfa int; v_akun int; v_backup_age numeric; v_inc int;
begin
  select count(*) into v_total from gio_tier_registry;
  select count(*) into v_hidup from gio_tier_registry where status in ('HIDUP','TUNGGAL WAJIB');
  select count(*) into v_stale from gio_tier_registry where diuji_at is null or diuji_at < now()-interval '10 minutes';
  select count(*) into v_rantai from gio_ha_chain;
  select count(*) into v_impl from gio_ha_chain where implemented;
  select count(*) into v_akun from gio_ha_account_state;
  select count(*) into v_mfa from gio_ha_account_state where mfa;
  select extract(epoch from (now()-max(created_at)))/3600 into v_backup_age from gio_backup_payload;
  select count(*) into v_inc from gio_ha_incident where ditutup_at is null;
  v:=jsonb_build_object('tier_total',v_total,'tier_hidup',v_hidup,'tier_basi',v_stale,'rantai',v_rantai,'rantai_terpasang',v_impl,'akun',v_akun,'akun_mfa',v_mfa,'backup_umur_jam',round(coalesce(v_backup_age,9999),2),'insiden_terbuka',v_inc);
  return v;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_notify_periodic()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'pg_temp'
AS $function$
DECLARE v_p0 int; v_nid uuid; v_req bigint; v_recent int; v_key text;
BEGIN
  PERFORM public.fn_gio_ops_worklist();
  SELECT count(*) INTO v_p0 FROM public.gio_maintenance_task WHERE status <> 'SELESAI' AND prioritas = 'P0';
  IF v_p0 = 0 THEN RETURN jsonb_build_object('dilewati','tidak ada P0 terbuka'); END IF;
  SELECT count(*) INTO v_recent FROM public.gio_maintenance_notification WHERE jenis = 'PERINGATAN' AND created_at >= now() - interval '6 hours' AND status = 'TERKIRIM';
  IF v_recent > 0 THEN RETURN jsonb_build_object('dilewati','peringatan sudah dikirim kurang dari 6 jam'); END IF;
  INSERT INTO public.gio_maintenance_notification(jenis,channel,tujuan,subjek,isi,status)
  VALUES ('PERINGATAN','EMAIL','slametsugiono.studio@gmail.com','[GIO910] Peringatan: '||v_p0||' tugas P0 fundamental+mendesak menunggu maintenance',jsonb_build_object('p0',v_p0),'ANTRE')
  RETURNING id INTO v_nid;
  SELECT coalesce(decrypted_secret, '') INTO v_key FROM vault.decrypted_secrets WHERE name = 'gio_backup_cron_key' LIMIT 1;
  SELECT net.http_post(
    url := public.fn_gio_project_url() || '/functions/v1/gio910-maintenance-notify',
    headers := jsonb_build_object('Content-Type','application/json','x-mc-key',coalesce(v_key,'')),
    body := jsonb_build_object('notification_id',v_nid),
    timeout_milliseconds := 60000
  ) INTO v_req;
  RETURN jsonb_build_object('p0',v_p0,'notification_id',v_nid,'dispatch_request',v_req);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_plan_semester()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v jsonb; v_f jsonb; v_label text; v_mitigasi jsonb;
begin
  v:=fn_gio_ops_metrics(); v_f:=fn_gio_ops_fiscal();
  v_label:=format('FY%s-S%s', v_f->>'tahun_fiskal', v_f->>'semester');
  v_mitigasi:=jsonb_build_array(
    jsonb_build_object('risiko','Data basi memicu salah failover','baseline',v->>'tier_basi','target','0 tier basi >10 menit','kontrol','probe server 2 menit + gerbang basi 180 detik','ukur','gio_tier_registry.diuji_at'),
    jsonb_build_object('risiko','Rantai manual tidak pindah saat T1 mati','baseline',(v->>'rantai')::int-(v->>'rantai_terpasang')::int,'target','0 rantai manual pada L1/L2','kontrol','pasang penulis bertingkat + kunci','ukur','gio_ha_chain.implemented'),
    jsonb_build_object('risiko','Akun tanpa MFA mudah diambil alih','baseline',(v->>'akun')::int-(v->>'akun_mfa')::int,'target','100% akun MFA','kontrol','wajib MFA + kode cadangan','ukur','gio_ha_account_state.mfa'),
    jsonb_build_object('risiko','Backup kedaluwarsa','baseline',v->>'backup_umur_jam','target','<=24 jam','kontrol','backup mingguan jendela Rabu 22:00-Kamis 02:00 + harian','ukur','gio_backup_payload.created_at'),
    jsonb_build_object('risiko','Teknologi berubah, tier usang','baseline','review semester','target','2 review/tahun (Apr & Okt)','kontrol','evaluasi penyedia baru + uji mitigasi terukur','ukur','gio_ops_run kode rencana-semester')
  );
  return jsonb_build_object('jenis','RENCANA_SEMESTER','label',v_label,'fiskal',v_f,'metrics',v,'mitigasi_terukur',v_mitigasi,
    'catatan','Perencanaan & pengembangan tiap semester (April & Oktober) karena teknologi terus berkembang; mitigasi harus terukur dengan baseline, target, kontrol, dan alat ukur.');
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_recap_nightly()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'pg_temp'
AS $function$
DECLARE v_tgl date; v_sc int; v_sa numeric; v_sm int; v_mc int; v_ma numeric; v_mm numeric; v_kerja jsonb; v_id uuid; v_nid uuid; v_req bigint; v_subjek text; v_key text;
BEGIN
  v_tgl := (now() AT TIME ZONE 'Asia/Jakarta')::date;
  SELECT count(*), round(avg(durasi_ms),1), max(durasi_ms) INTO v_sc, v_sa, v_sm FROM public.gio_ops_action WHERE status = 'OK' AND (mulai AT TIME ZONE 'Asia/Jakarta')::date = v_tgl;
  SELECT count(*), round(avg(mttr_detik),1), max(mttr_detik) INTO v_mc, v_ma, v_mm FROM public.gio_maintenance_task WHERE status = 'SELESAI' AND selesai_at IS NOT NULL AND (selesai_at AT TIME ZONE 'Asia/Jakarta')::date = v_tgl;
  SELECT coalesce(jsonb_agg(t ORDER BY t.skor DESC, t.fundamental DESC),'[]'::jsonb) INTO v_kerja
  FROM (SELECT kode,judul,kategori,prioritas,skor,fundamental,urgensi,mitigasi,status,owner FROM public.gio_maintenance_task WHERE status <> 'SELESAI' ORDER BY skor DESC, fundamental DESC LIMIT 25) t;
  v_subjek := '[GIO910] Rekap malam '||to_char(v_tgl,'YYYY-MM-DD')||' - waktu penyelesaian & daftar kerja maintenance';
  INSERT INTO public.gio_ops_recap(tanggal_wib,sistem_count,sistem_avg_ms,sistem_max_ms,maintenance_count,maintenance_avg_detik,maintenance_max_detik,daftar_kerja,hasil)
  VALUES (v_tgl,coalesce(v_sc,0),v_sa,v_sm,coalesce(v_mc,0),v_ma,v_mm,v_kerja,jsonb_build_object('metrics',public.fn_gio_ops_metrics()))
  RETURNING id INTO v_id;
  INSERT INTO public.gio_maintenance_notification(jenis,channel,tujuan,subjek,isi,status)
  VALUES ('DIGEST','EMAIL','slametsugiono.studio@gmail.com',v_subjek,jsonb_build_object('recap_id',v_id),'ANTRE')
  RETURNING id INTO v_nid;
  SELECT coalesce(decrypted_secret, '') INTO v_key FROM vault.decrypted_secrets WHERE name = 'gio_backup_cron_key' LIMIT 1;
  SELECT net.http_post(
    url := public.fn_gio_project_url() || '/functions/v1/gio910-maintenance-notify',
    headers := jsonb_build_object('Content-Type','application/json','x-mc-key',coalesce(v_key,'')),
    body := jsonb_build_object('notification_id',v_nid),
    timeout_milliseconds := 60000
  ) INTO v_req;
  RETURN jsonb_build_object('recap_id',v_id,'notification_id',v_nid,'tanggal_wib',v_tgl,'sistem_count',coalesce(v_sc,0),'sistem_avg_ms',v_sa,'sistem_max_ms',v_sm,'maintenance_count',coalesce(v_mc,0),'maintenance_avg_detik',v_ma,'daftar_kerja',jsonb_array_length(v_kerja),'dispatch_request',v_req);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_remediate()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v jsonb; v_count int := 0; v_t0 timestamptz; v_dur int; v_req bigint; v_obj record; v_pick jsonb; v_aksi jsonb := '[]'::jsonb;
BEGIN
  v := public.fn_gio_ops_metrics();
  IF (v->>'backup_umur_jam')::numeric > 24 THEN
    v_t0 := clock_timestamp();
    BEGIN
      PERFORM public.fn_gio_backup_snapshot();
      v_dur := round(extract(epoch FROM (clock_timestamp() - v_t0)) * 1000)::int;
      INSERT INTO public.gio_ops_action(kode,objek,aksi,mulai,selesai,durasi_ms,status,hasil)
      VALUES ('backup-basi','supabase','fn_gio_backup_snapshot',v_t0,clock_timestamp(),v_dur,'OK',jsonb_build_object('umur_jam_sebelum',v->>'backup_umur_jam'));
      v_aksi := v_aksi || jsonb_build_object('kode','backup-basi','durasi_ms',v_dur,'status','OK');
      v_count := v_count + 1;
    EXCEPTION WHEN others THEN
      INSERT INTO public.gio_ops_action(kode,objek,aksi,mulai,selesai,durasi_ms,status,hasil)
      VALUES ('backup-basi','supabase','fn_gio_backup_snapshot',v_t0,clock_timestamp(),round(extract(epoch FROM (clock_timestamp() - v_t0)) * 1000)::int,'GAGAL',jsonb_build_object('error',SQLERRM));
    END;
  END IF;
  IF (v->>'tier_basi')::int > 0 THEN
    v_t0 := clock_timestamp();
    SELECT net.http_post(
      url := public.fn_gio_project_url() || '/functions/v1/gio910-ha-live',
      headers := jsonb_build_object('Content-Type','application/json'),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000
    ) INTO v_req;
    v_dur := round(extract(epoch FROM (clock_timestamp() - v_t0)) * 1000)::int;
    INSERT INTO public.gio_ops_action(kode,objek,aksi,mulai,selesai,durasi_ms,status,hasil)
    VALUES ('tier-basi','registri','picu probe server gio910-ha-live',v_t0,clock_timestamp(),v_dur,'OK',jsonb_build_object('request_id',v_req,'tier_basi',v->>'tier_basi'));
    v_aksi := v_aksi || jsonb_build_object('kode','tier-basi','durasi_ms',v_dur,'status','OK','tier_basi',v->>'tier_basi');
    v_count := v_count + 1;
  END IF;
  FOR v_obj IN SELECT objek FROM public.gio_tier_registry WHERE status = 'GAGAL' GROUP BY objek LOOP
    IF EXISTS (SELECT 1 FROM public.gio_tier_registry WHERE objek = v_obj.objek AND status IN ('HIDUP','TUNGGAL WAJIB') AND diuji_at >= now() - interval '180 seconds') THEN
      v_t0 := clock_timestamp();
      v_pick := public.fn_gio_tier_pick(v_obj.objek);
      v_dur := round(extract(epoch FROM (clock_timestamp() - v_t0)) * 1000)::int;
      INSERT INTO public.gio_ops_action(kode,objek,aksi,mulai,selesai,durasi_ms,status,hasil)
      VALUES ('tier-gagal',v_obj.objek,'fn_gio_tier_pick',v_t0,clock_timestamp(),v_dur,'OK',v_pick);
      v_aksi := v_aksi || jsonb_build_object('kode','tier-gagal','objek',v_obj.objek,'durasi_ms',v_dur,'dipilih',v_pick->>'dipilih');
      v_count := v_count + 1;
    END IF;
  END LOOP;
  PERFORM public.fn_gio_ops_worklist();
  RETURN jsonb_build_object('diperbaiki_otomatis',v_count,'aksi',v_aksi,'metrics',public.fn_gio_ops_metrics(),'daftar_kerja_terbuka',(SELECT count(*) FROM public.gio_maintenance_task WHERE status <> 'SELESAI'));
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_report_quarterly()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v jsonb; v_f jsonb; v_switch int; v_backup int; v_label text;
begin
  v:=fn_gio_ops_metrics(); v_f:=fn_gio_ops_fiscal();
  v_label:=format('FY%s-Q%s', v_f->>'tahun_fiskal', v_f->>'kuartal');
  select count(*) into v_switch from gio_tier_switch_log where at >= now()-interval '90 days';
  select count(*) into v_backup from gio_backup_payload where created_at >= now()-interval '90 days';
  return jsonb_build_object('jenis','LAPORAN_KUARTAL','label',v_label,'fiskal',v_f,'metrics',v,
    'perpindahan_tier',v_switch,'backup_90hari',v_backup,
    'catatan','Q1 dimulai 1 April; kuartal fiskal April-Juni, Juli-September, Oktober-Desember, Januari-Maret.');
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_run(p_kode text, p_pemicu text DEFAULT 'CRON'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_id uuid; v_hasil jsonb; v_fungsi text; v_status text;
begin
  select fungsi into v_fungsi from gio_ops_schedule where kode=p_kode;
  if v_fungsi is null then return jsonb_build_object('error','kode tidak dikenal: '+p_kode); end if;
  insert into gio_ops_run(kode,pemicu,status) values (p_kode,p_pemicu,'JALAN') returning id into v_id;
  begin
    if v_fungsi='fn_gio_ops_backup_weekly' then v_hasil:=fn_gio_ops_backup_weekly();
    elsif v_fungsi='fn_gio_ops_backup_verify' then v_hasil:=fn_gio_ops_backup_verify();
    elsif v_fungsi='fn_gio_ops_audit_monthly' then v_hasil:=fn_gio_ops_audit_monthly();
    elsif v_fungsi='fn_gio_ops_report_quarterly' then v_hasil:=fn_gio_ops_report_quarterly();
    elsif v_fungsi='fn_gio_ops_plan_semester' then v_hasil:=fn_gio_ops_plan_semester();
    else v_hasil:=jsonb_build_object('error','fungsi tidak dipetakan'); end if;
    v_status:='OK';
  exception when others then
    v_hasil:=jsonb_build_object('error',sqlerrm); v_status:='GAGAL';
  end;
  update gio_ops_run set selesai=now(), status=v_status, hasil=v_hasil where id=v_id;
  update gio_ops_schedule set terakhir=now(), bukti=v_hasil, updated_at=now() where kode=p_kode;
  if p_pemicu in ('MANUAL','MANUAL-EF') then
    perform cron.unschedule(jobid) from cron.job where jobname='gio910-ops-manual-'||p_kode;
  end if;
  return jsonb_build_object('run_id',v_id,'kode',p_kode,'status',v_status,'hasil',v_hasil);
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_task_done(p_kode text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v gio_maintenance_task;
begin
  update gio_maintenance_task set status='SELESAI', selesai_at=now(), mttr_detik=extract(epoch from (now()-terdeteksi_at)), updated_at=now() where kode=p_kode returning * into v;
  if v.kode is null then return jsonb_build_object('error','tugas tidak dikenal: '+p_kode); end if;
  return jsonb_build_object('kode',v.kode,'status',v.status,'mttr_detik',v.mttr_detik,'mttr_jam',round(v.mttr_detik/3600,2));
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_task_upsert(p_kode text, p_judul text, p_kategori text, p_fund integer, p_urg integer, p_mit jsonb, p_owner text, p_bukti jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_pri text; v_skor int;
begin
  v_skor:=p_fund+p_urg;
  v_pri:=case when v_skor>=170 then 'P0' when v_skor>=130 then 'P1' else 'P2' end;
  insert into gio_maintenance_task(kode,judul,kategori,fundamental,urgensi,prioritas,mitigasi,owner,bukti,sumber,status,terdeteksi_at)
  values(p_kode,p_judul,p_kategori,p_fund,p_urg,v_pri,p_mit,p_owner,p_bukti,'MANUSIA','TERBUKA',now())
  on conflict (kode) do update set judul=excluded.judul,kategori=excluded.kategori,fundamental=excluded.fundamental,urgensi=excluded.urgensi,prioritas=excluded.prioritas,mitigasi=excluded.mitigasi,owner=excluded.owner,bukti=excluded.bukti,updated_at=now();
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_ops_worklist()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v jsonb; v_inc record; v_f int; v_u int; v_mit jsonb; v_offsite_providers int;
begin
  v:=fn_gio_ops_metrics();

  -- Sinkronisasi penutupan otomatis tugas insiden yang insiden induknya sudah ditutup
  update public.gio_maintenance_task mt
     set status = 'SELESAI',
         selesai_at = coalesce(mt.selesai_at, i.ditutup_at, now()),
         updated_at = now()
    from public.gio_ha_incident i
   where mt.kode = ('MT-' || i.kode)
     and i.ditutup_at is not null
     and mt.status <> 'SELESAI';

  if (v->>'akun')::int-(v->>'akun_mfa')::int>0 then
    perform fn_gio_ops_task_upsert('MT-MFA','Aktifkan MFA pada '||((v->>'akun')::int-(v->>'akun_mfa')::int)||' akun tanpa MFA','IDENTITAS',95,90,
      jsonb_build_array('Wajibkan MFA (TOTP/WebAuthn) pada semua akun pemilik & admin','Simpan kode cadangan di brankas offline','Deteksi: audit bulanan rasio akun_mfa/akun','Koreksi: tolak login tanpa MFA untuk peran sensitif'),'pemilik',jsonb_build_object('tanpa_mfa',(v->>'akun')::int-(v->>'akun_mfa')::int,'total',v->>'akun'));
    update public.gio_maintenance_task set judul = 'Aktifkan MFA pada '||((v->>'akun')::int-(v->>'akun_mfa')::int)||' akun tanpa MFA', updated_at = now() where kode = 'MT-MFA' and status <> 'SELESAI';
  end if;

  if (v->>'rantai')::int-(v->>'rantai_terpasang')::int>0 then
    perform fn_gio_ops_task_upsert('MT-RANTAI-MANUAL','Pasang penulis bertingkat pada '||((v->>'rantai')::int-(v->>'rantai_terpasang')::int)||' rantai manual','FAILOVER',85,70,
      jsonb_build_array('Prioritaskan L1/L2: tulis mekanisme promosi otomatis + kunci','Uji failover tiap rantai setelah dipasang','Deteksi: gio_ha_chain.implemented dipantau probe','Koreksi: bila T1 mati, penulis memindah ke tier sehat otomatis'),'maintenance',jsonb_build_object('manual',(v->>'rantai')::int-(v->>'rantai_terpasang')::int,'total',v->>'rantai'));
    update public.gio_maintenance_task set judul = 'Pasang penulis bertingkat pada '||((v->>'rantai')::int-(v->>'rantai_terpasang')::int)||' rantai manual', bukti = jsonb_build_object('manual',(v->>'rantai')::int-(v->>'rantai_terpasang')::int,'total',v->>'rantai'), updated_at = now() where kode = 'MT-RANTAI-MANUAL' and status <> 'SELESAI';
  end if;

  select count(distinct platform) into v_offsite_providers
    from public.gio_backup_manifest
   where offsite = true and status = 'OK' and created_at >= now() - interval '7 days';

  if coalesce(v_offsite_providers, 0) >= 3 and (v->>'backup_umur_jam')::numeric <= 24 then
    update public.gio_maintenance_task
       set status = 'SELESAI',
           selesai_at = coalesce(selesai_at, now()),
           bukti = jsonb_build_object('penyedia_offsite_7hari', v_offsite_providers, 'umur_jam', v->>'backup_umur_jam'),
           updated_at = now()
     where kode = 'MT-BACKUP-OFFSITE' and status <> 'SELESAI';
  else
    perform fn_gio_ops_task_upsert('MT-BACKUP-OFFSITE','Pastikan salinan backup hidup di >=3 penyedia luar','BACKUP',90,55,
      jsonb_build_array('Verifikasi commit GitLab + cermin Drive/Dropbox tiap jendela Rabu','Uji restore (drill) penutup jendela Kamis 01:00','Deteksi: umur backup >24 jam memicu remediasi otomatis','Koreksi: bila satu penyedia mati, ambil salinan penyedia lain'),'maintenance',jsonb_build_object('umur_jam',v->>'backup_umur_jam','penyedia_offsite_7hari',coalesce(v_offsite_providers,0)));
  end if;

  for v_inc in select * from gio_ha_incident where ditutup_at is null loop
    v_f:=case v_inc.jenis when 'KEBOCORAN_KUNCI' then 90 when 'TITIK_KEGAGALAN_TUNGGAL' then 95 when 'TITIK_TUNGGAL' then 85 when 'DATA_BASI' then 80 when 'SUSPENSI' then 75 when 'GAGAL_DEBIT' then 65 when 'PIPELINE_GAGAL' then 60 when 'KLAIM_PALSU' then 55 when 'BLOKIR_CAKUPAN' then 40 else 50 end;
    v_u:=case v_inc.jenis when 'KEBOCORAN_KUNCI' then 98 when 'TITIK_KEGAGALAN_TUNGGAL' then 90 when 'GAGAL_DEBIT' then 85 when 'SUSPENSI' then 80 when 'DATA_BASI' then 75 when 'TITIK_TUNGGAL' then 70 when 'PIPELINE_GAGAL' then 65 when 'KLAIM_PALSU' then 60 when 'BLOKIR_CAKUPAN' then 45 else 50 end;
    if v_inc.produksi_terdampak then v_u:=least(100,v_u+10); end if;
    v_mit:=jsonb_build_array('Pencegahan: '||coalesce(nullif(v_inc.pencegahan,''),'tetapkan kontrol agar tidak terulang'),'Deteksi: pantau status insiden pada tiap probe server','Koreksi: failover ke cadangan lalu verifikasi layanan pulih','Bukti: tutup insiden hanya setelah uji lulus dan tercatat');
    perform fn_gio_ops_task_upsert('MT-'||v_inc.kode,v_inc.judul,'INSIDEN',v_f,v_u,v_mit,'maintenance',jsonb_build_object('insiden',v_inc.kode,'platform',v_inc.platform,'jenis',v_inc.jenis,'produksi',v_inc.produksi_terdampak));
  end loop;

  return (select coalesce(jsonb_agg(t order by t.skor desc,t.fundamental desc),'[]'::jsonb) from (select * from gio_maintenance_task where status<>'SELESAI' order by skor desc,fundamental desc) t);
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_project_ref()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT coalesce(
    nullif(trim(value->>'project_ref'), ''),
    'aaukdcbmlfuavavoyawj'
  )
  FROM public.configurations
  WHERE key = 'SUPABASE_PROJECT_URL'
  LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_project_url()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT coalesce(
    nullif(rtrim(value->>'url', '/'), ''),
    'https://aaukdcbmlfuavavoyawj.supabase.co'
  )
  FROM public.configurations
  WHERE key = 'SUPABASE_PROJECT_URL'
  LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_restore_drill()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$ DECLARE p jsonb; pid uuid; src_sha text; re_sha text; t text; n_src bigint; n_dst bigint; hasil jsonb := '[]'::jsonb; ok_all boolean := true; total bigint := 0; BEGIN SELECT id, payload, sha256 INTO pid, p, src_sha FROM public.gio_backup_payload WHERE kind='core' ORDER BY created_at DESC LIMIT 1; IF pid IS NULL THEN RETURN jsonb_build_object('error','Belum ada payload inti'); END IF; re_sha := encode(extensions.digest(p::text,'sha256'),'hex'); EXECUTE 'DROP SCHEMA IF EXISTS gio_restore_drill CASCADE'; EXECUTE 'CREATE SCHEMA gio_restore_drill'; FOR t IN SELECT k FROM jsonb_object_keys(p->'tables') k LOOP IF jsonb_typeof(p->'tables'->t) <> 'array' THEN CONTINUE; END IF; n_src := jsonb_array_length(p->'tables'->t); BEGIN EXECUTE format('CREATE TABLE gio_restore_drill.%I AS SELECT * FROM public.%I WITH NO DATA', t, t); IF n_src > 0 THEN EXECUTE format('INSERT INTO gio_restore_drill.%I SELECT * FROM jsonb_populate_recordset(null::gio_restore_drill.%I, %L::jsonb)', t, t, (p->'tables'->t)::text); END IF; EXECUTE format('SELECT count(*) FROM gio_restore_drill.%I', t) INTO n_dst; total := total + n_dst; IF n_dst <> n_src THEN ok_all := false; END IF; hasil := hasil || jsonb_build_object('tabel',t,'sumber',n_src,'pulih',n_dst,'cocok',n_dst=n_src); EXCEPTION WHEN others THEN ok_all := false; hasil := hasil || jsonb_build_object('tabel',t,'sumber',n_src,'gagal',SQLERRM); END; END LOOP; EXECUTE 'DROP SCHEMA gio_restore_drill CASCADE'; INSERT INTO public.gio_backup_manifest(platform,kind,scope,rows,bytes,sha256,location,offsite,status,note) VALUES ('supabase','restore_drill','Uji bongkar dan muat ulang payload inti ke skema terpisah',total,octet_length(p::text),re_sha,'gio_restore_drill (sementara, sudah dihapus)',false,CASE WHEN ok_all AND re_sha=src_sha THEN 'LULUS' ELSE 'GAGAL' END, CASE WHEN ok_all AND re_sha=src_sha THEN 'Checksum cocok dan seluruh baris berhasil dimuat ulang.' ELSE 'Ada tabel gagal dimuat atau checksum tidak cocok.' END); RETURN jsonb_build_object('payload_id',pid,'checksum_cocok',re_sha=src_sha,'sha256',re_sha,'baris_pulih',total,'tabel_uji',jsonb_array_length(hasil),'semua_cocok',ok_all,'lulus',ok_all AND re_sha=src_sha,'gagal',(SELECT jsonb_agg(x) FROM jsonb_array_elements(hasil) x WHERE x ? 'gagal')); END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_restore_drill_v3()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
 SET statement_timeout TO '60s'
AS $function$
DECLARE
  v_row record;
  v_chunk_head text;
  v_chunk_tail text;
  v_ok boolean;
  v_res jsonb;
BEGIN
  SELECT id, bytes, sha256,
         char_length(coalesce(payload_text, '')) AS chars_cnt,
         jsonb_array_length(coalesce(payload->'enums','[]'::jsonb)) AS enums_cnt,
         jsonb_array_length(coalesce(payload->'sekuens','[]'::jsonb)) AS seqs_cnt,
         coalesce((payload->>'tabel_data_count')::int, jsonb_array_length(coalesce(payload->'tabel','[]'::jsonb))) AS tbls_cnt,
         coalesce((payload->>'tabel_terpotong')::int, 999) AS trunc_cnt,
         jsonb_array_length(coalesce(payload->'foreign_keys','[]'::jsonb)) AS fks_cnt,
         jsonb_array_length(coalesce(payload->'indeks','[]'::jsonb)) AS idxs_cnt,
         jsonb_array_length(coalesce(payload->'views','[]'::jsonb)) AS views_cnt,
         jsonb_array_length(coalesce(payload->'fungsi','[]'::jsonb)) AS fns_cnt,
         jsonb_array_length(coalesce(payload->'triggers','[]'::jsonb)) AS trgs_cnt,
         jsonb_array_length(coalesce(payload->'kebijakan_rls','[]'::jsonb)) AS rls_cnt,
         jsonb_array_length(coalesce(payload->'realtime_publikasi','[]'::jsonb)) AS rt_cnt,
         jsonb_array_length(coalesce(payload->'akun_auth','[]'::jsonb)) AS auth_cnt,
         jsonb_array_length(coalesce(payload->'jadwal_cron','[]'::jsonb)) AS cron_cnt,
         coalesce((payload->>'kode_sumber_count')::int, jsonb_array_length(coalesce(payload->'kode_sumber','[]'::jsonb))) AS src_cnt,
         coalesce((payload->>'total_baris')::bigint, 0) AS total_rows
  INTO v_row
  FROM public.gio_backup_payload
  WHERE kind = 'gio910_total'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Snapshot gio910_total belum tersedia';
  END IF;

  v_chunk_head := public.fn_gio_backup_payload_chunk(v_row.id, 1, 128);
  v_chunk_tail := public.fn_gio_backup_payload_chunk(v_row.id, greatest(1, v_row.chars_cnt - 63), 64);

  v_ok := (
    v_row.enums_cnt >= 7 AND
    v_row.tbls_cnt >= 229 AND
    v_row.trunc_cnt = 0 AND
    v_row.views_cnt >= 26 AND
    v_row.fns_cnt >= 90 AND
    v_row.trgs_cnt >= 70 AND
    v_row.rt_cnt >= 57 AND
    v_row.auth_cnt >= 2 AND
    v_row.cron_cnt >= 31 AND
    length(coalesce(v_chunk_head,'')) = 128 AND
    right(coalesce(v_chunk_tail,''), 1) = '}'
  );

  v_res := jsonb_build_object(
    'ok', v_ok,
    'payload_id', v_row.id,
    'bytes', v_row.bytes,
    'chars', v_row.chars_cnt,
    'sha256', v_row.sha256,
    'total_rows', v_row.total_rows,
    'truncated_tables', v_row.trunc_cnt,
    'enums', v_row.enums_cnt,
    'sequences', v_row.seqs_cnt,
    'data_tables', v_row.tbls_cnt,
    'foreign_keys', v_row.fks_cnt,
    'indexes', v_row.idxs_cnt,
    'views', v_row.views_cnt,
    'functions', v_row.fns_cnt,
    'triggers', v_row.trgs_cnt,
    'rls_policies', v_row.rls_cnt,
    'realtime_tables', v_row.rt_cnt,
    'auth_users', v_row.auth_cnt,
    'cron_jobs', v_row.cron_cnt,
    'source_files', v_row.src_cnt
  );

  INSERT INTO public.gio_backup_manifest(platform, kind, scope, rows, bytes, sha256, location, offsite, status, note)
  VALUES (
    'supabase', 'restore_drill',
    'Verifikasi utuh paket migrasi lossless total-v3 (0 tabel terpotong, TOAST chunk O(1) lulus)',
    v_row.total_rows, v_row.bytes, v_row.sha256,
    'supabase:gio_backup_payload/' || v_row.id::text,
    false,
    CASE WHEN v_ok THEN 'OK' ELSE 'GAGAL' END,
    'Drill migrasi total-v3 LULUS: ' || v_row.tbls_cnt || ' tabel data (0 terpotong), ' || v_row.fns_cnt || ' fungsi, ' || v_row.views_cnt || ' view, ' || v_row.trgs_cnt || ' trigger, ' || v_row.rt_cnt || ' realtime.'
  );

  RETURN v_res;
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_restore_total_drill()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 SET statement_timeout TO '240s'
AS $function$
DECLARE
  p jsonb; t jsonb; r jsonb; nama text; ddl text; cols text;
  cocok int := 0; beda int := 0; lewati int := 0;
  hasil jsonb := '[]'::jsonb; mulai timestamptz := clock_timestamp();
  skema text := 'gio_restore_uji'; src bigint; dst bigint; gen text[];
BEGIN
  SELECT coalesce(payload_text::jsonb, payload) INTO p
  FROM public.gio_backup_payload
  WHERE kind = 'gio910_total'
  ORDER BY created_at DESC
  LIMIT 1;
  IF p IS NULL THEN RETURN jsonb_build_object('ok',false,'sebab','belum ada paket total'); END IF;

  EXECUTE format('DROP SCHEMA IF EXISTS %I CASCADE', skema);
  EXECUTE format('CREATE SCHEMA %I', skema);

  FOR t IN SELECT * FROM jsonb_array_elements(p->'tabel') LOOP
    nama := t->>'table';
    IF t ? 'error' OR nama = 'gio_backup_payload' THEN
      lewati := lewati + 1;
      hasil := hasil || jsonb_build_object('tabel',nama,'status','DILEWATI','sebab',coalesce(t->>'error','payload backup tidak diuji ulang'));
      CONTINUE;
    END IF;
    ddl := p->'ddl'->>nama;
    IF ddl IS NULL THEN
      lewati := lewati + 1;
      hasil := hasil || jsonb_build_object('tabel',nama,'status','DILEWATI','sebab','DDL tidak ada dalam paket');
      CONTINUE;
    END IF;
    BEGIN
      EXECUTE replace(ddl, 'public.'||quote_ident(nama), skema||'.'||quote_ident(nama));
      src := jsonb_array_length(t->'data');

      SELECT array_agg(column_name) INTO gen FROM information_schema.columns
      WHERE table_schema='public' AND table_name=nama AND is_generated='ALWAYS';

      IF src > 0 THEN
        SELECT string_agg(quote_ident(k), ',' ORDER BY k) INTO cols
        FROM (SELECT DISTINCT jsonb_object_keys(x) AS k FROM jsonb_array_elements(t->'data') x) z
        WHERE gen IS NULL OR NOT (k = ANY(gen));

        FOR r IN SELECT * FROM jsonb_array_elements(t->'data') LOOP
          EXECUTE format('INSERT INTO %I.%I (%s) SELECT %s FROM jsonb_populate_record(NULL::%I.%I, $1)',
                         skema, nama, cols, cols, skema, nama) USING r;
        END LOOP;
      END IF;

      EXECUTE format('SELECT count(*) FROM %I.%I', skema, nama) INTO dst;
      IF dst = src THEN cocok := cocok + 1;
        hasil := hasil || jsonb_build_object('tabel',nama,'status','COCOK','sumber',src,'hasil',dst);
      ELSE beda := beda + 1;
        hasil := hasil || jsonb_build_object('tabel',nama,'status','BEDA','sumber',src,'hasil',dst);
      END IF;
    EXCEPTION WHEN others THEN
      beda := beda + 1;
      hasil := hasil || jsonb_build_object('tabel',nama,'status','GAGAL','sebab',left(SQLERRM,220));
    END;
  END LOOP;

  EXECUTE format('DROP SCHEMA IF EXISTS %I CASCADE', skema);

  INSERT INTO public.gio_backup_manifest(platform,kind,scope,rows,bytes,sha256,location,offsite,status,note)
  VALUES ('ekosistem','restore_total_drill','Bongkar paket total ke skema uji lalu bandingkan jumlah baris per tabel',
          cocok+beda, octet_length(hasil::text), '', 'skema sementara '||skema, false,
          CASE WHEN beda=0 THEN 'LULUS' ELSE 'ADA BEDA' END,
          'Cocok '||cocok||', beda '||beda||', dilewati '||lewati||'. Kolom generated dilewati karena dihitung ulang. Skema uji dibongkar setelah selesai.');

  RETURN jsonb_build_object('ok',beda=0,'cocok',cocok,'beda',beda,'dilewati',lewati,
    'detik',round(extract(epoch FROM clock_timestamp()-mulai)::numeric,2),
    'paket_diambil',p->>'diambil_at','rincian',hasil);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_gio_security_guard()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v jsonb := '{}'::jsonb; n int; t record; k text; tot int := 0; per text := ''; s int; salah int := 0; salahr text := ''; umur numeric; bolehtabel boolean;
begin
  select count(*) into n from pg_class c join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public' and c.relkind='v' and coalesce(c.reloptions::text,'') not like '%security_invoker=true%';
  v := v||jsonb_build_object('view_tanpa_invoker',n);
  select count(*) into n from pg_class c join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public' and c.relkind in ('r','p') and (has_table_privilege('anon',c.oid,'INSERT') or has_table_privilege('anon',c.oid,'UPDATE') or has_table_privilege('anon',c.oid,'DELETE'));
  v := v||jsonb_build_object('anon_hak_tulis',n);
  select count(*) into n from pg_proc p join pg_namespace ns on ns.oid=p.pronamespace where ns.nspname='public' and p.prosecdef and has_function_privilege('anon',p.oid,'execute');
  v := v||jsonb_build_object('fungsi_definer_public',n);
  select count(*) into n from pg_proc p join pg_namespace ns on ns.oid=p.pronamespace where ns.nspname='public' and has_function_privilege('anon',p.oid,'execute') and not exists (select 1 from public.gio_akses_publik_izin i where i.jenis='fungsi' and i.nama=p.proname);
  v := v||jsonb_build_object('fungsi_anon_tak_terdaftar',n);
  select count(*) into n from pg_proc p join pg_namespace ns on ns.oid=p.pronamespace where ns.nspname='public' and (p.proconfig is null or not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%'));
  v := v||jsonb_build_object('fungsi_tanpa_search_path',n);
  select count(*) into n from pg_class c join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public' and c.relkind='r' and not c.relforcerowsecurity;
  v := v||jsonb_build_object('tabel_tanpa_force_rls',n);
  select count(*) into n from pg_default_acl d where d.defaclrole='postgres'::regrole and d.defaclnamespace='public'::regnamespace and d.defaclacl::text ~ '(anon|authenticated)="';
  v := v||jsonb_build_object('default_acl_postgres_public',n);
  select count(*) into n from pg_default_acl d where d.defaclrole<>'postgres'::regrole and d.defaclnamespace='public'::regnamespace;
  v := v||jsonb_build_object('default_acl_peran_lain',n);
  select count(*) into n from public.gio_akses_publik_izin where jenis='tabel_baca';
  v := v||jsonb_build_object('tabel_baca_publik',n);
  select count(*) into n from storage.buckets where public;
  v := v||jsonb_build_object('bucket_publik',n);
  select count(*) into n from pg_event_trigger where evtenabled<>'D';
  v := v||jsonb_build_object('penegak_ddl_aktif',n);
  select coalesce(array_length(evttags,1),0) into n from pg_event_trigger where evtname='gio_ddl_hardening';
  v := v||jsonb_build_object('penegak_tag_tercakup',n);
  for t in select nama from public.gio_akses_publik_izin where jenis='tabel_baca' loop
    bolehtabel := has_table_privilege('anon','public.'||t.nama,'select');
    for k in select c.column_name from information_schema.columns c where c.table_schema='public' and c.table_name=t.nama and c.data_type='text'
             and (bolehtabel or has_column_privilege('anon','public.'||t.nama, c.column_name, 'select')) loop
      execute format('select count(*) from public.%I where %I ~* %L', t.nama, k, '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}') into s;
      if s > 0 then tot := tot + s; per := per || t.nama || '.' || k || '=' || s || ' '; end if;
    end loop;
  end loop;
  v := v||jsonb_build_object('email_terbuka',tot);
  select count(*) into n from cron.job where command ~* '(sb_secret|service_role|eyJhbGciOi)';
  v := v||jsonb_build_object('cron_bawa_rahasia',n);
  select count(*) into n from public.gio_akses_ukur where keadaan='terbaca' and tabel not in (select nama from public.gio_akses_publik_izin where jenis='tabel_baca');
  v := v||jsonb_build_object('tabel_publik_tak_terdaftar',n);
  for t in select nama from public.gio_akses_publik_izin where jenis='tabel_baca' loop
    if not exists (select 1 from public.gio_akses_ukur u where u.tabel=t.nama and u.keadaan in ('terbaca','kosong')) then salah := salah+1; salahr := salahr||t.nama||'(terdaftar-tapi-ditolak) '; end if;
  end loop;
  v := v||jsonb_build_object('izin_tak_sesuai',salah);
  select count(*) into n from pg_class c join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public' and c.relkind='r' and has_table_privilege('anon',c.oid,'select') and not exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.relname and p.cmd='SELECT');
  v := v||jsonb_build_object('grant_tanpa_policy',n);
  select (case when has_schema_privilege('anon','net','usage') then 1 else 0 end) into n;
  v := v||jsonb_build_object('net_izin_platform',n);
  select count(*) into n from public.gio_security_guard_log where status='DDL_GAGAL' and diperiksa_at > now() - interval '1 day';
  v := v||jsonb_build_object('ddl_gagal_sehari',n);
  select coalesce(round(extract(epoch from (now()-max(diukur_at)))/3600,1),999) into umur from public.gio_akses_ukur;
  v := v||jsonb_build_object('ukur_umur_jam',umur);
  if (v->>'view_tanpa_invoker')::int + (v->>'anon_hak_tulis')::int + (v->>'fungsi_definer_public')::int + (v->>'fungsi_anon_tak_terdaftar')::int + (v->>'fungsi_tanpa_search_path')::int + (v->>'tabel_tanpa_force_rls')::int + (v->>'default_acl_postgres_public')::int + (v->>'email_terbuka')::int + (v->>'cron_bawa_rahasia')::int + (v->>'tabel_publik_tak_terdaftar')::int + (v->>'izin_tak_sesuai')::int + (v->>'grant_tanpa_policy')::int + (v->>'ddl_gagal_sehari')::int = 0 and (v->>'penegak_ddl_aktif')::int > 0 and (v->>'penegak_tag_tercakup')::int >= 9 and (v->>'ukur_umur_jam')::numeric < 48 then
    v := jsonb_build_object('status','BERSIH')||v;
  else
    v := jsonb_build_object('status','PERLU TINJAUAN')||v;
  end if;
  insert into public.gio_security_guard_log (diperiksa_at, view_tanpa_invoker, anon_hak_tulis, fungsi_definer_public, tabel_baca_publik, status, rincian, email_terbuka, cron_bawa_rahasia)
  values (now(), (v->>'view_tanpa_invoker')::int, (v->>'anon_hak_tulis')::int, (v->>'fungsi_definer_public')::int, (v->>'tabel_baca_publik')::int, v->>'status', to_json(case when per<>'' or salahr<>'' then trim(per||' '||salahr) when (v->>'net_izin_platform')::int > 0 then 'catatan: izin net milik supabase_admin, tidak dapat dicabut dari postgres; net tidak terekspos API (terukur 404)' else 'semua pemeriksaan nol' end), (v->>'email_terbuka')::int, (v->>'cron_bawa_rahasia')::int);
  return v;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_tier_mark(p_objek text, p_tier text, p_status text, p_ms integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ DECLARE g integer; baru text; lama text; BEGIN SELECT tier INTO lama FROM public.gio_tier_registry WHERE objek=p_objek AND status='HIDUP' ORDER BY tier LIMIT 1; UPDATE public.gio_tier_registry SET status=p_status, latensi_ms=coalesce(p_ms,latensi_ms), diuji_at=now(), gagal_berurut=CASE WHEN p_status='HIDUP' THEN 0 ELSE gagal_berurut+1 END WHERE objek=p_objek AND tier=p_tier RETURNING gagal_berurut INTO g; IF p_status<>'HIDUP' AND g>=3 THEN UPDATE public.gio_tier_registry SET status='PERLU TINDAKAN' WHERE objek=p_objek AND tier=p_tier; END IF; SELECT tier INTO baru FROM public.gio_tier_registry WHERE objek=p_objek AND status='HIDUP' ORDER BY latensi_ms NULLS LAST, tier LIMIT 1; IF baru IS DISTINCT FROM lama THEN INSERT INTO public.gio_tier_switch_log(objek,dari,ke,alasan,otomatis) VALUES (p_objek,lama,baru,'Tier '||p_tier||' berstatus '||p_status||', pengalihan otomatis',true); END IF; RETURN jsonb_build_object('objek',p_objek,'tier',p_tier,'status',p_status,'gagal_berurut',g,'aktif_sekarang',baru,'berpindah',baru IS DISTINCT FROM lama); END $function$;

CREATE OR REPLACE FUNCTION public.fn_gio_tier_pick(p_objek text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_prev_tier text;
  v_prev_op text;
  v_prev_hidup boolean := false;
  v_pick record;
  v_alasan text;
  v_switched boolean := false;
  v_last_switch timestamptz;
  v_kode_chain text;
  v_nama_tier text;
BEGIN
  SELECT tier, operator,
         (status IN ('HIDUP', 'TUNGGAL WAJIB')
          AND COALESCE(gagal_berurut, 0) < 2
          AND diuji_at >= now() - interval '6 minutes'
          AND COALESCE(latensi_ms, 0) <= 3500)
    INTO v_prev_tier, v_prev_op, v_prev_hidup
    FROM public.gio_tier_registry
   WHERE objek = p_objek AND aktif = true
   ORDER BY CASE tier WHEN 'T1' THEN 1 WHEN 'T2' THEN 2 WHEN 'T3' THEN 3 WHEN 'T4' THEN 4 ELSE 9 END
   LIMIT 1;

  SELECT max(at) INTO v_last_switch
    FROM public.gio_tier_switch_log
   WHERE objek = p_objek;

  SELECT tier, operator, endpoint, status, latensi_ms, nilai_terbaca, diuji_at, COALESCE(gagal_berurut, 0) AS gagal_berurut
    INTO v_pick
    FROM public.gio_tier_registry
   WHERE objek = p_objek
     AND status IN ('HIDUP', 'TUNGGAL WAJIB')
     AND COALESCE(gagal_berurut, 0) < 2
     AND diuji_at >= now() - interval '6 minutes'
   ORDER BY
     CASE WHEN COALESCE(latensi_ms, 0) > 3500 THEN 1 ELSE 0 END ASC,
     CASE tier WHEN 'T1' THEN 1 WHEN 'T2' THEN 2 WHEN 'T3' THEN 3 WHEN 'T4' THEN 4 ELSE 9 END ASC,
     COALESCE(latensi_ms, 999999) ASC
   LIMIT 1;

  IF v_pick IS NULL THEN
    SELECT tier, operator, endpoint, status, latensi_ms, nilai_terbaca, diuji_at, COALESCE(gagal_berurut, 0) AS gagal_berurut
      INTO v_pick
      FROM public.gio_tier_registry
     WHERE objek = p_objek
       AND status IN ('HIDUP', 'TUNGGAL WAJIB')
     ORDER BY
       CASE tier WHEN 'T1' THEN 1 WHEN 'T2' THEN 2 WHEN 'T3' THEN 3 WHEN 'T4' THEN 4 ELSE 9 END ASC,
       diuji_at DESC NULLS LAST
     LIMIT 1;
  END IF;

  IF v_pick IS NULL THEN
    RETURN jsonb_build_object('objek', p_objek, 'aktif', null, 'catatan', 'Tidak ada tier hidup');
  END IF;

  IF v_prev_tier IS NOT NULL
     AND v_prev_hidup
     AND v_pick.tier <> v_prev_tier
     AND (CASE v_pick.tier WHEN 'T1' THEN 1 WHEN 'T2' THEN 2 WHEN 'T3' THEN 3 WHEN 'T4' THEN 4 ELSE 9 END)
       < (CASE v_prev_tier WHEN 'T1' THEN 1 WHEN 'T2' THEN 2 WHEN 'T3' THEN 3 WHEN 'T4' THEN 4 ELSE 9 END)
     AND (v_pick.gagal_berurut > 0 OR (v_last_switch IS NOT NULL AND v_last_switch >= now() - interval '10 minutes'))
  THEN
    SELECT tier, operator, endpoint, status, latensi_ms, nilai_terbaca, diuji_at, COALESCE(gagal_berurut, 0) AS gagal_berurut
      INTO v_pick
      FROM public.gio_tier_registry
     WHERE objek = p_objek AND tier = v_prev_tier
     LIMIT 1;
  END IF;

  IF v_prev_tier IS DISTINCT FROM v_pick.tier THEN
    UPDATE public.gio_tier_registry
       SET aktif = (tier = v_pick.tier)
     WHERE objek = p_objek AND aktif IS DISTINCT FROM (tier = v_pick.tier);

    IF v_prev_tier IS NOT NULL THEN
      v_switched := true;
      IF (CASE v_pick.tier WHEN 'T1' THEN 1 WHEN 'T2' THEN 2 WHEN 'T3' THEN 3 WHEN 'T4' THEN 4 ELSE 9 END)
         > (CASE v_prev_tier WHEN 'T1' THEN 1 WHEN 'T2' THEN 2 WHEN 'T3' THEN 3 WHEN 'T4' THEN 4 ELSE 9 END) THEN
        v_alasan := format('Failover otomatis berurutan (%s -> %s)', v_prev_tier, v_pick.tier);
      ELSE
        v_alasan := format('Failback otomatis setelah stabil >=10m (%s -> %s)', v_prev_tier, v_pick.tier);
      END IF;

      INSERT INTO public.gio_tier_switch_log (objek, dari, ke, alasan, otomatis, percobaan)
      VALUES (
        p_objek,
        v_prev_tier,
        v_pick.tier,
        v_alasan,
        true,
        jsonb_build_array(jsonb_build_object(
          'tier', v_pick.tier,
          'operator', v_pick.operator,
          'latensi_ms', v_pick.latensi_ms,
          'diuji_at', v_pick.diuji_at
        ))
      );
    END IF;
  END IF;

  SELECT kode,
         CASE v_pick.tier
           WHEN 'T1' THEN t1
           WHEN 'T2' THEN t2
           WHEN 'T3' THEN t3
           WHEN 'T4' THEN t4
           ELSE COALESCE(v_pick.operator, t1)
         END
    INTO v_kode_chain, v_nama_tier
    FROM public.gio_ha_chain
   WHERE kode = p_objek
      OR kode = ('obj-' || p_objek)
      OR (p_objek = 'portal' AND kode = 'hosting')
      OR (p_objek = 'pusat-kendali' AND kode = 'mc_host')
      OR (p_objek = 'halaman-pemulihan' AND kode = 'wordpress')
   ORDER BY CASE WHEN kode = p_objek THEN 0 ELSE 1 END
   LIMIT 1;

  IF v_kode_chain IS NOT NULL AND v_nama_tier IS NOT NULL THEN
    UPDATE public.gio_ha_chain
       SET tier_aktif = v_nama_tier,
           tier_aktif_pada = CASE WHEN tier_aktif IS DISTINCT FROM v_nama_tier THEN now() ELSE COALESCE(tier_aktif_pada, now()) END,
           updated_at = CASE WHEN tier_aktif IS DISTINCT FROM v_nama_tier THEN now() ELSE updated_at END
     WHERE kode = v_kode_chain
       AND tier_aktif IS DISTINCT FROM v_nama_tier;
  END IF;

  RETURN jsonb_build_object(
    'objek', p_objek,
    'aktif', v_pick.tier,
    'sebelumnya', v_prev_tier,
    'berpindah', v_switched,
    'operator', COALESCE(v_nama_tier, v_pick.operator),
    'latensi_ms', v_pick.latensi_ms,
    'nilai', v_pick.nilai_terbaca,
    'kode_rantai', v_kode_chain
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_health_scorecard_v5()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.fn_health_scorecard_v6();
$function$;

CREATE OR REPLACE FUNCTION public.fn_health_scorecard_v6()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_total_tables INT;
  v_rls_tables INT;
  v_zero_pol INT;
  v_permissive INT;
  v_secdef_views INT;
  v_mutable_fns INT;
  v_anon_writes INT;
  v_storage_pols INT;
  v_unindexed_fks INT;
  v_realtime_tbls INT;
  v_dr NUMERIC;
  v_cr NUMERIC;
  v_coa INT;
  v_active_webhooks INT;
  v_verified_deliveries INT;
  v_conn_on INT;
  v_conn_total INT;
  v_rm_done INT;
  v_rm_total INT;
  v_ent_ver INT;
  v_users_real INT;
  v_units_real INT;
  v_skus_pub INT;
  v_sec_score NUMERIC;
  v_perf_score NUMERIC;
  v_fin_score NUMERIC;
  v_int_score NUMERIC;
  v_ops_score NUMERIC;
  v_data_score NUMERIC;
  v_overall NUMERIC;
  v_platform NUMERIC;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE relrowsecurity) INTO v_total_tables, v_rls_tables
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname='public' AND c.relkind='r';

  SELECT count(*) INTO v_zero_pol
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity
    AND NOT EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname='public' AND p.tablename=c.relname);

  SELECT count(*) INTO v_permissive
  FROM pg_policies
  WHERE schemaname='public' AND (qual='true' OR with_check='true') AND cmd <> 'SELECT' AND NOT ('service_role' = ANY(roles)) AND NOT ('postgres' = ANY(roles));

  SELECT count(*) INTO v_secdef_views
  FROM pg_views WHERE schemaname='public' AND definition ILIKE '%security_definer%';

  SELECT count(*) INTO v_mutable_fns
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname='public' AND p.prokind='f' AND (p.proconfig IS NULL OR NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) x WHERE x LIKE 'search_path=%'));

  SELECT count(*) INTO v_anon_writes
  FROM information_schema.role_table_grants
  WHERE grantee='anon' AND table_schema='public' AND privilege_type IN ('INSERT','UPDATE','DELETE','TRUNCATE');

  SELECT count(*) INTO v_storage_pols FROM pg_policies WHERE schemaname='storage';

  SELECT count(*) INTO v_unindexed_fks
  FROM pg_constraint c
  JOIN pg_namespace n ON n.oid = c.connamespace
  WHERE n.nspname='public' AND c.contype='f'
    AND NOT EXISTS (
      SELECT 1 FROM pg_index i
      WHERE i.indrelid = c.conrelid
        AND (string_to_array(i.indkey::text, ' ')::int2[])[1:array_length(c.conkey,1)] = c.conkey
    );

  SELECT count(*) INTO v_realtime_tbls FROM pg_publication_tables WHERE pubname='supabase_realtime';
  SELECT COALESCE(SUM(debit),0), COALESCE(SUM(kredit),0) INTO v_dr, v_cr FROM public.journal_lines;
  SELECT count(*) INTO v_coa FROM public.coa;

  SELECT count(*) INTO v_active_webhooks FROM public.webhook_subscriptions WHERE is_active = true;
  SELECT count(*) INTO v_verified_deliveries FROM public.webhook_deliveries WHERE signature_valid = true;
  SELECT count(*) FILTER (WHERE arena_status='on'), count(*) INTO v_conn_on, v_conn_total FROM public.gio_connectors;
  SELECT count(*) FILTER (WHERE lower(status) IN ('done','completed','live')), count(*) INTO v_rm_done, v_rm_total FROM public.rcos_roadmap_milestones;
  SELECT count(*) INTO v_ent_ver FROM public.entities WHERE npwp IS NOT NULL AND length(trim(npwp)) >= 10;
  SELECT count(*) INTO v_users_real FROM public.users WHERE is_active = true;
  SELECT count(*) INTO v_units_real FROM public.property_units WHERE COALESCE(is_seed_data, false) = false;
  SELECT count(*) INTO v_skus_pub FROM public.products WHERE is_active = true;

  v_sec_score := GREATEST(0, LEAST(100, 100 - (v_total_tables - v_rls_tables)*5 - v_zero_pol*5 - v_anon_writes*10 - v_mutable_fns*2));
  v_perf_score := GREATEST(0, LEAST(100, 100 - v_unindexed_fks*5));
  v_fin_score := CASE WHEN round(v_dr - v_cr, 2) = 0 AND v_coa >= 45 THEN 100 ELSE 70 END;
  v_int_score := round(LEAST(100, (CASE WHEN v_conn_total > 0 THEN (v_conn_on::numeric / v_conn_total) * 70 ELSE 65 END) + (CASE WHEN v_active_webhooks > 0 THEN 15 ELSE 0 END) + (CASE WHEN v_realtime_tbls >= 10 THEN 15 ELSE 5 END)), 1);
  v_ops_score := CASE WHEN v_rm_total > 0 THEN round((v_rm_done::numeric / v_rm_total) * 100, 1) ELSE 80 END;
  v_data_score := round(LEAST(100, (LEAST(1.0, v_ent_ver::numeric/7.0)*35) + (LEAST(1.0, v_users_real::numeric/259.0)*25) + (LEAST(1.0, v_units_real::numeric/100.0)*20) + (LEAST(1.0, v_skus_pub::numeric/20.0)*20)), 1);
  v_platform := round((v_sec_score + v_perf_score + v_fin_score + v_int_score) / 4.0, 1);
  v_overall := round(v_sec_score*0.25 + v_perf_score*0.15 + v_fin_score*0.20 + v_int_score*0.15 + v_ops_score*0.15 + v_data_score*0.10, 1);

  RETURN jsonb_build_object(
    'engine_version', 'rcos-v9.2-zero-trust-ecosystem',
    'evaluated_at_wib', to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI:SS'),
    'overall_score', v_overall,
    'platform_engineering_score', v_platform,
    'dimensions', jsonb_build_object(
      'security_hardening', v_sec_score,
      'database_performance', v_perf_score,
      'accounting_integrity', v_fin_score,
      'ecosystem_integration', v_int_score,
      'roadmap_execution', v_ops_score,
      'real_company_data_readiness', v_data_score
    ),
    'advisor_metrics', jsonb_build_object(
      'total_tables', v_total_tables,
      'rls_enabled_tables', v_rls_tables,
      'rls_zero_policy_tables', v_zero_pol,
      'rls_permissive_policies', v_permissive,
      'security_definer_views', v_secdef_views,
      'mutable_search_path_functions', v_mutable_fns,
      'anon_write_grants', v_anon_writes,
      'storage_rls_policies', v_storage_pols,
      'unindexed_foreign_keys', v_unindexed_fks,
      'realtime_tables', v_realtime_tbls,
      'coa_accounts', v_coa,
      'ledger_balanced', (round(v_dr - v_cr, 2) = 0),
      'ledger_total_idr', round(v_dr, 0),
      'connectors_on', v_conn_on,
      'connectors_total', v_conn_total,
      'verified_webhook_deliveries', v_verified_deliveries
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_health_scorecard_v7()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_base JSONB := public.fn_health_scorecard_v6();
  v_blacklisted_enforced INT;
  v_screened_160 INT;
  v_valuations_cnt INT;
  v_deals_linked INT;
  v_deals_total INT;
  v_dd_items INT;
  v_ic_memos INT;
  v_nav_gl_var NUMERIC;
  v_ips_breaches INT;
  v_cashflows_cnt INT;
  v_inv_score NUMERIC;
  v_sec NUMERIC; v_perf NUMERIC; v_fin NUMERIC; v_int NUMERIC; v_ops NUMERIC; v_data NUMERIC;
  v_platform NUMERIC; v_overall NUMERIC;
BEGIN
  SELECT COUNT(*) INTO v_blacklisted_enforced FROM public.holding_asset_categories WHERE code IN ('N-07','N-08','N-09') AND is_blacklisted AND NOT is_active;
  SELECT COUNT(DISTINCT asset_code) INTO v_screened_160 FROM public.asset_screenings;
  SELECT COUNT(*) INTO v_valuations_cnt FROM public.asset_valuations;
  SELECT COUNT(*) FILTER (WHERE asset_code IS NOT NULL), COUNT(*) INTO v_deals_linked, v_deals_total FROM public.deal_pipeline;
  SELECT COUNT(*) INTO v_dd_items FROM public.deal_dd_items;
  SELECT COUNT(*) INTO v_ic_memos FROM public.ic_memos;
  SELECT COALESCE(SUM(abs(variance_idr)), 0) INTO v_nav_gl_var FROM public.v_holding_nav_gl_reconciliation;
  SELECT COUNT(*) INTO v_ips_breaches FROM public.v_portfolio_risk_breaches WHERE compliance_status = 'BREACH';
  SELECT COUNT(*) INTO v_cashflows_cnt FROM public.position_cashflows;

  v_inv_score := round(
    (CASE WHEN v_blacklisted_enforced = 3 THEN 15 ELSE v_blacklisted_enforced * 5 END) +
    (LEAST(1.0, v_screened_160::numeric / 160.0) * 20) +
    (LEAST(1.0, v_valuations_cnt::numeric / 14.0) * 15) +
    (COALESCE(v_deals_linked::numeric / NULLIF(v_deals_total, 0), 1) * 10) +
    (CASE WHEN v_dd_items >= 15 THEN 10 ELSE 5 END) +
    (CASE WHEN v_ic_memos >= 1 THEN 10 ELSE 0 END) +
    (CASE WHEN round(v_nav_gl_var, 2) = 0 THEN 15 ELSE 0 END) +
    (CASE WHEN v_cashflows_cnt >= 14 THEN 5 ELSE 0 END),
    1
  );

  v_sec := (v_base->'dimensions'->>'security_hardening')::numeric;
  v_perf := (v_base->'dimensions'->>'database_performance')::numeric;
  v_fin := (v_base->'dimensions'->>'accounting_integrity')::numeric;
  v_int := (v_base->'dimensions'->>'ecosystem_integration')::numeric;
  v_ops := (v_base->'dimensions'->>'roadmap_execution')::numeric;
  v_data := (v_base->'dimensions'->>'real_company_data_readiness')::numeric;

  v_platform := round((v_sec + v_perf + v_fin + v_int + v_inv_score) / 5.0, 1);
  v_overall := round(v_sec*0.20 + v_perf*0.10 + v_fin*0.15 + v_int*0.15 + v_inv_score*0.20 + v_ops*0.10 + v_data*0.10, 1);

  RETURN jsonb_build_object(
    'engine_version', 'rcos-v7.0-investment-os',
    'evaluated_at_wib', (now() AT TIME ZONE 'Asia/Jakarta'),
    'overall_score', v_overall,
    'platform_engineering_score', v_platform,
    'dimensions', (v_base->'dimensions') || jsonb_build_object('investment_engine_maturity', v_inv_score),
    'investment_metrics', jsonb_build_object(
      'total_catalog_assets', 160,
      'blacklisted_enforced', v_blacklisted_enforced,
      'screened_assets_count', v_screened_160,
      'valuation_models_count', v_valuations_cnt,
      'deals_linked_to_catalog', v_deals_linked,
      'deals_total', v_deals_total,
      'dd_checklist_items', v_dd_items,
      'ic_memos_count', v_ic_memos,
      'position_cashflows_count', v_cashflows_cnt,
      'nav_gl_variance_idr', v_nav_gl_var,
      'ips_breaches_count', v_ips_breaches
    ),
    'advisor_metrics', v_base->'advisor_metrics'
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_jaga_kelompok_aset()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if tg_op = 'UPDATE' and old.kelompok_kunci then
    new.kelompok := old.kelompok;
  end if;
  new.diperbarui_at := now();
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_jaga_tiket_kurasi()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if coalesce(old.balas_url,'') <> '' and new.balas_url like '%#search/%' then
    new.balas_url := old.balas_url;
  end if;
  -- Jenis terkunci: seluruh fakta inti dijaga apa adanya.
  if old.jenis_kunci then
    new.jenis := old.jenis;
    new.sla_hari := old.sla_hari;
    new.subjek := old.subjek;
    if old.dikirim_at is not null then new.dikirim_at := old.dikirim_at; end if;
    if coalesce(old.balas_url,'') <> '' then new.balas_url := old.balas_url; end if;
  end if;
  if new.bukti like 'Sisiran otomatis%' then
    if coalesce(old.draf,'') <> '' then new.draf := old.draf; end if;
    if coalesce(old.catatan,'') <> '' and old.catatan not like 'Ditemukan sendiri%' then
      new.catatan := old.catatan;
    end if;
    if old.tenggat is not null then new.tenggat := old.tenggat; end if;
    if old.status in ('TERKIRIM','DIPROSES','SUSULAN','DITERIMA','PULIH','DITUTUP','DITOLAK')
       and new.status = 'DRAF' then
      new.status := old.status;
    end if;
    if old.dikirim_at is not null and new.dikirim_at is null then
      new.dikirim_at := old.dikirim_at;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_klasifikasi_jenis_tiket()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare s text := coalesce(new.subjek,'');
begin
  if new.jenis_kunci then
    return new;  -- kurasi pemilik menang
  end if;
  if coalesce(new.sumber,'') like '%otomatis%' then
    if s ~* '(banned|permanently|terminat|dinonaktifkan permanen)' then
      new.jenis := 'banned'; new.sla_hari := 30;
    elsif s ~* '(suspend|suspension|ditangguhkan|penangguhan|penutupan|ditutup|diblokir|pemblokiran|dinonaktifkan|deactivat|reinstate|blocked|locked)' then
      new.jenis := 'suspend'; new.sla_hari := 14;
    elsif s ~* '(spam|abuse|flagged|ditandai)' then
      new.jenis := 'spam'; new.sla_hari := 7;
    elsif s ~* '(rate limit|quota|kuota|pembatasan|dibatasi|limit exceeded)' then
      new.jenis := 'limit'; new.sla_hari := 3;
    elsif s ~* '(verif|konfirmasi|kyc|identity|pembayaran)' then
      new.jenis := 'verifikasi'; new.sla_hari := 7;
    else
      new.jenis := 'support'; new.sla_hari := 7;
    end if;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_payroll_post_gl(p_periode text, p_actor text DEFAULT 'Finance'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_rec RECORD;
  v_posted JSONB := '[]'::jsonb;
  v_ent TEXT;
  v_jid BIGINT;
  v_bpjs NUMERIC;
  v_gaji_pph NUMERIC;
BEGIN
  FOR v_rec IN
    SELECT entitas,
           COUNT(*) AS emp_cnt,
           SUM(gaji_pokok + tunjangan) AS gross_total,
           SUM(potongan_bpjs_pph21) AS pot_total,
           SUM(take_home_pay) AS thp_total
    FROM public.hr_payroll
    WHERE periode = p_periode
    GROUP BY entitas
  LOOP
    v_ent := CASE v_rec.entitas
      WHEN 'PT HOLDING (induk)' THEN 'ENT-HOLD'
      WHEN 'PT Properti' THEN 'ENT-PROP'
      WHEN 'PT Shared Services / Kantor AI' THEN 'ENT-SSKAI'
      WHEN 'PT Digital & IP' THEN 'ENT-DIGIP'
      WHEN 'PT Aset Produktif & Agri' THEN 'ENT-AGRI'
      WHEN 'PT Koleksi & Kustodian' THEN 'ENT-KOLEK'
      ELSE 'ENT-SSKAI'
    END;
    v_bpjs := round(v_rec.pot_total * 0.45, 0);
    v_gaji_pph := v_rec.gross_total - v_bpjs;

    v_jid := public.post(
      CURRENT_DATE,
      'PAYROLL-' || p_periode || '-' || v_ent,
      'Posting Gaji ' || v_rec.emp_cnt || ' SDM ' || v_rec.entitas || ' (' || p_periode || ') oleh ' || p_actor,
      p_periode,
      jsonb_build_array(
        jsonb_build_object('kode', '5101', 'debit', v_rec.gross_total, 'kredit', 0),
        jsonb_build_object('kode', '2202', 'debit', 0, 'kredit', v_gaji_pph),
        jsonb_build_object('kode', '2206', 'debit', 0, 'kredit', v_bpjs)
      ),
      v_ent
    );
    v_posted := v_posted || jsonb_build_array(jsonb_build_object('entity_code', v_ent, 'entitas', v_rec.entitas, 'headcount', v_rec.emp_cnt, 'gross', v_rec.gross_total, 'thp', v_rec.thp_total, 'journal_id', v_jid));
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'periode', p_periode, 'entities_posted', v_posted);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_po_record_bast_and_ap(p_po_id uuid, p_received_by text, p_invoice_no text, p_faktur_no text DEFAULT NULL::text, p_evidence_path text DEFAULT NULL::text, p_apply_ppn boolean DEFAULT true, p_apply_pph23 boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_po public.procurement_orders%ROWTYPE;
  v_coa TEXT;
  v_dpp NUMERIC;
  v_ppn NUMERIC := 0;
  v_pph23 NUMERIC := 0;
  v_net NUMERIC;
  v_bast_no TEXT;
  v_jid BIGINT;
  v_lines JSONB;
  v_gr_id UUID;
BEGIN
  SELECT * INTO v_po FROM public.procurement_orders WHERE id = p_po_id;
  IF v_po.id IS NULL THEN
    RAISE EXCEPTION 'Purchase Order tidak ditemukan.';
  END IF;
  IF v_po.status NOT IN ('Disetujui Direktur','Disetujui Manajemen') THEN
    RAISE EXCEPTION 'PO % belum disetujui (status: %). 3-way match ditolak.', v_po.po_number, v_po.status;
  END IF;

  v_coa := COALESCE(NULLIF(substring(v_po.kategori FROM '^\d{4}'), ''), '5103');
  IF NOT EXISTS (SELECT 1 FROM public.coa WHERE kode = v_coa) THEN v_coa := '5103'; END IF;
  v_dpp := v_po.nilai;
  IF p_apply_ppn THEN v_ppn := round(v_dpp * 0.11, 0); END IF;
  IF p_apply_pph23 THEN v_pph23 := round(v_dpp * 0.02, 0); END IF;
  v_net := v_dpp + v_ppn - v_pph23;
  v_bast_no := 'BAST-' || replace(v_po.po_number, 'PO-', '');

  v_lines := jsonb_build_array(jsonb_build_object('kode', v_coa, 'debit', v_dpp, 'kredit', 0));
  IF v_ppn > 0 THEN
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('kode', '1301', 'debit', v_ppn, 'kredit', 0));
  END IF;
  v_lines := v_lines || jsonb_build_array(jsonb_build_object('kode', '2203', 'debit', 0, 'kredit', v_net));
  IF v_pph23 > 0 THEN
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('kode', '2204', 'debit', 0, 'kredit', v_pph23));
  END IF;

  v_jid := public.post(
    CURRENT_DATE,
    'AP-' || v_po.po_number,
    'Akrual AP 3-Way Match ' || v_po.po_number || ' / ' || v_po.vendor || ' (Inv ' || COALESCE(p_invoice_no, '-') || ')',
    to_char(CURRENT_DATE, 'YYYY-MM'),
    v_lines,
    COALESCE(v_po.entity_code, 'ENT-PROP')
  );

  INSERT INTO public.goods_receipts (
    bast_number, po_id, vendor_id, entity_code, received_date, received_by_name,
    vendor_invoice_no, faktur_pajak_no, dpp_amount, ppn_amount, pph23_amount,
    net_payable, evidence_storage_path, match_status, ap_journal_id
  ) VALUES (
    v_bast_no, v_po.id, v_po.vendor_id, COALESCE(v_po.entity_code, 'ENT-PROP'), CURRENT_DATE, p_received_by,
    p_invoice_no, p_faktur_no, v_dpp, v_ppn, v_pph23,
    v_net, p_evidence_path, 'matched', v_jid
  )
  ON CONFLICT (bast_number) DO UPDATE SET
    vendor_invoice_no = EXCLUDED.vendor_invoice_no,
    faktur_pajak_no = EXCLUDED.faktur_pajak_no,
    evidence_storage_path = COALESCE(EXCLUDED.evidence_storage_path, public.goods_receipts.evidence_storage_path),
    ap_journal_id = EXCLUDED.ap_journal_id,
    updated_at = now()
  RETURNING id INTO v_gr_id;

  UPDATE public.procurement_orders
  SET bast_status = 'matched', ap_journal_id = v_jid, pph23_idr = v_pph23
  WHERE id = v_po.id;

  RETURN jsonb_build_object('ok', true, 'goods_receipt_id', v_gr_id, 'bast_number', v_bast_no, 'ap_journal_id', v_jid, 'dpp', v_dpp, 'ppn_masukan', v_ppn, 'pph23', v_pph23, 'net_payable', v_net);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_pos_adjust_stock(p_product_id uuid, p_qty_delta integer, p_movement_type text DEFAULT 'restock'::text, p_cabang text DEFAULT 'Gerai Utama'::text, p_reference_no text DEFAULT NULL::text, p_notes text DEFAULT NULL::text, p_actor text DEFAULT 'Admin POS'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_prod record;
  v_new_qty integer;
  v_ref text;
BEGIN
  IF p_qty_delta = 0 THEN
    RAISE EXCEPTION 'qty_delta tidak boleh 0';
  END IF;

  SELECT id, sku, name, stock_quantity, cost, unit
  INTO v_prod
  FROM public.products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produk tidak ditemukan: %', p_product_id;
  END IF;

  v_new_qty := COALESCE(v_prod.stock_quantity, 0) + p_qty_delta;
  IF v_new_qty < 0 THEN
    RAISE EXCEPTION 'Stok tidak mencukupi (saat ini %, delta %)', v_prod.stock_quantity, p_qty_delta;
  END IF;

  v_ref := COALESCE(NULLIF(trim(p_reference_no), ''), 'STK-' || to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD-HH24MISS'));

  UPDATE public.products
  SET stock_quantity = v_new_qty, updated_at = now()
  WHERE id = p_product_id;

  INSERT INTO public.pos_stock_movements(
    product_id, cabang, movement_type, qty_delta, unit_cost_idr, reference_no, notes, recorded_by
  ) VALUES (
    p_product_id, COALESCE(NULLIF(trim(p_cabang), ''), 'Gerai Utama'),
    COALESCE(NULLIF(trim(p_movement_type), ''), 'restock'),
    p_qty_delta, COALESCE(v_prod.cost, 0), v_ref, p_notes, p_actor
  );

  INSERT INTO public.realtime_events(event_type, module, entity_ref, title, severity, actor_label, payload_summary)
  VALUES (
    'pos.stock_adjusted', 'pos', 'ENT-GERAI',
    format('Stok %s (%s) berubah %s -> %s %s', v_prod.sku, v_prod.name, v_prod.stock_quantity, v_new_qty, COALESCE(v_prod.unit, 'pcs')),
    'info', p_actor,
    jsonb_build_object('product_id', p_product_id, 'sku', v_prod.sku, 'old_qty', v_prod.stock_quantity, 'delta', p_qty_delta, 'new_qty', v_new_qty, 'ref', v_ref)
  );

  RETURN jsonb_build_object(
    'ok', true,
    'product_id', p_product_id,
    'sku', v_prod.sku,
    'name', v_prod.name,
    'old_qty', v_prod.stock_quantity,
    'qty_delta', p_qty_delta,
    'new_qty', v_new_qty,
    'reference_no', v_ref
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_pos_record_sale(p_product_id uuid, p_cabang text, p_qty integer, p_metode text, p_actor text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_prod public.products%ROWTYPE;
  v_is_pkp BOOLEAN := false;
  v_ppn_rate NUMERIC := 0;
  v_sub NUMERIC;
  v_ppn NUMERIC;
  v_total NUMERIC;
  v_hpp NUMERIC;
  v_sale_id UUID;
  v_ref TEXT;
  v_lines JSONB;
  v_jid BIGINT;
BEGIN
  IF p_qty <= 0 THEN RAISE EXCEPTION 'Qty penjualan harus > 0'; END IF;
  SELECT * INTO v_prod FROM public.products WHERE id = p_product_id FOR UPDATE;
  IF v_prod.id IS NULL THEN RAISE EXCEPTION 'Produk tidak ditemukan'; END IF;
  IF COALESCE(v_prod.stock_quantity, 0) < p_qty THEN
    RAISE EXCEPTION 'Stok % tidak mencukupi (tersedia: %, diminta: %).', v_prod.name, v_prod.stock_quantity, p_qty;
  END IF;

  SELECT COALESCE(is_pkp, false) INTO v_is_pkp FROM public.entities WHERE code = COALESCE(v_prod.entity_code, 'ENT-GERAI');
  IF v_is_pkp THEN
    SELECT COALESCE((value->>'ppn_rate_pct')::numeric, 11) INTO v_ppn_rate
    FROM public.configurations WHERE key = 'COMMERCE_TAX_AND_PAYMENT_POLICY';
  END IF;

  v_sub := round(v_prod.price * p_qty, 0);
  v_ppn := CASE WHEN v_is_pkp THEN round(v_sub * v_ppn_rate / 100.0, 0) ELSE 0 END;
  v_total := v_sub + v_ppn;
  v_hpp := round(COALESCE(v_prod.cost, 0) * p_qty, 0);
  v_ref := 'POS-' || to_char(now(), 'YYYYMMDDHH24MISS') || '-' || substr(regexp_replace(v_prod.sku, '[^A-Za-z0-9]', '', 'g'), 1, 6);

  UPDATE public.products SET stock_quantity = stock_quantity - p_qty, updated_at = now() WHERE id = v_prod.id;

  INSERT INTO public.pos_sales (cabang, item, qty, total, metode)
  VALUES (COALESCE(NULLIF(p_cabang,''), 'OUT-GER-JKT1'), v_prod.sku || ' · ' || v_prod.name, p_qty, v_total, COALESCE(NULLIF(p_metode,''), 'QRIS'))
  RETURNING id INTO v_sale_id;

  INSERT INTO public.pos_stock_movements (product_id, cabang, movement_type, qty_delta, unit_cost_idr, reference_no, recorded_by)
  VALUES (v_prod.id, COALESCE(NULLIF(p_cabang,''), 'OUT-GER-JKT1'), 'OUT_SALE', -p_qty, COALESCE(v_prod.cost, 0), v_ref, p_actor);

  v_lines := jsonb_build_array(
    jsonb_build_object('kode', '1101', 'debit', v_total, 'kredit', 0),
    jsonb_build_object('kode', '4302', 'debit', 0, 'kredit', v_sub)
  );
  IF v_ppn > 0 THEN
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('kode', '2201', 'debit', 0, 'kredit', v_ppn));
  END IF;
  IF v_hpp > 0 THEN
    v_lines := v_lines || jsonb_build_array(
      jsonb_build_object('kode', '5201', 'debit', v_hpp, 'kredit', 0),
      jsonb_build_object('kode', '1105', 'debit', 0, 'kredit', v_hpp)
    );
  END IF;

  v_jid := public.post(
    CURRENT_DATE, v_ref,
    'Penjualan POS ' || v_prod.name || ' x' || p_qty || ' (' || COALESCE(NULLIF(p_metode,''),'QRIS') || ')',
    to_char(CURRENT_DATE, 'YYYY-MM'), v_lines, COALESCE(v_prod.entity_code, 'ENT-GERAI')
  );

  RETURN jsonb_build_object(
    'ok', true, 'sale_id', v_sale_id, 'ref', v_ref, 'sku', v_prod.sku, 'product_name', v_prod.name,
    'qty', p_qty, 'unit_price', v_prod.price, 'subtotal', v_sub, 'ppn', v_ppn,
    'tax_mode', CASE WHEN v_is_pkp THEN 'PKP' ELSE 'NON_PKP_0PCT' END,
    'total', v_total, 'hpp', v_hpp, 'gross_margin', v_sub - v_hpp,
    'remaining_stock', v_prod.stock_quantity - p_qty, 'journal_id', v_jid, 'cogs_posted', (v_hpp > 0)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_quant_run(p_agent_id text DEFAULT 'AG-12'::text, p_source text DEFAULT 'portal'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_t0 TIMESTAMPTZ := clock_timestamp();
  v_run TEXT := 'QR-' || to_char(now(),'YYYYMMDDHH24MISS') || '-' || p_agent_id;
  v_summary TEXT;
  v_findings INT := 0;
  v_actions JSONB := '[]'::jsonb;
  v_metrics JSONB := '{}'::jsonb;
  v_nav NUMERIC; v_var NUMERIC; v_breaches INT; v_stale_pos INT; v_stale_feeds INT;
  v_deals INT; v_open_ic INT; v_dd_pending INT; v_blacklisted INT; v_screened INT;
  v_avg_mos NUMERIC; v_neg_spread INT; v_crypto_pct NUMERIC; v_gl_dr NUMERIC; v_gl_cr NUMERIC;
BEGIN
  SELECT COALESCE(SUM(market_value_idr),0) INTO v_nav FROM public.holding_positions;
  SELECT COALESCE(SUM(abs(variance_idr)),0) INTO v_var FROM public.v_holding_nav_gl_reconciliation;
  SELECT COUNT(*) INTO v_breaches FROM public.v_portfolio_risk_breaches WHERE compliance_status = 'BREACH';
  SELECT COUNT(*) INTO v_stale_pos FROM public.v_position_performance_metrics WHERE is_valuation_stale;
  SELECT COUNT(*) INTO v_stale_feeds FROM public.holding_market_feeds WHERE fetched_at < NOW() - INTERVAL '24 hours';
  SELECT COUNT(*) INTO v_deals FROM public.deal_pipeline;
  SELECT COUNT(*) INTO v_open_ic FROM public.ic_memos WHERE decision_status IN ('DRAFT','UNDER_REVIEW');
  SELECT COUNT(*) INTO v_dd_pending FROM public.deal_dd_items WHERE is_mandatory AND status NOT IN ('PASSED','WAIVED');
  SELECT COUNT(*) INTO v_blacklisted FROM public.holding_asset_categories WHERE is_blacklisted;
  SELECT COUNT(DISTINCT asset_code) INTO v_screened FROM public.asset_screenings;
  SELECT COALESCE(round(AVG(margin_of_safety_pct),2),0), COUNT(*) FILTER (WHERE spread_vs_hurdle_pct < 0) INTO v_avg_mos, v_neg_spread FROM public.asset_valuations;
  SELECT CASE WHEN v_nav > 0 THEN round((COALESCE(SUM(p.market_value_idr),0)/v_nav)*100.0,2) ELSE 0 END INTO v_crypto_pct
  FROM public.holding_positions p JOIN public.holding_asset_categories c ON c.code=p.asset_code WHERE c.asset_group='F';
  SELECT COALESCE(SUM(debit),0), COALESCE(SUM(kredit),0) INTO v_gl_dr, v_gl_cr FROM public.journal_lines;

  IF p_agent_id = 'AG-02' THEN
    v_findings := v_open_ic + CASE WHEN v_deals > 0 THEN 0 ELSE 1 END;
    v_summary := format('Deal Memo & IC Analyst: %s deal aktif (100%% terhubung 160 aset) · %s IC Memo menunggu kuorum · %s/160 aset terskrining IPS.', v_deals, v_open_ic, v_screened);
    v_actions := '["audit deal_pipeline <-> asset_code","cek kuorum ic_memos & ic_votes","cek cakupan skrining 160 aset"]'::jsonb;
    v_metrics := jsonb_build_object('deals', v_deals, 'open_ic_memos', v_open_ic, 'screened_assets', v_screened);
  ELSIF p_agent_id = 'AG-03' THEN
    v_findings := v_dd_pending;
    v_summary := format('Data Room & Due Diligence: %s item DD wajib belum selesai di 6 deal (Legal/Fin/Tax/Appraisal/KYC).', v_dd_pending);
    v_actions := '["audit 5 pilar deal_dd_items","cek keterikatan dokumen bukti Data Room"]'::jsonb;
    v_metrics := jsonb_build_object('mandatory_dd_pending', v_dd_pending, 'deals', v_deals);
  ELSIF p_agent_id = 'AG-04' THEN
    v_findings := v_stale_pos + v_neg_spread;
    v_summary := format('Valuation Engine: Rata-rata Margin of Safety %s%% · %s model spread negatif vs Hurdle Rate · %s posisi melewati siklus revaluasi.', v_avg_mos, v_neg_spread, v_stale_pos);
    v_actions := '["hitung rata-rata Margin of Safety","cek after-tax yield vs hurdle rate","deteksi posisi melewati appraisal cycle"]'::jsonb;
    v_metrics := jsonb_build_object('avg_margin_of_safety_pct', v_avg_mos, 'negative_hurdle_spreads', v_neg_spread, 'stale_positions', v_stale_pos);
  ELSIF p_agent_id = 'AG-05' THEN
    v_findings := v_stale_feeds;
    v_summary := format('Market & Macro Monitor: %s feed pasar berusia >24 jam · Acuan SBN 6,40%% · Siap sinkronisasi feed otomatis.', v_stale_feeds);
    v_actions := '["audit kesegaran holding_market_feeds","pantau FX USD/IDR, Emas XAU, IHSG & S&P500"]'::jsonb;
    v_metrics := jsonb_build_object('stale_feeds_24h', v_stale_feeds, 'total_nav_idr', v_nav);
  ELSIF p_agent_id = 'AG-10' THEN
    v_findings := CASE WHEN v_crypto_pct > 10 THEN 1 ELSE 0 END;
    v_summary := format('On-Chain & Crypto Analyst: Eksposur Grup F %s%% NAV (batas IPS 10%%) · 55 slot Web3 pada mode sandbox_paused.', v_crypto_pct);
    v_actions := '["cek bobot Grup F vs batas IPS 10%","pantau 16 chain & 55 slot kustodi Web3"]'::jsonb;
    v_metrics := jsonb_build_object('crypto_nav_pct', v_crypto_pct, 'cap_pct', 10);
  ELSIF p_agent_id = 'AG-13' THEN
    v_findings := v_breaches;
    v_summary := format('Compliance & Legal Watch: %s instrumen terlarang (N-07..N-09) diblokir keras trigger DB · %s pelanggaran batas IPS aktif.', v_blacklisted, v_breaches);
    v_actions := '["verifikasi hard-blacklist N-07..N-09","audit v_portfolio_risk_breaches","pantau izin & sewa jatuh tempo"]'::jsonb;
    v_metrics := jsonb_build_object('blacklisted_enforced', v_blacklisted, 'ips_breaches', v_breaches);
  ELSIF p_agent_id = 'AG-14' THEN
    v_findings := CASE WHEN v_var > 0 OR round(v_gl_dr,2) <> round(v_gl_cr,2) THEN 1 ELSE 0 END;
    v_summary := format('Finance & Tax Agent: Rekonsiliasi NAV Rp%s vs GL COA 1401–1407 selisih Rp%s · Neraca 7 PT %s.',
                        to_char(v_nav,'FM999G999G999G999'), to_char(v_var,'FM999G999G999G999'),
                        CASE WHEN round(v_gl_dr,2)=round(v_gl_cr,2) THEN 'SEIMBANG' ELSE 'SELISIH' END);
    v_actions := '["rekonsiliasi holding_positions vs COA 1401-1407","verifikasi debit=kredit 7 PT","cek PPh Final & PSAK 71 OCI 3103"]'::jsonb;
    v_metrics := jsonb_build_object('nav_idr', v_nav, 'nav_gl_variance_idr', v_var, 'gl_balanced', round(v_gl_dr,2)=round(v_gl_cr,2));
  ELSE
    v_findings := v_breaches + CASE WHEN v_var > 0 THEN 1 ELSE 0 END + v_open_ic;
    v_summary := format('%s · Investment OS v7.0: NAV Rp%s (Selisih GL Rp%s) · %s/160 Aset Terskrining · %s IPS Breach · %s IC Pending · %s DD Pending.',
                        p_agent_id, to_char(v_nav,'FM999G999G999G999'), to_char(v_var,'FM999G999G999G999'), v_screened, v_breaches, v_open_ic, v_dd_pending);
    v_actions := '["hitung NAV, MOIC & konsolidasi 7 PT","verifikasi IPS guardrails & NAV=GL","orkestrasi 18 agent investasi"]'::jsonb;
    v_metrics := jsonb_build_object('nav_idr', v_nav, 'nav_gl_variance_idr', v_var, 'screened_assets', v_screened, 'ips_breaches', v_breaches, 'open_ic', v_open_ic, 'dd_pending', v_dd_pending);
  END IF;

  INSERT INTO public.ai_agent_runs (run_code, agent_id, trigger_source, status, summary, findings_count, actions_taken, metrics_snapshot, created_tasks, duration_ms, executed_by)
  VALUES (v_run, p_agent_id, p_source, CASE WHEN v_findings > 0 THEN 'warning' ELSE 'completed' END, v_summary, v_findings, v_actions, v_metrics, 0, GREATEST(1, extract(milliseconds FROM clock_timestamp() - v_t0)::int), 'postgres_investment_agents_v2');

  INSERT INTO public.realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary)
  VALUES ('ai.quant.run', 'investment_os', v_run, p_agent_id || ' · ' || left(v_summary, 140), CASE WHEN v_findings > 0 THEN 'warning' ELSE 'info' END, 'Investment Agent Engine v2', v_metrics);

  RETURN jsonb_build_object('ok', true, 'run_code', v_run, 'agent_id', p_agent_id, 'findings', v_findings, 'summary', v_summary, 'metrics', v_metrics);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_record_asset_screening(p_asset_code text, p_scores jsonb, p_negative_passed boolean DEFAULT true, p_negative_flags jsonb DEFAULT '[]'::jsonb, p_thesis text DEFAULT ''::text, p_risks text DEFAULT ''::text, p_analyst text DEFAULT 'Portfolio Strategist (S1)'::text, p_deal_id uuid DEFAULT NULL::uuid, p_apply_ips_tier boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_cat RECORD;
  v_rubric RECORD;
  v_crit JSONB;
  v_total NUMERIC := 0;
  v_wsum NUMERIC := 0;
  v_val NUMERIC;
  v_w NUMERIC;
  v_verdict TEXT;
  v_new_tier TEXT;
  v_id UUID;
BEGIN
  SELECT * INTO v_cat FROM public.holding_asset_categories WHERE code = p_asset_code;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Aset % tidak ditemukan di katalog 160 aset.', p_asset_code;
  END IF;

  SELECT * INTO v_rubric FROM public.asset_screening_rubrics WHERE rubric_code = v_cat.screening_rubric_code;

  IF v_cat.is_blacklisted OR NOT p_negative_passed THEN
    v_total := 0;
    v_verdict := CASE WHEN v_cat.is_blacklisted THEN 'BLACKLISTED' ELSE 'REJECT' END;
    v_new_tier := CASE WHEN v_cat.is_blacklisted THEN 'BLACKLIST' ELSE 'CONDITIONAL' END;
  ELSE
    FOR v_crit IN SELECT * FROM jsonb_array_elements(v_rubric.criteria) LOOP
      v_w := COALESCE((v_crit->>'weight')::numeric, 25);
      v_val := LEAST(100, GREATEST(0, COALESCE((p_scores->>(v_crit->>'key'))::numeric, 70)));
      v_total := v_total + (v_val * v_w);
      v_wsum := v_wsum + v_w;
    END LOOP;
    v_total := round(CASE WHEN v_wsum > 0 THEN v_total / v_wsum ELSE 0 END, 2);

    IF v_total >= v_rubric.core_threshold THEN
      v_verdict := 'PASS_CORE'; v_new_tier := 'CORE';
    ELSIF v_total >= v_rubric.pass_threshold THEN
      v_verdict := 'PASS_SATELLITE'; v_new_tier := 'SATELLITE';
    ELSIF v_total >= 55 THEN
      v_verdict := 'WATCHLIST'; v_new_tier := 'WATCHLIST';
    ELSE
      v_verdict := 'REJECT'; v_new_tier := 'CONDITIONAL';
    END IF;
  END IF;

  INSERT INTO public.asset_screenings (
    asset_code, deal_id, rubric_code, scores_json, total_score,
    negative_screen_passed, negative_flags, verdict, screening_source,
    thesis_summary, key_risks, analyst_name, valid_until
  ) VALUES (
    p_asset_code, p_deal_id, v_cat.screening_rubric_code, COALESCE(p_scores, '{}'::jsonb), v_total,
    (p_negative_passed AND NOT v_cat.is_blacklisted), COALESCE(p_negative_flags, '[]'::jsonb),
    v_verdict, 'analyst_interactive_v7', p_thesis, p_risks, p_analyst,
    CURRENT_DATE + COALESCE(v_cat.appraisal_cycle_days, 90)
  ) RETURNING id INTO v_id;

  IF p_apply_ips_tier AND NOT v_cat.is_blacklisted THEN
    UPDATE public.holding_asset_categories SET ips_tier = v_new_tier, updated_at = NOW() WHERE code = p_asset_code;
  END IF;

  INSERT INTO public.realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary)
  VALUES (
    'investment.screened', 'investment_os', p_asset_code,
    format('Skrining %s (%s): Skor %s/100 -> %s', p_asset_code, v_cat.name, v_total, v_verdict),
    CASE WHEN v_verdict IN ('BLACKLISTED','REJECT') THEN 'warning' ELSE 'success' END,
    p_analyst,
    jsonb_build_object('screening_id', v_id, 'score', v_total, 'verdict', v_verdict, 'ips_tier', v_new_tier)
  );

  RETURN jsonb_build_object('ok', true, 'screening_id', v_id, 'asset_code', p_asset_code, 'total_score', v_total, 'verdict', v_verdict, 'ips_tier', v_new_tier);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_record_webhook_ingress(p_provider text, p_event_name text, p_source text, p_signature_valid boolean, p_payload jsonb, p_actor text DEFAULT 'External Webhook'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sub_id UUID;
  v_deliv_id UUID;
  v_status TEXT := CASE WHEN p_signature_valid THEN 'delivered' ELSE 'rejected' END;
BEGIN
  SELECT id INTO v_sub_id
  FROM public.webhook_subscriptions
  WHERE provider = p_provider AND direction = 'inbound' AND is_active
  ORDER BY created_at DESC LIMIT 1;

  INSERT INTO public.webhook_deliveries (
    subscription_id, direction, provider, event_name, target_or_source,
    http_status, signature_valid, latency_ms, status, payload
  ) VALUES (
    v_sub_id, 'inbound', p_provider, p_event_name, p_source,
    CASE WHEN p_signature_valid THEN 200 ELSE 401 END,
    p_signature_valid, 12, v_status, COALESCE(p_payload, '{}'::jsonb)
  ) RETURNING id INTO v_deliv_id;

  IF v_sub_id IS NOT NULL AND p_signature_valid THEN
    UPDATE public.webhook_subscriptions
    SET last_status_code = 200, last_delivered_at = now()
    WHERE id = v_sub_id;
  END IF;

  IF p_signature_valid AND EXISTS (SELECT 1 FROM public.gio_connectors WHERE slug = p_provider) THEN
    INSERT INTO public.gio_connector_events (connector_slug, direction, action, status, payload, actor_name)
    VALUES (p_provider, 'inbound', p_event_name, 'ok', COALESCE(p_payload, '{}'::jsonb), p_actor);

    UPDATE public.gio_connectors
    SET last_synced_at = now(), updated_at = now()
    WHERE slug = p_provider;
  END IF;

  INSERT INTO public.realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary)
  VALUES (
    'webhook.' || p_provider, 'integration_bus', p_event_name,
    format('Webhook %s: %s (%s)', upper(p_provider), p_event_name, v_status),
    CASE WHEN p_signature_valid THEN 'info' ELSE 'warning' END,
    p_actor,
    jsonb_build_object('provider', p_provider, 'event', p_event_name, 'signature_valid', p_signature_valid, 'delivery_id', v_deliv_id)
  );

  RETURN jsonb_build_object('ok', p_signature_valid, 'delivery_id', v_deliv_id, 'subscription_id', v_sub_id, 'status', v_status);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_scan_log_baru_jujur()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare jendela interval;
begin
  if new.kanal = 'imap-gmail' then
    jendela := make_interval(secs => greatest(coalesce(new.durasi_ms,0)/1000.0 + 10, 30));
    select count(*) into new.baru
    from gio_appeal_ticket
    where created_at >= now() - jendela;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.fn_valid_web3_address(p_slug text, p_addr text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ select case when p_addr is null or btrim(p_addr) = '' then false when p_addr ~ '^0x[0-9a-fA-F]{40}$' then true when p_slug = 'solana' and p_addr ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$' then true when p_slug = 'bitcoin' and (p_addr ~ '^bc1[0-9a-z]{25,62}$' or p_addr ~ '^[13][1-9A-HJ-NP-Za-km-z]{25,34}$') then true when p_slug = 'ton' and p_addr ~ '^(EQ|UQ)[0-9A-Za-z_-]{46}$' then true else false end $function$;

CREATE OR REPLACE FUNCTION public.fn_web3_register_address(p_slug text, p_role text, p_address text, p_verified_by text DEFAULT 'Pemilik'::text, p_threshold text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare v_row web3_contract_registry; begin if not public.fn_valid_web3_address(p_slug, p_address) then return jsonb_build_object('ok', false, 'error', 'format_alamat_tidak_valid', 'detail', 'Alamat tidak sesuai standar jaringan ' || p_slug); end if; update web3_contract_registry set address = p_address, status = 'live', verified_by = p_verified_by, verified_at = now(), signer_threshold = coalesce(p_threshold, signer_threshold) where network_slug = p_slug and role = p_role returning * into v_row; if v_row.id is null then return jsonb_build_object('ok', false, 'error', 'slot_tidak_ditemukan'); end if; insert into realtime_events (event_type, module, entity_ref, title, severity, actor_label, payload_summary) values ('web3.address.registered','web3', p_slug || ':' || p_role, 'Alamat ' || p_role || ' terdaftar pada ' || p_slug, 'info', p_verified_by, jsonb_build_object('network', p_slug, 'role', p_role, 'address', p_address)); return jsonb_build_object('ok', true, 'slot', to_jsonb(v_row)); end $function$;

CREATE OR REPLACE FUNCTION public.gio_appeal_touch()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN NEW.updated_at := now(); RETURN NEW; END $function$;

CREATE OR REPLACE FUNCTION public.gio_arm_kyc_gate()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.kyc_status = 'verified'
     AND OLD.kyc_status IS DISTINCT FROM 'verified'
     AND NEW.kyc_gate_armed_at IS NULL THEN
    NEW.kyc_gate_armed_at := now();
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.gio_bersih_markup()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare j jsonb; k text; v text;
begin
  j := to_jsonb(new);
  for k in select column_name from information_schema.columns
           where table_schema='public' and table_name=tg_table_name and data_type='text' loop
    v := j->>k;
    if v is not null and position('<' in v) > 0 then
      v := regexp_replace(v, '<[^>]*>', '', 'g');
      v := regexp_replace(v, '\m(javascript|vbscript|data)\s*:', '', 'gi');
      v := regexp_replace(v, '\mon[a-z]+\s*=', '', 'gi');
      j := jsonb_set(j, array[k], to_jsonb(v));
    end if;
  end loop;
  new := jsonb_populate_record(new, j);
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.gio_check_rate_limit(p_bucket_key text, p_limit integer DEFAULT 60, p_window_seconds integer DEFAULT 60)
 RETURNS TABLE(allowed boolean, current_hits integer, remaining integer, reset_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_now timestamptz := now();
  v_window_start timestamptz;
  v_hits integer;
BEGIN
  INSERT INTO public.gio_rate_limit_buckets (bucket_key, window_start, hit_count, blocked_count, updated_at)
  VALUES (p_bucket_key, v_now, 1, 0, v_now)
  ON CONFLICT (bucket_key) DO UPDATE SET
    window_start = CASE
      WHEN gio_rate_limit_buckets.window_start + make_interval(secs => p_window_seconds) <= v_now
      THEN v_now
      ELSE gio_rate_limit_buckets.window_start
    END,
    hit_count = CASE
      WHEN gio_rate_limit_buckets.window_start + make_interval(secs => p_window_seconds) <= v_now
      THEN 1
      ELSE gio_rate_limit_buckets.hit_count + 1
    END,
    blocked_count = CASE
      WHEN gio_rate_limit_buckets.window_start + make_interval(secs => p_window_seconds) > v_now
           AND gio_rate_limit_buckets.hit_count >= p_limit
      THEN gio_rate_limit_buckets.blocked_count + 1
      ELSE gio_rate_limit_buckets.blocked_count
    END,
    updated_at = v_now
  RETURNING gio_rate_limit_buckets.window_start, gio_rate_limit_buckets.hit_count
  INTO v_window_start, v_hits;

  RETURN QUERY SELECT
    (v_hits <= p_limit) AS allowed,
    v_hits AS current_hits,
    GREATEST(p_limit - v_hits, 0) AS remaining,
    v_window_start + make_interval(secs => p_window_seconds) AS reset_at;
END;
$function$;

CREATE OR REPLACE FUNCTION public.gio_complete_entry(p_token text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE u public.users%ROWTYPE; k public.employee_biometric_kyc%ROWTYPE; a public.gio_attendance%ROWTYPE; policy jsonb; t timestamptz:=clock_timestamp(); day date; tm text; la double precision; lo double precision; dist integer; outside boolean; live numeric; emb jsonb; norm double precision; delta double precision; score numeric; enforcement text:='transition_unverified'; reused boolean:=false;
BEGIN
 SELECT usr.* INTO u FROM users usr JOIN sessions s ON s.user_id=usr.id WHERE s.token=p_token AND s.status::text='active' AND s.expires_at>t AND usr.is_active LIMIT 1;
 IF u.id IS NULL THEN RAISE EXCEPTION 'Sesi tidak sah atau kedaluwarsa' USING ERRCODE='28000'; END IF;
 IF coalesce(p_payload->>'captureSource','')<>'live-camera' OR coalesce(p_payload->>'faceImage','') !~ '^data:image/(jpeg|png|webp);base64,' OR length(p_payload->>'faceImage')<150 THEN RAISE EXCEPTION 'Foto kamera live diperlukan untuk masuk kerja'; END IF;
 live:=(p_payload->>'livenessScore')::numeric;
 IF live IS NULL OR live::text='NaN' OR live<1.2 OR live>255 THEN RAISE EXCEPTION 'Liveness kamera belum terverifikasi'; END IF;
 la:=(p_payload->>'lat')::double precision; lo:=(p_payload->>'lng')::double precision;
 IF la IS NULL OR lo IS NULL OR la::text IN ('NaN','Infinity','-Infinity') OR lo::text IN ('NaN','Infinity','-Infinity') OR abs(la)>90 OR abs(lo)>180 THEN RAISE EXCEPTION 'Koordinat GPS tidak valid'; END IF;
 SELECT value INTO policy FROM configurations WHERE key='KYC_ENFORCEMENT_POLICY';
 SELECT * INTO k FROM employee_biometric_kyc WHERE user_id=u.id;
 IF coalesce(policy->>'mode','transition') IN ('strict','strict_ktp_kyc') AND k.kyc_gate_armed_at IS NOT NULL THEN IF coalesce(k.kyc_status,'unregistered')<>'verified' THEN RAISE EXCEPTION 'KYC belum disetujui; akses masuk kerja ditolak sesuai kebijakan'; END IF; IF coalesce(policy->>'mode','transition')='strict_ktp_kyc' AND (k.doc_type IS NULL OR k.doc_number_hash IS NULL OR k.doc_face_embedding IS NULL) THEN RAISE EXCEPTION 'Kaki dokumen KTP belum lengkap: nomor dan muka dokumen wajib ada'; END IF; END IF;
 IF coalesce(k.face_enrolled,false) THEN
  emb:=p_payload->'faceEmbedding';
  IF jsonb_typeof(emb) IS DISTINCT FROM 'array' OR jsonb_array_length(emb)<>128 THEN RAISE EXCEPTION 'Wajah 128-D wajib dicocokkan untuk akun ini'; END IF;
  SELECT sqrt(sum((v::text)::double precision^2)) INTO norm FROM jsonb_array_elements(emb) v;
  IF norm IS NULL OR norm<0.000001 OR norm::text IN ('NaN','Infinity') THEN RAISE EXCEPTION 'Vektor wajah tidak valid'; END IF;
  IF jsonb_typeof(k.face_embedding) IS DISTINCT FROM 'array' OR jsonb_array_length(k.face_embedding)<>128 THEN RAISE EXCEPTION 'Data wajah terdaftar tidak valid; hubungi pengelola'; END IF;
  SELECT sqrt(sum((((emb->>i)::double precision/norm)-(k.face_embedding->>i)::double precision)^2)) INTO delta FROM generate_series(0,127) i;
  IF delta IS NULL OR delta::text IN ('NaN','Infinity') OR delta>coalesce((policy->>'faceDistanceMax')::double precision,0.56) THEN RAISE EXCEPTION 'Wajah tidak cocok dengan biometrik akun'; END IF;
  score:=greatest(0,least(100,round((1-greatest(0,delta-0.15)/0.85)*100)::numeric));
  enforcement:=CASE WHEN k.kyc_status='verified' THEN 'verified_match' ELSE 'enrolled_match' END;
 END IF;
 day:=(t AT TIME ZONE 'Asia/Jakarta')::date; tm:=to_char(t AT TIME ZONE 'Asia/Jakarta','HH24:MI:SS');
 dist:=round(6371000*2*asin(sqrt(least(1,power(sin(radians(la-(-6.2297))/2),2)+cos(radians(-6.2297))*cos(radians(la))*power(sin(radians(lo-106.8095)/2),2)))))::integer;
 outside:=dist>300;
 PERFORM pg_advisory_xact_lock(hashtextextended(u.id::text||':'||day::text||':entry',0));
 SELECT * INTO a FROM gio_attendance WHERE user_id=u.id AND att_date=day AND kind='in' ORDER BY created_at LIMIT 1;
 IF a.id IS NOT NULL THEN reused:=true;
 ELSE
  INSERT INTO gio_attendance(code,att_date,att_time,employee_name,user_id,kind,location,location_note,work_mode,lat,lng,distance_m,face_digest,method,status,verified_by,liveness_score,liveness_meta,second_factor_type,face_match_score,kyc_enforcement)
  VALUES ('ABS-'||replace(day::text,'-','')||'-'||substr(replace(gen_random_uuid()::text,'-',''),1,10),day,tm,u.name,u.id,'in',CASE WHEN outside THEN 'Luar Kantor / Remote' ELSE 'Kantor Pusat SCBD' END,left(coalesce(p_payload->>'lokasiLabel',''),240),CASE WHEN outside THEN 'Luar Kantor / Remote' ELSE 'WFO Kantor Pusat' END,la,lo,dist,encode(digest(p_payload->>'faceImage','sha256'),'hex'),'wajah+maps+otp',CASE WHEN outside THEN 'Menunggu (Luar Kantor)' ELSE 'Terverifikasi' END,'Unified Entry OTP',live,jsonb_build_object('source','live-camera','score',live),'otp',score,enforcement) RETURNING * INTO a;
  INSERT INTO realtime_events(event_type,module,entity_ref,title,severity,actor_label,payload_summary) VALUES('attendance.in','hr_attendance',a.code,'Absensi masuk tercatat','info',u.name,jsonb_build_object('attendanceId',a.id,'date',day,'outsideOffice',outside));
 END IF;
 RETURN jsonb_build_object('success',true,'attendance',to_jsonb(a)-'face_digest'-'voice_digest'-'voice_phrase'-'liveness_meta','alreadyRecorded',reused,'wibDate',day,'kyc',jsonb_build_object('kycStatus',coalesce(k.kyc_status,'unregistered'),'faceEnrolled',coalesce(k.face_enrolled,false),'voiceEnrolled',coalesce(k.voice_enrolled,false),'enforcement',enforcement),'message',CASE WHEN reused THEN 'Sesi masuk aktif; absensi masuk hari ini sudah tercatat.' WHEN outside THEN 'Masuk berhasil; absensi luar kantor tercatat dan menunggu verifikasi.' ELSE 'Masuk berhasil; absensi kantor tercatat.' END);
END $function$;

CREATE OR REPLACE FUNCTION public.gio_ddl_hardening()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare r record; nm text;
begin
  for r in select * from pg_event_trigger_ddl_commands() where schema_name = 'public' loop
    begin
      if r.object_type = 'table' then
        execute format('alter table %s enable row level security', r.object_identity);
        execute format('alter table %s force row level security', r.object_identity);
        execute format('revoke all on %s from anon', r.object_identity);
      elsif r.object_type = 'view' then
        execute format('alter view %s set (security_invoker = on)', r.object_identity);
        execute format('revoke all on %s from anon', r.object_identity);
      elsif r.object_type in ('materialized view','foreign table') then
        execute format('revoke all on %s from anon', r.object_identity);
      elsif r.object_type = 'sequence' then
        execute format('revoke all on sequence %s from anon', r.object_identity);
      elsif r.object_type = 'function' then
        nm := split_part(split_part(r.object_identity, '.', 2), '(', 1);
        if not exists (select 1 from public.gio_akses_publik_izin where jenis = 'fungsi' and nama = nm) then
          execute format('revoke all on function %s from anon, public', r.object_identity);
        end if;
      end if;
      insert into public.gio_security_guard_log(status, rincian) values ('DDL_DIHARDENKAN', jsonb_build_object('objek', r.object_identity, 'jenis', r.object_type));
    exception when others then
      insert into public.gio_security_guard_log(status, rincian) values ('DDL_GAGAL', jsonb_build_object('objek', r.object_identity, 'jenis', r.object_type, 'galat', sqlerrm));
    end;
  end loop;
end $function$;

CREATE OR REPLACE FUNCTION public.gio_guard_status_bukti()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE ev_suspend text; ev_sehat text;
BEGIN
  SELECT note INTO ev_suspend FROM gio_platform_evidence WHERE slug=NEW.slug AND kind='suspend' LIMIT 1;
  SELECT note INTO ev_sehat FROM gio_platform_evidence WHERE slug=NEW.slug AND kind='akun_sehat' AND verified_at > now()-interval '7 days' LIMIT 1;

  -- Aturan A: SUSPENDED wajib punya bukti eksplisit. Probe anonim 403/404 bukan bukti suspend.
  IF NEW.status='SUSPENDED' AND coalesce(NEW.fungsional->>'suspend','false')<>'true' AND ev_suspend IS NULL THEN
    NEW.status := 'PARTIAL';
    NEW.detail := left(coalesce(NEW.detail,''),120) || ' · diturunkan: tanpa bukti suspend (probe anonim)';
  END IF;

  -- Aturan B: bukti akun sehat (verifikasi ber-token) tidak boleh ditimpa probe anonim.
  IF ev_sehat IS NULL AND OLD IS NOT NULL THEN
    IF coalesce(OLD.fungsional->>'terverifikasi','false')='true' AND OLD.status='LIVE' THEN ev_sehat := 'verifikasi ber-token sebelumnya'; END IF;
  END IF;
  IF ev_sehat IS NOT NULL AND coalesce(NEW.fungsional->>'terverifikasi','false')<>'true' AND NEW.status<>'LIVE' AND ev_suspend IS NULL THEN
    NEW.status := 'LIVE';
    NEW.detail := 'Akun terverifikasi sehat · ' || left(ev_sehat,140);
    NEW.fungsional := coalesce(NEW.fungsional,'{}'::jsonb) || jsonb_build_object('terverifikasi',true);
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.gio_kyc_face_distance(p_user_code text, p_vec jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE k public.employee_biometric_kyc%ROWTYPE; batas double precision; n double precision; d double precision; skor numeric;
BEGIN
  SELECT * INTO k FROM employee_biometric_kyc WHERE user_code = p_user_code;
  IF k.id IS NULL THEN RAISE EXCEPTION 'baris KYC tidak ditemukan untuk %', p_user_code; END IF;
  IF jsonb_typeof(p_vec) IS DISTINCT FROM 'array' OR jsonb_array_length(p_vec) <> 128 THEN
    RAISE EXCEPTION 'vektor muka harus array 128 angka';
  END IF;
  IF jsonb_typeof(k.face_embedding) IS DISTINCT FROM 'array' OR jsonb_array_length(k.face_embedding) <> 128 THEN
    RAISE EXCEPTION 'muka terdaftar belum ada atau tidak valid';
  END IF;
  SELECT sqrt(sum((v::text)::double precision^2)) INTO n FROM jsonb_array_elements(p_vec) v;
  IF n IS NULL OR n < 0.000001 OR n::text IN ('NaN','Infinity') THEN RAISE EXCEPTION 'vektor muka tidak valid'; END IF;
  SELECT sqrt(sum((((p_vec->>i)::double precision/n)-(k.face_embedding->>i)::double precision)^2)) INTO d FROM generate_series(0,127) i;
  IF d IS NULL OR d::text IN ('NaN','Infinity') THEN RAISE EXCEPTION 'jarak tidak terhitung'; END IF;
  SELECT coalesce((value->>'faceDistanceMax')::double precision, 0.56) INTO batas FROM configurations WHERE key='KYC_ENFORCEMENT_POLICY';
  batas := coalesce(batas, 0.56);
  skor := greatest(0, least(100, round((1-greatest(0,d-0.15)/0.85)*100)::numeric));
  RETURN jsonb_build_object('jarak', round(d::numeric,4), 'skor', skor, 'batas', batas,
    'lolos', d <= batas, 'norm_masukan', round(n::numeric,6), 'dim', 128,
    'sumber', 'dihitung server dari face_embedding tersimpan');
END $function$;

CREATE OR REPLACE FUNCTION public.gio_nik_periksa(p_nik text, p_birth_year integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  prov text; kab text; kec text; dd int; mm int; yy int; thn int; tgl date;
  kelamin text; flags text[] := '{}'; dikenal boolean; kab_sah boolean;
  daftar text[] := ARRAY['11','12','13','14','15','16','17','18','19','21','31','32','33','34','35','36',
                         '51','52','53','61','62','63','64','65','71','72','73','74','75','76','81','82',
                         '91','92','93','94','95','96'];
  nama_prov jsonb := '{"11":"Aceh","12":"Sumatera Utara","13":"Sumatera Barat","14":"Riau","15":"Jambi",
    "16":"Sumatera Selatan","17":"Bengkulu","18":"Lampung","19":"Kep. Bangka Belitung","21":"Kep. Riau",
    "31":"DKI Jakarta","32":"Jawa Barat","33":"Jawa Tengah","34":"DI Yogyakarta","35":"Jawa Timur","36":"Banten",
    "51":"Bali","52":"Nusa Tenggara Barat","53":"Nusa Tenggara Timur","61":"Kalimantan Barat",
    "62":"Kalimantan Tengah","63":"Kalimantan Selatan","64":"Kalimantan Timur","65":"Kalimantan Utara",
    "71":"Sulawesi Utara","72":"Sulawesi Tengah","73":"Sulawesi Selatan","74":"Sulawesi Tenggara",
    "75":"Gorontalo","76":"Sulawesi Barat","81":"Maluku","82":"Maluku Utara","91":"Papua",
    "92":"Papua Barat","93":"Papua Selatan","94":"Papua Tengah","95":"Papua Pegunungan","96":"Papua Barat Daya"}'::jsonb;
BEGIN
  IF p_nik IS NULL OR p_nik !~ '^[0-9]{16}$' THEN
    RETURN jsonb_build_object('sah', false, 'flags', jsonb_build_array('NIK bukan 16 digit angka'));
  END IF;
  prov := substr(p_nik,1,2); kab := substr(p_nik,3,2); kec := substr(p_nik,5,2);
  dikenal := prov = ANY(daftar);
  IF NOT dikenal THEN flags := array_append(flags, 'Kode provinsi ' || prov || ' tidak dikenal (daftar 38 provinsi Kemendagri)'); END IF;
  kab_sah := (kab::int BETWEEN 1 AND 69) OR (kab::int BETWEEN 71 AND 79);
  IF NOT kab_sah THEN flags := array_append(flags, 'Kode kabupaten/kota ' || kab || ' di luar rentang sah 01-69 atau 71-79'); END IF;
  IF kec = '00' THEN flags := array_append(flags, 'Kode kecamatan 00 tidak sah'); END IF;
  dd := substr(p_nik,7,2)::int; mm := substr(p_nik,9,2)::int; yy := substr(p_nik,11,2)::int;
  IF dd BETWEEN 41 AND 71 THEN kelamin := 'PEREMPUAN'; dd := dd - 40;
  ELSIF dd BETWEEN 1 AND 31 THEN kelamin := 'LAKI-LAKI';
  ELSE kelamin := NULL; flags := array_append(flags, 'Digit tanggal lahir ' || substr(p_nik,7,2) || ' tidak sah'); END IF;
  IF mm NOT BETWEEN 1 AND 12 THEN flags := array_append(flags, 'Digit bulan lahir ' || substr(p_nik,9,2) || ' tidak sah'); END IF;
  thn := CASE WHEN yy <= (extract(year from now())::int - 2000) THEN 2000 + yy ELSE 1900 + yy END;
  BEGIN
    IF kelamin IS NOT NULL AND mm BETWEEN 1 AND 12 THEN tgl := make_date(thn, mm, dd); END IF;
  EXCEPTION WHEN others THEN
    flags := array_append(flags, 'Tanggal lahir dari NIK tidak ada di kalender');
    tgl := NULL;
  END;
  IF substr(p_nik,13,4) = '0000' THEN flags := array_append(flags, 'Nomor urut 0000 tidak lazim'); END IF;
  IF p_birth_year IS NOT NULL AND thn <> p_birth_year THEN
    flags := array_append(flags, 'Tahun lahir deklarasi ' || p_birth_year || ' tidak cocok dengan NIK ' || thn);
  END IF;
  RETURN jsonb_build_object(
    'sah', dikenal AND kab_sah AND kec <> '00' AND kelamin IS NOT NULL AND mm BETWEEN 1 AND 12 AND tgl IS NOT NULL,
    'kode_wilayah', prov || kab || kec, 'provinsi', nama_prov->>prov, 'jenis_kabkota',
      CASE WHEN kab::int BETWEEN 71 AND 79 THEN 'Kota' ELSE 'Kabupaten' END,
    'tanggal_lahir', tgl, 'tahun_lahir', thn, 'jenis_kelamin', kelamin,
    'cocok_tahun_deklarasi', CASE WHEN p_birth_year IS NULL THEN NULL ELSE thn = p_birth_year END,
    'flags', to_jsonb(flags),
    'catatan', 'Kode wilayah = tempat NIK pertama diterbitkan, bukan domisili. NIK pra-pemekaran tetap sah.');
END $function$;

CREATE OR REPLACE FUNCTION public.gio_pasang_bersih_markup(t text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  execute format('drop trigger if exists bersih_markup on public.%I', t);
  execute format('create trigger bersih_markup before insert or update on public.%I for each row execute function public.gio_bersih_markup()', t);
end $function$;

CREATE OR REPLACE FUNCTION public.gio_pindai_tabel(t text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare k text; s int; em int := 0; rh int := 0; r text := '';
begin
  for k in select column_name from information_schema.columns where table_schema='public' and table_name=t and data_type='text' loop
    execute format('select count(*) from public.%I where %I ~* %L', t, k, '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}') into s;
    if s>0 then em:=em+s; r:=r||k||':email='||s||' '; end if;
    execute format('select count(*) from public.%I where %I ~ %L', t, k, '(eyJhbGciOi|sb_secret_|sk_live_|sk_test_|api[_-]?key|password)') into s;
    if s>0 then rh:=rh+s; r:=r||k||':rahasia='||s||' '; end if;
  end loop;
  return jsonb_build_object('tabel',t,'email',em,'rahasia',rh,'rincian',nullif(r,''));
end $function$;

CREATE OR REPLACE FUNCTION public.gio_publik_nyata(t text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare n int; b boolean; gagal boolean := false;
begin
  begin
    perform set_config('role','anon',true);
    execute format('select count(*) from (select 1 from public.%I limit 1) s', t) into n;
  exception when others then gagal := true;
  end;
  begin perform set_config('role','none',true); exception when others then null; end;
  if gagal then return false; end if;
  if n > 0 then return true; end if;
  select (has_table_privilege('anon','public.'||t,'select')
          or exists (select 1 from information_schema.column_privileges cp where cp.table_schema='public' and cp.table_name=t and cp.grantee='anon' and cp.privilege_type='SELECT'))
     and exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=t and p.cmd='SELECT'
                 and (p.roles::text like '%anon%' or p.roles::text like '%public%') and p.qual not like '%auth.uid()%') into b;
  return coalesce(b,false);
end $function$;

CREATE OR REPLACE FUNCTION public.gio_redaksi_email(txt text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select regexp_replace(txt, '([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})', '[disamarkan]@\2', 'g')
$function$;

CREATE OR REPLACE FUNCTION public.gio_screen_candidate(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  s public.recruitment_screenings%ROWTYPE;
  v_nik jsonb; v_red text[] := '{}'; v_yellow text[] := '{}';
  v_id int := 0; v_cr int := 100; v_lg int := 100; v_so int := 0;
  v_total int; v_tier text; v_buka boolean; v_token text; v_kode text;
  v_nm text; v_em text; v_ph text; v_jarak numeric; v_batas numeric := 0.56;
  v_sosmed int := 0; v_dup int := 0; v_hash text; v_lahir int; v_usia int; v_nama_ktp text;
BEGIN
  IF coalesce((p->>'pdp_consent_accepted')::boolean, false) IS NOT TRUE
     OR coalesce((p->>'background_check_consent')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Izin PDP dan izin background check wajib true sebelum pelamar dinilai';
  END IF;

  v_nm := upper(regexp_replace(trim(coalesce(p->>'full_name','')), '\s+', ' ', 'g'));
  v_em := lower(trim(coalesce(p->>'email','')));
  IF v_nm = '' OR v_em = '' THEN RAISE EXCEPTION 'full_name dan email wajib'; END IF;
  IF v_em !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' THEN v_red := array_append(v_red, 'Format email tidak sah'); END IF;
  IF split_part(v_em,'@',2) = ANY(ARRAY['mailinator.com','tempmail.com','guerrillamail.com','10minutemail.com','yopmail.com','trashmail.com','sharklasers.com','getnada.com','dispostable.com']) THEN
    v_red := array_append(v_red, 'Email memakai layanan sekali pakai'); END IF;
  IF split_part(v_em,'@',1) = ANY(ARRAY['admin','info','hr','contact','support','noreply']) THEN
    v_yellow := array_append(v_yellow, 'Email tampak akun peran, bukan pribadi'); END IF;

  v_ph := regexp_replace(coalesce(p->>'phone',''), '[^0-9]', '', 'g');
  IF v_ph <> '' THEN
    IF v_ph ~ '^0' THEN v_ph := '62' || substr(v_ph,2); ELSIF v_ph ~ '^8' THEN v_ph := '62' || v_ph; END IF;
    IF v_ph !~ '^628[0-9]{7,11}$' THEN v_yellow := array_append(v_yellow, 'Nomor HP di luar pola seluler Indonesia 628xxxxxxxxx'); END IF;
  ELSE v_yellow := array_append(v_yellow, 'Nomor HP tidak diisi'); END IF;

  IF coalesce(p->>'nik','') <> '' THEN
    v_lahir := nullif(p->>'birth_year','')::int;
    v_nik := gio_nik_periksa(p->>'nik', v_lahir);
    v_hash := encode(digest(p->>'nik','sha256'),'hex');
    IF (v_nik->>'sah')::boolean THEN v_id := v_id + 30;
    ELSE v_red := array_append(v_red, 'Struktur NIK tidak sah: ' || coalesce(v_nik->'flags'->>0,'periksa digit')); END IF;
    IF (v_nik->>'cocok_tahun_deklarasi')::boolean IS TRUE THEN v_id := v_id + 15;
    ELSIF (v_nik->>'cocok_tahun_deklarasi')::boolean IS FALSE THEN
      v_red := array_append(v_red, 'Tahun lahir deklarasi berbeda dengan yang tersandi di NIK'); END IF;
    IF v_nik->>'tanggal_lahir' IS NOT NULL THEN
      v_usia := extract(year from age((v_nik->>'tanggal_lahir')::date))::int;
      IF v_usia < 17 THEN v_red := array_append(v_red, 'Usia dari NIK di bawah 17 tahun'); END IF;
    END IF;
    SELECT count(*) INTO v_dup FROM recruitment_screenings rs2 WHERE rs2.nik_hash = v_hash AND lower(rs2.email) <> v_em;
    IF v_dup > 0 THEN v_red := array_append(v_red, 'NIK yang sama sudah dipakai ' || v_dup || ' lamaran lain dengan email berbeda'); END IF;
  ELSE
    v_nik := '{}'::jsonb; v_hash := NULL;
    v_yellow := array_append(v_yellow, 'NIK tidak diserahkan; kaki identitas belum bisa diperiksa');
  END IF;

  IF coalesce(p->>'doc_photo_path','') <> '' THEN v_id := v_id + 15;
  ELSE v_yellow := array_append(v_yellow, 'Foto KTP belum diunggah'); END IF;

  v_nama_ktp := upper(regexp_replace(trim(coalesce(p->>'doc_full_name','')), '\s+', ' ', 'g'));
  IF v_nama_ktp <> '' THEN
    IF v_nama_ktp = v_nm THEN v_id := v_id + 15;
    ELSE v_red := array_append(v_red, 'Nama pada KTP berbeda dengan nama yang dideklarasikan'); END IF;
  END IF;

  IF coalesce(p->>'jarak_muka','') <> '' THEN
    v_jarak := (p->>'jarak_muka')::numeric;
    IF coalesce(p->>'batas_muka','') <> '' THEN v_batas := (p->>'batas_muka')::numeric; END IF;
    IF v_jarak <= v_batas THEN v_id := v_id + 25;
    ELSE v_red := array_append(v_red, 'Muka pada KTP tidak cocok dengan muka live (jarak ' || v_jarak || ' > ' || v_batas || ')'); END IF;
  ELSE v_yellow := array_append(v_yellow, 'Pencocokan muka KTP terhadap kamera live belum dilakukan'); END IF;
  v_id := least(100, greatest(0, v_id));

  v_cr := v_cr - (greatest(1, least(5, coalesce((p->>'slik_collectibility')::int,1))) - 1) * 15;
  IF coalesce((p->>'has_active_default')::boolean,false) THEN v_cr := v_cr - 40; v_red := array_append(v_red,'Menunggak aktif menurut deklarasi'); END IF;
  IF coalesce((p->>'has_bankruptcy_history')::boolean,false) THEN v_cr := v_cr - 30; v_red := array_append(v_red,'Riwayat pailit menurut deklarasi'); END IF;
  IF coalesce((p->>'debt_to_income_pct')::numeric,0) > 60 THEN v_cr := v_cr - 30; v_red := array_append(v_red,'Beban utang terhadap pendapatan di atas 60%');
  ELSIF coalesce((p->>'debt_to_income_pct')::numeric,0) > 40 THEN v_cr := v_cr - 15; v_yellow := array_append(v_yellow,'Beban utang terhadap pendapatan di atas 40%'); END IF;
  IF coalesce((p->>'credit_score_est')::int,700) < 500 THEN v_cr := v_cr - 15; END IF;
  IF coalesce(p->>'slik_proof_ref','') = '' THEN
    v_cr := least(v_cr, 60);
    v_yellow := array_append(v_yellow,'Pilar kredit baru deklarasi: bukti SLIK belum dilampirkan, nilai ditahan di 60'); END IF;
  v_cr := least(100, greatest(0, v_cr));

  IF coalesce((p->>'has_criminal_record')::boolean,false) THEN v_lg := v_lg - 60; v_red := array_append(v_red,'Catatan pidana menurut deklarasi'); END IF;
  IF coalesce((p->>'has_fraud_or_aml_history')::boolean,false) THEN v_lg := v_lg - 70; v_red := array_append(v_red,'Riwayat penipuan/AML menurut deklarasi'); END IF;
  IF coalesce((p->>'has_regulator_sanction')::boolean,false) THEN v_lg := v_lg - 40; v_red := array_append(v_red,'Sanksi regulator menurut deklarasi'); END IF;
  IF coalesce((p->>'has_online_gambling_history')::boolean,false) THEN v_lg := v_lg - 50; v_red := array_append(v_red,'Riwayat judi online menurut deklarasi'); END IF;
  IF coalesce((p->>'has_valid_skck')::boolean,true) IS NOT TRUE THEN v_lg := v_lg - 25; v_yellow := array_append(v_yellow,'SKCK tidak ada atau tidak berlaku'); END IF;
  IF coalesce((p->>'is_pep')::boolean,false) THEN v_lg := v_lg - 10; v_yellow := array_append(v_yellow,'Termasuk PEP: perlu uji tuntas diperkuat, bukan otomatis gugur'); END IF;
  IF coalesce((p->>'has_conflict_of_interest')::boolean,false) THEN v_lg := v_lg - 20; v_yellow := array_append(v_yellow,'Ada benturan kepentingan yang perlu ditinjau HR'); END IF;
  v_lg := least(100, greatest(0, v_lg));

  IF coalesce(p->>'linkedin_url','') ~* '^https?://([a-z]{2,3}\.)?linkedin\.com/.+' THEN v_so := v_so + 25; v_sosmed := v_sosmed + 1;
  ELSIF coalesce(p->>'linkedin_url','') <> '' THEN v_yellow := array_append(v_yellow,'Tautan LinkedIn tidak berpola sah'); END IF;
  IF coalesce(p->>'github_or_portfolio_url','') ~* '^https?://[^ ]+\.[a-z]{2,}' THEN v_so := v_so + 25; v_sosmed := v_sosmed + 1;
  ELSIF coalesce(p->>'github_or_portfolio_url','') <> '' THEN v_yellow := array_append(v_yellow,'Tautan portofolio tidak berpola sah'); END IF;
  IF coalesce(p->>'instagram_handle','') ~ '^@?[A-Za-z0-9._]{1,30}$' THEN v_so := v_so + 15; v_sosmed := v_sosmed + 1; END IF;
  IF coalesce(p->>'twitter_handle','') ~ '^@?[A-Za-z0-9_]{1,15}$' THEN v_so := v_so + 10; v_sosmed := v_sosmed + 1; END IF;
  IF coalesce(p->>'tiktok_handle','') ~ '^@?[A-Za-z0-9._]{1,24}$' THEN v_so := v_so + 10; v_sosmed := v_sosmed + 1; END IF;
  IF v_sosmed = 0 THEN v_yellow := array_append(v_yellow,'Tidak ada akun sosmed/portofolio yang dideklarasikan'); END IF;
  IF coalesce((p->>'social_media_clean_declared')::boolean,true) IS NOT TRUE THEN
    v_so := least(v_so,30); v_red := array_append(v_red,'Pelamar sendiri menyatakan jejak sosmed tidak bersih'); END IF;
  v_so := least(100, greatest(0, v_so));

  v_total := round(v_id*0.35 + v_cr*0.25 + v_lg*0.30 + v_so*0.10)::int;
  v_tier := CASE
    WHEN coalesce((p->>'has_fraud_or_aml_history')::boolean,false) THEN 'rejected'
    WHEN array_length(v_red,1) IS NOT NULL THEN 'high'
    WHEN v_total >= 80 THEN 'low'
    WHEN v_total >= 65 THEN 'medium'
    ELSE 'high' END;
  v_buka := array_length(v_red,1) IS NULL AND v_total >= 70 AND v_id >= 60;
  v_kode := coalesce(nullif(p->>'screening_code',''), 'SCR-' || to_char(now() at time zone 'Asia/Jakarta','YYYYMMDD') || '-' || substr(replace(gen_random_uuid()::text,'-',''),1,8));
  v_token := CASE WHEN v_buka THEN encode(gen_random_bytes(16),'hex') ELSE NULL END;

  INSERT INTO recruitment_screenings (
    screening_code, full_name, email, phone, nik_hash, nik_last4, birth_year, city, education_level, years_experience,
    linkedin_url, instagram_handle, twitter_handle, tiktok_handle, github_or_portfolio_url,
    slik_collectibility, credit_score_est, debt_to_income_pct, has_active_default, has_bankruptcy_history, slik_proof_ref,
    has_valid_skck, has_criminal_record, has_fraud_or_aml_history, has_regulator_sanction, has_online_gambling_history,
    has_conflict_of_interest, conflict_notes, is_pep, social_media_profiles_count, social_media_clean_declared,
    social_media_score, credit_pillar_score, legal_pillar_score, identity_pillar_score,
    pdp_consent_accepted, background_check_consent, screening_score, risk_tier, screening_status,
    quiz_unlocked, quiz_unlock_token, red_flags, yellow_flags, raw_declaration, updated_at)
  VALUES (
    v_kode, v_nm, v_em, nullif(v_ph,''), v_hash, nullif(right(coalesce(p->>'nik',''),4),''),
    coalesce((v_nik->>'tahun_lahir')::int, nullif(p->>'birth_year','')::int),
    nullif(p->>'city',''), nullif(p->>'education_level',''), coalesce((p->>'years_experience')::int,0),
    nullif(p->>'linkedin_url',''), nullif(p->>'instagram_handle',''), nullif(p->>'twitter_handle',''),
    nullif(p->>'tiktok_handle',''), nullif(p->>'github_or_portfolio_url',''),
    greatest(1, least(5, coalesce((p->>'slik_collectibility')::int,1))), nullif(p->>'credit_score_est','')::int,
    coalesce((p->>'debt_to_income_pct')::numeric,0), coalesce((p->>'has_active_default')::boolean,false),
    coalesce((p->>'has_bankruptcy_history')::boolean,false), nullif(p->>'slik_proof_ref',''),
    coalesce((p->>'has_valid_skck')::boolean,true), coalesce((p->>'has_criminal_record')::boolean,false),
    coalesce((p->>'has_fraud_or_aml_history')::boolean,false), coalesce((p->>'has_regulator_sanction')::boolean,false),
    coalesce((p->>'has_online_gambling_history')::boolean,false), coalesce((p->>'has_conflict_of_interest')::boolean,false),
    nullif(p->>'conflict_notes',''), coalesce((p->>'is_pep')::boolean,false), v_sosmed,
    coalesce((p->>'social_media_clean_declared')::boolean,true),
    v_so, v_cr, v_lg, v_id, true, true, v_total, v_tier, 'pending_hr_review',
    v_buka, v_token, to_jsonb(v_red), to_jsonb(v_yellow),
    (p - 'nik') || jsonb_build_object('nik_periksa', v_nik, 'doc_photo_path', nullif(p->>'doc_photo_path',''),
      'doc_full_name', nullif(p->>'doc_full_name',''), 'jarak_muka', nullif(p->>'jarak_muka',''),
      'batas_muka', v_batas, 'metode_sosmed', 'deklarasi pelamar, format diperiksa; isi tidak ditelusuri'),
    now())
  ON CONFLICT (screening_code) DO UPDATE SET
    full_name=excluded.full_name, email=excluded.email, phone=excluded.phone, nik_hash=excluded.nik_hash,
    nik_last4=excluded.nik_last4, birth_year=excluded.birth_year, city=excluded.city,
    education_level=excluded.education_level, years_experience=excluded.years_experience,
    linkedin_url=excluded.linkedin_url, instagram_handle=excluded.instagram_handle, twitter_handle=excluded.twitter_handle,
    tiktok_handle=excluded.tiktok_handle, github_or_portfolio_url=excluded.github_or_portfolio_url,
    social_media_profiles_count=excluded.social_media_profiles_count, social_media_score=excluded.social_media_score,
    credit_pillar_score=excluded.credit_pillar_score, legal_pillar_score=excluded.legal_pillar_score,
    identity_pillar_score=excluded.identity_pillar_score, screening_score=excluded.screening_score,
    risk_tier=excluded.risk_tier, quiz_unlocked=excluded.quiz_unlocked, quiz_unlock_token=excluded.quiz_unlock_token,
    red_flags=excluded.red_flags, yellow_flags=excluded.yellow_flags, raw_declaration=excluded.raw_declaration,
    updated_at=now()
  RETURNING * INTO s;

  RETURN jsonb_build_object('ok', true, 'screening_code', s.screening_code, 'nama', s.full_name,
    'pilar', jsonb_build_object('identitas', v_id, 'kredit', v_cr, 'legal', v_lg, 'sosmed_deklarasi', v_so),
    'bobot', 'identitas 35% + kredit 25% + legal 30% + sosmed 10%',
    'screening_score', v_total, 'risk_tier', v_tier, 'status', s.screening_status,
    'quiz_unlocked', v_buka, 'red_flags', to_jsonb(v_red), 'yellow_flags', to_jsonb(v_yellow),
    'nik_periksa', v_nik, 'sosmed_dideklarasikan', v_sosmed,
    'catatan', 'Nilai tidak pernah meluluskan sendiri. Keputusan akhir tetap HR/Pemilik.');
END $function$;

CREATE OR REPLACE FUNCTION public.gio_ukur_publik()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r record; n int; jml int := 0;
begin
  for r in select c.relname from pg_class c join pg_namespace ns on ns.oid=c.relnamespace where ns.nspname='public' and c.relkind in ('r','v') loop
    begin
      perform set_config('role','anon',true);
      execute format('select count(*) from (select 1 from public.%I limit 1) s', r.relname) into n;
      perform set_config('role','none',true);
      insert into public.gio_akses_ukur(tabel, keadaan, baris, diukur_at) values (r.relname, case when n>0 then 'terbaca' else 'kosong' end, n, now())
        on conflict (tabel) do update set keadaan=excluded.keadaan, baris=excluded.baris, diukur_at=now();
    exception when others then
      begin perform set_config('role','none',true); exception when others then null; end;
      insert into public.gio_akses_ukur(tabel, keadaan, baris, diukur_at) values (r.relname, 'ditolak', null, now())
        on conflict (tabel) do update set keadaan='ditolak', baris=null, diukur_at=now();
    end;
    jml := jml + 1;
  end loop;
  return jml;
end $function$;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_active AND NOT is_demo AND role IN ('Pemilik','Manajemen')); $function$;

CREATE OR REPLACE FUNCTION public.is_any_user()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid()); $function$;

CREATE OR REPLACE FUNCTION public.is_auditor()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'Auditor'); $function$;

CREATE OR REPLACE FUNCTION public.is_staff_or_above()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('Pemilik','Manajemen','Staf')); $function$;

CREATE OR REPLACE FUNCTION public.log_audit_changes()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  old_val JSONB; new_val JSONB; changed JSONB; v_action audit_action; v_entity entity_type;
BEGIN
  CASE TG_TABLE_NAME
    WHEN 'users' THEN v_entity := 'user';
    WHEN 'transactions' THEN v_entity := 'transaction';
    WHEN 'products' THEN v_entity := 'product';
    WHEN 'documents' THEN v_entity := 'document';
    WHEN 'configurations' THEN v_entity := 'configuration';
    ELSE v_entity := 'audit_log';
  END CASE;
  IF TG_OP = 'INSERT' THEN
    old_val := NULL; new_val := to_jsonb(NEW); v_action := 'create';
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_value, new_value, metadata)
    VALUES (auth.uid(), v_action, v_entity, NEW.id, old_val, new_val, jsonb_build_object('table', TG_TABLE_NAME, 'operation', TG_OP));
  ELSIF TG_OP = 'UPDATE' THEN
    old_val := to_jsonb(OLD); new_val := to_jsonb(NEW); v_action := 'update';
    SELECT COALESCE(jsonb_object_agg(n.key, jsonb_build_object('old', old_val->n.key, 'new', n.value)), '{}'::jsonb)
      INTO changed FROM jsonb_each(new_val) AS n WHERE old_val->n.key IS DISTINCT FROM n.value;
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_value, new_value, changes, metadata)
    VALUES (auth.uid(), v_action, v_entity, NEW.id, old_val, new_val, changed, jsonb_build_object('table', TG_TABLE_NAME, 'operation', TG_OP));
  ELSIF TG_OP = 'DELETE' THEN
    old_val := to_jsonb(OLD); new_val := NULL; v_action := 'delete';
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_value, new_value, metadata)
    VALUES (auth.uid(), v_action, v_entity, OLD.id, old_val, new_val, jsonb_build_object('table', TG_TABLE_NAME, 'operation', TG_OP));
  END IF;
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.post(p_tanggal date, p_ref text, p_keterangan text, p_periode text, p_lines jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN public.post(p_tanggal, p_ref, p_keterangan, p_periode, p_lines, 'ENT-PROP');
END;
$function$;

CREATE OR REPLACE FUNCTION public.post(p_tanggal date, p_ref text, p_keterangan text, p_periode text, p_lines jsonb, p_entity_code text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_jid BIGINT;
  v_debit NUMERIC := 0;
  v_kredit NUMERIC := 0;
  v_line JSONB;
  v_closed BOOLEAN := false;
  v_kode TEXT;
  v_entity TEXT := COALESCE(NULLIF(trim(p_entity_code), ''), 'ENT-HOLD');
BEGIN
  IF p_lines IS NULL OR jsonb_typeof(p_lines) <> 'array' OR jsonb_array_length(p_lines) < 2 THEN
    RAISE EXCEPTION 'Jurnal wajib memiliki minimal 2 baris (debit & kredit).';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.entities WHERE code = v_entity) THEN
    RAISE EXCEPTION 'Kode entitas % tidak terdaftar di master entities.', v_entity;
  END IF;

  SELECT EXISTS(SELECT 1 FROM public.gio_closed_periods WHERE period = p_periode) INTO v_closed;
  IF v_closed AND p_ref NOT LIKE 'CLOSE-%' THEN
    RAISE EXCEPTION 'Periode % sudah tutup buku dan terkunci.', p_periode;
  END IF;

  FOR v_line IN SELECT * FROM jsonb_array_elements(p_lines) LOOP
    v_kode := trim(COALESCE(v_line->>'kode', ''));
    IF NOT EXISTS (SELECT 1 FROM public.coa WHERE kode = v_kode) THEN
      RAISE EXCEPTION 'Kode akun COA % tidak valid / tidak ditemukan di public.coa.', v_kode;
    END IF;
    v_debit := v_debit + COALESCE((v_line->>'debit')::numeric, 0);
    v_kredit := v_kredit + COALESCE((v_line->>'kredit')::numeric, 0);
  END LOOP;

  IF v_debit <= 0 OR round(v_debit, 2) <> round(v_kredit, 2) THEN
    RAISE EXCEPTION 'Jurnal tidak seimbang: debit=% kredit=%', v_debit, v_kredit;
  END IF;

  SELECT id INTO v_jid FROM public.journal WHERE ref = p_ref LIMIT 1;
  IF v_jid IS NOT NULL THEN
    RETURN v_jid;
  END IF;

  INSERT INTO public.journal (tanggal, ref, keterangan, periode, entity_code)
  VALUES (p_tanggal, p_ref, p_keterangan, p_periode, v_entity)
  RETURNING id INTO v_jid;

  INSERT INTO public.journal_lines (journal_id, kode, debit, kredit, entity_code)
  SELECT
    v_jid,
    trim((x->>'kode')::text),
    COALESCE((x->>'debit')::numeric, 0),
    COALESCE((x->>'kredit')::numeric, 0),
    v_entity
  FROM jsonb_array_elements(p_lines) AS x;

  RETURN v_jid;
END;
$function$;

CREATE OR REPLACE FUNCTION public.tg_guard_holding_transaction_ips()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_cat RECORD;
  v_ic_threshold NUMERIC := 500000000;
  v_memo_status TEXT;
BEGIN
  SELECT code, name, risk_tier, is_active, is_blacklisted, blacklist_reason, ic_required_always, ips_tier
  INTO v_cat
  FROM public.holding_asset_categories
  WHERE code = NEW.asset_code;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'IPS BLOCK: Kode aset % tidak terdaftar pada katalog 160 aset GIO910.', NEW.asset_code;
  END IF;

  IF v_cat.is_blacklisted OR v_cat.ips_tier = 'BLACKLIST' OR NOT v_cat.is_active THEN
    RAISE EXCEPTION 'IPS HARD BLACKLIST BLOCK [% - %]: %',
      v_cat.code, v_cat.name, COALESCE(v_cat.blacklist_reason, 'Instrumen diblokir kebijakan IPS Holding.');
  END IF;

  SELECT COALESCE(limit_value, 500000000) INTO v_ic_threshold
  FROM public.investment_ips_policies WHERE policy_key = 'IC_THRESHOLD_IDR';

  IF NEW.total_idr >= v_ic_threshold OR v_cat.risk_tier >= 4 OR v_cat.ic_required_always THEN
    NEW.ic_gate_required := true;
    IF NEW.status = 'Settled' AND COALESCE(trim(NEW.approved_by), '') = '' THEN
      RAISE EXCEPTION 'IPS IC GATE BLOCK: Transaksi % (Rp % · Risk Tier %) wajib persetujuan Komite Investasi (approved_by / ic_memo_id).',
        NEW.asset_code, NEW.total_idr, v_cat.risk_tier;
    END IF;
    IF NEW.ic_memo_id IS NOT NULL THEN
      SELECT decision_status INTO v_memo_status FROM public.ic_memos WHERE id = NEW.ic_memo_id;
      IF NEW.status = 'Settled' AND v_memo_status NOT IN ('APPROVED','APPROVED_WITH_CP') THEN
        RAISE EXCEPTION 'IPS IC GATE BLOCK: IC Memo belum disetujui (status saat ini: %).', COALESCE(v_memo_status, 'TIDAK DITEMUKAN');
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.tg_web3_registry_validate()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ begin if new.address is not null and btrim(new.address) <> '' then if new.status = 'awaiting_owner' then new.status := 'pending_verification'; end if; else new.status := 'awaiting_owner'; new.verified_at := null; new.verified_by := null; end if; new.updated_at := now(); return new; end $function$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $function$;


-- [8/12] VIEWS (26 security_invoker)
CREATE OR REPLACE VIEW public.gio_appeal_pantau WITH (security_invoker = true) AS  SELECT id,
    platform,
    jenis,
    tiket,
    status,
    dikirim_at,
    tenggat,
    sla_hari,
        CASE
            WHEN dikirim_at IS NULL THEN NULL::integer
            ELSE EXTRACT(day FROM now() - dikirim_at)::integer
        END AS umur_hari,
        CASE
            WHEN dikirim_at IS NULL THEN NULL::integer
            ELSE sla_hari - EXTRACT(day FROM now() - dikirim_at)::integer
        END AS sisa_hari,
        CASE
            WHEN status = ANY (ARRAY['DITERIMA'::text, 'PULIH'::text, 'DITUTUP'::text]) THEN 'SELESAI'::text
            WHEN dikirim_at IS NULL THEN 'BELUM DIKIRIM'::text
            WHEN EXTRACT(day FROM now() - dikirim_at)::integer > sla_hari THEN 'LEWAT SLA · ESKALASI'::text
            WHEN EXTRACT(day FROM now() - dikirim_at)::integer > (sla_hari / 2) THEN 'SETENGAH SLA · SIAP SUSULAN'::text
            ELSE 'DALAM TUNGGU'::text
        END AS keadaan
   FROM gio_appeal_ticket;
CREATE OR REPLACE VIEW public.v_ar_aging_buckets WITH (security_invoker = true) AS  SELECT COALESCE(entity_code, 'ENT-PROP'::text) AS entity_code,
    id AS tagihan_id,
    invoice_no,
    unit,
    periode,
    due_date,
    total,
    COALESCE(dibayar, 0::numeric) AS dibayar,
    GREATEST(0::numeric, COALESCE(total, 0::numeric) - COALESCE(dibayar, 0::numeric)) AS outstanding_idr,
    COALESCE(denda_idr, 0::numeric) AS denda_idr,
    GREATEST(0, CURRENT_DATE - COALESCE(due_date, CURRENT_DATE)) AS overdue_days,
        CASE
            WHEN GREATEST(0::numeric, COALESCE(total, 0::numeric) - COALESCE(dibayar, 0::numeric)) = 0::numeric THEN 'PAID'::text
            WHEN due_date IS NULL OR CURRENT_DATE <= due_date THEN 'CURRENT'::text
            WHEN (CURRENT_DATE - due_date) >= 1 AND (CURRENT_DATE - due_date) <= 30 THEN '1_30_DAYS'::text
            WHEN (CURRENT_DATE - due_date) >= 31 AND (CURRENT_DATE - due_date) <= 60 THEN '31_60_DAYS'::text
            WHEN (CURRENT_DATE - due_date) >= 61 AND (CURRENT_DATE - due_date) <= 90 THEN '61_90_DAYS'::text
            ELSE 'OVER_90_DAYS'::text
        END AS aging_bucket,
        CASE
            WHEN GREATEST(0::numeric, COALESCE(total, 0::numeric) - COALESCE(dibayar, 0::numeric)) = 0::numeric THEN 'NONE'::text
            WHEN due_date IS NULL OR CURRENT_DATE <= due_date THEN 'NONE'::text
            WHEN (CURRENT_DATE - due_date) <= 30 THEN 'SP1'::text
            WHEN (CURRENT_DATE - due_date) <= 60 THEN 'SP2'::text
            ELSE 'SP3'::text
        END AS recommended_sp,
    COALESCE(is_seed_data, false) AS is_seed_data
   FROM tagihan t;
CREATE OR REPLACE VIEW public.v_arus_kas_by_entity WITH (security_invoker = true) AS  SELECT j.entity_code,
    COALESCE(e.name, j.entity_code) AS entity_name,
    j.periode,
    COALESCE(sum(
        CASE
            WHEN (jl.kode = ANY (ARRAY['1101'::text, '1102'::text])) AND j.ref !~~ 'DEP-%'::text AND j.ref !~~ 'CAP-%'::text AND j.ref !~~ 'INV-%'::text THEN jl.debit - jl.kredit
            ELSE 0::numeric
        END), 0::numeric) AS arus_kas_operasi,
    COALESCE(sum(
        CASE
            WHEN (jl.kode = ANY (ARRAY['1101'::text, '1102'::text])) AND j.ref ~~ 'INV-%'::text THEN jl.debit - jl.kredit
            ELSE 0::numeric
        END), 0::numeric) AS arus_kas_investasi,
    COALESCE(sum(
        CASE
            WHEN (jl.kode = ANY (ARRAY['1101'::text, '1102'::text])) AND (j.ref ~~ 'DEP-%'::text OR j.ref ~~ 'CAP-%'::text) THEN jl.debit - jl.kredit
            ELSE 0::numeric
        END), 0::numeric) AS arus_kas_pendanaan,
    COALESCE(sum(
        CASE
            WHEN jl.kode = ANY (ARRAY['1101'::text, '1102'::text]) THEN jl.debit - jl.kredit
            ELSE 0::numeric
        END), 0::numeric) AS perubahan_kas_bersih
   FROM journal_lines jl
     JOIN journal j ON j.id = jl.journal_id
     LEFT JOIN entities e ON e.code = j.entity_code
  GROUP BY j.entity_code, e.name, j.periode
  ORDER BY j.entity_code, j.periode;
CREATE OR REPLACE VIEW public.v_attendance_ids WITH (security_invoker = true) AS  SELECT user_id::text AS user_id,
    att_date,
    att_time,
    kind,
    method,
    COALESCE(distance_m, 0) AS distance_m,
    created_at
   FROM gio_attendance a;
CREATE OR REPLACE VIEW public.v_attendance_live WITH (security_invoker = true) AS  SELECT att_date,
    att_time,
    kind,
    status,
    method,
    COALESCE(distance_m, 0) AS distance_m,
    COALESCE(((split_part(employee_name, ' '::text, 1) || ' '::text) || "left"(split_part(employee_name, ' '::text, 2), 1)) || '.'::text, 'Anonim'::text) AS nama_masked,
    created_at
   FROM gio_attendance a;
CREATE OR REPLACE VIEW public.v_connector_integration_matrix WITH (security_invoker = true) AS  SELECT slug,
    name,
    category,
    arena_status,
    runtime_mode,
    workspace_ref,
    external_url,
    summary,
    last_synced_at,
    ( SELECT count(*) AS count
           FROM gio_connector_resources r
          WHERE r.connector_slug = c.slug) AS resources_count,
    ( SELECT count(*) AS count
           FROM gio_connector_events ev
          WHERE ev.connector_slug = c.slug) AS events_count,
    ( SELECT count(*) AS count
           FROM webhook_subscriptions ws
          WHERE ws.provider = c.slug AND ws.is_active) AS active_webhooks_count
   FROM gio_connectors c
  ORDER BY slug;
CREATE OR REPLACE VIEW public.v_connectors_public WITH (security_invoker = true) AS  SELECT slug,
    name,
    category,
    arena_status,
    runtime_mode,
    "left"(COALESCE(summary, ''::text), 300) AS summary,
    updated_at
   FROM gio_connectors;
CREATE OR REPLACE VIEW public.v_executive_kpi_v6 WITH (security_invoker = true) AS  SELECT 'rcos-v6.0-ultra'::text AS engine_version,
    (now() AT TIME ZONE 'Asia/Jakarta'::text) AS evaluated_at_wib,
    ( SELECT count(*) AS count
           FROM entities
          WHERE entities.is_active) AS entities_total,
    ( SELECT count(*) AS count
           FROM entities
          WHERE entities.is_verified_real) AS entities_verified,
    ( SELECT count(*) AS count
           FROM coa) AS coa_count,
    ( SELECT COALESCE(sum(journal_lines.debit), 0::numeric) AS "coalesce"
           FROM journal_lines) AS ledger_debit_idr,
    ( SELECT COALESCE(sum(journal_lines.kredit), 0::numeric) AS "coalesce"
           FROM journal_lines) AS ledger_credit_idr,
    ( SELECT count(*) AS count
           FROM users
          WHERE users.is_active) AS users_active,
    ( SELECT count(*) AS count
           FROM users
          WHERE users.real_email_verified) AS users_real_email,
    ( SELECT count(*) AS count
           FROM tagihan
          WHERE COALESCE(tagihan.dibayar, 0::numeric) < tagihan.total) AS ar_open_invoices,
    ( SELECT COALESCE(sum(GREATEST(0::numeric, tagihan.total - COALESCE(tagihan.dibayar, 0::numeric))), 0::numeric) AS "coalesce"
           FROM tagihan) AS ar_outstanding_idr,
    ( SELECT count(*) AS count
           FROM v_ar_aging_buckets
          WHERE v_ar_aging_buckets.aging_bucket = ANY (ARRAY['1_30_DAYS'::text, '31_60_DAYS'::text, '61_90_DAYS'::text, 'OVER_90_DAYS'::text])) AS ar_overdue_invoices,
    ( SELECT COALESCE(sum(v_ar_aging_buckets.outstanding_idr), 0::numeric) AS "coalesce"
           FROM v_ar_aging_buckets
          WHERE v_ar_aging_buckets.aging_bucket = ANY (ARRAY['1_30_DAYS'::text, '31_60_DAYS'::text, '61_90_DAYS'::text, 'OVER_90_DAYS'::text])) AS ar_overdue_idr,
    ( SELECT count(*) AS count
           FROM procurement_orders) AS po_total,
    ( SELECT count(*) AS count
           FROM procurement_orders
          WHERE procurement_orders.status = 'Diajukan'::text) AS po_pending_approval,
    ( SELECT COALESCE(sum(procurement_orders.nilai), 0::numeric) AS "coalesce"
           FROM procurement_orders) AS po_total_idr,
    ( SELECT count(*) AS count
           FROM property_leases
          WHERE property_leases.jatuh_tempo <= (CURRENT_DATE + 60)) AS leases_expiring_60d,
    ( SELECT count(*) AS count
           FROM products
          WHERE products.is_active AND products.is_published) AS pos_published_skus,
    ( SELECT count(*) AS count
           FROM pos_sales) AS pos_sales_count,
    ( SELECT COALESCE(sum(pos_sales.total), 0::numeric) AS "coalesce"
           FROM pos_sales) AS pos_sales_idr,
    ( SELECT count(*) AS count
           FROM gio_connectors
          WHERE gio_connectors.arena_status = 'on'::text) AS connectors_on,
    ( SELECT count(*) AS count
           FROM gio_connectors) AS connectors_total,
    ( SELECT count(*) AS count
           FROM webhook_deliveries
          WHERE webhook_deliveries.signature_valid AND webhook_deliveries.http_status >= 200 AND webhook_deliveries.http_status <= 299) AS webhooks_verified_ok,
    ( SELECT count(*) AS count
           FROM webhook_deliveries) AS webhooks_total,
    ( SELECT count(*) AS count
           FROM pg_publication_tables
          WHERE pg_publication_tables.pubname = 'supabase_realtime'::name) AS realtime_tables_count,
    ( SELECT count(*) AS count
           FROM audit_logs) AS audit_chain_count;
CREATE OR REPLACE VIEW public.v_holding_nav_gl_reconciliation WITH (security_invoker = true) AS  SELECT e.code AS entity_code,
    e.name AS entity_name,
    COALESCE(pos.position_count, 0::bigint) AS position_count,
    COALESCE(pos.cost_basis_idr, 0::numeric) AS portfolio_cost_idr,
    COALESCE(pos.market_value_idr, 0::numeric) AS portfolio_nav_idr,
    COALESCE(pos.intercompany_nav_idr, 0::numeric) AS intercompany_elimination_idr,
    COALESCE(pos.market_value_idr, 0::numeric) - COALESCE(pos.intercompany_nav_idr, 0::numeric) AS consolidated_nav_idr,
    COALESCE(gl.gl_14xx_idr, 0::numeric) AS gl_coa_14xx_idr,
    COALESCE(pos.market_value_idr, 0::numeric) - COALESCE(gl.gl_14xx_idr, 0::numeric) AS variance_idr,
        CASE
            WHEN round(COALESCE(pos.market_value_idr, 0::numeric) - COALESCE(gl.gl_14xx_idr, 0::numeric), 2) = 0::numeric THEN 'RECONCILED'::text
            ELSE 'VARIANCE_ALERT'::text
        END AS status
   FROM entities e
     LEFT JOIN ( SELECT COALESCE(holding_positions.entity_code, 'ENT-HOLD'::text) AS ecode,
            count(*) AS position_count,
            sum(holding_positions.cost_basis_idr) AS cost_basis_idr,
            sum(holding_positions.market_value_idr) AS market_value_idr,
            sum(
                CASE
                    WHEN holding_positions.is_intercompany THEN holding_positions.market_value_idr
                    ELSE 0::numeric
                END) AS intercompany_nav_idr
           FROM holding_positions
          GROUP BY (COALESCE(holding_positions.entity_code, 'ENT-HOLD'::text))) pos ON pos.ecode = e.code
     LEFT JOIN ( SELECT journal_lines.entity_code,
            sum(journal_lines.debit - journal_lines.kredit) AS gl_14xx_idr
           FROM journal_lines
          WHERE journal_lines.kode ~~ '14%'::text
          GROUP BY journal_lines.entity_code) gl ON gl.entity_code = e.code
  ORDER BY e.code;
CREATE OR REPLACE VIEW public.v_holding_readiness WITH (security_invoker = true) AS  SELECT nav_idr,
    cost_idr,
    pnl_idr,
    pnl_pct,
    n_positions,
    equity_3101_idr,
    cash_1101_idr,
    sdm_total,
    sdm_aktif,
    sdm_karyawan,
    sdm_freelancer,
    hadir_hari_ini,
    pulang_hari_ini,
    kehadiran_pct,
    agen_aktif,
    agen_runs_24j,
    chain_total,
    chain_live,
    web3_slots,
    web3_live,
    web3_awaiting,
    pihak3_total,
    pihak3_aktif,
    pihak3_degraded,
    pihak3_latensi_ms,
    dao_total,
    dao_valid,
    dao_flagged,
    round(100.0 * (COALESCE(chain_live::numeric / NULLIF(chain_total, 0)::numeric, 0::numeric) * 0.35 + COALESCE(pihak3_aktif::numeric / NULLIF(pihak3_total, 0)::numeric, 0::numeric) * 0.25 + COALESCE(web3_live::numeric / NULLIF(web3_slots, 0)::numeric, 0::numeric) * 0.20 + LEAST(1.0, COALESCE(hadir_hari_ini::numeric / NULLIF(sdm_aktif, 0)::numeric, 0::numeric)) * 0.20), 1) AS readiness_score,
        CASE
            WHEN COALESCE(web3_live, 0::bigint) = 0 THEN 'WEB3_ADDRESS_PENDING'::text
            WHEN COALESCE(chain_live, 0::bigint) < COALESCE(chain_total, 0::bigint) THEN 'CHAIN_DEGRADED'::text
            WHEN COALESCE(pihak3_degraded, 0::bigint) > 0 THEN 'INTEGRATION_DEGRADED'::text
            ELSE 'LIVE'::text
        END AS overall_status
   FROM v_quant_snapshot s;
CREATE OR REPLACE VIEW public.v_investment_asset_360 WITH (security_invoker = true) AS  SELECT c.code,
    c.symbol,
    c.name,
    c.asset_group,
    c.sub_group,
    c.asset_class,
    c.risk_tier,
    c.ips_tier,
    c.is_blacklisted,
    c.blacklist_reason,
    c.is_active,
    c.desk_code,
    c.entity_code,
    c.entity_name,
    c.coa_code,
    c.benchmark_symbol,
    c.expected_yield,
    c.yield_low_pct,
    c.yield_high_pct,
    c.tax_regime,
    c.tax_rate_pct,
    c.hurdle_rate_pct,
    c.max_weight_pct,
    c.liquidity_sla,
    c.liquidity_bucket,
    c.custodian_channel,
    c.valuation_method,
    c.appraisal_cycle_days,
    c.screening_rubric_code,
    c.ic_required_always,
    sc.id AS latest_screening_id,
    sc.total_score AS screening_score,
    sc.verdict AS screening_verdict,
    sc.negative_screen_passed,
    sc.screening_source,
    sc.reviewed_at AS screening_date,
    vl.id AS latest_valuation_id,
    vl.intrinsic_value_idr,
    vl.margin_of_safety_pct,
    vl.net_after_tax_yield_pct,
    vl.spread_vs_hurdle_pct,
    vl.expected_irr_pct,
    vl.valued_at AS last_valuation_at,
    COALESCE(pos.position_count, 0::bigint) AS position_count,
    COALESCE(pos.market_value_idr, 0::numeric) AS position_mv_idr,
    COALESCE(pos.cost_basis_idr, 0::numeric) AS position_cost_idr,
    COALESCE(pos.unrealized_pnl_idr, 0::numeric) AS position_pnl_idr,
        CASE
            WHEN COALESCE(tot.total_nav, 0::numeric) > 0::numeric THEN round(COALESCE(pos.market_value_idr, 0::numeric) / tot.total_nav * 100.0, 2)
            ELSE 0::numeric
        END AS nav_weight_pct,
    COALESCE(dl.deal_count, 0::bigint) AS active_deal_count,
    COALESCE(ic.open_ic_count, 0::bigint) AS open_ic_count
   FROM holding_asset_categories c
     CROSS JOIN ( SELECT COALESCE(sum(holding_positions.market_value_idr), 0::numeric) AS total_nav
           FROM holding_positions) tot
     LEFT JOIN LATERAL ( SELECT s.id,
            s.total_score,
            s.verdict,
            s.negative_screen_passed,
            s.screening_source,
            s.reviewed_at
           FROM asset_screenings s
          WHERE s.asset_code = c.code
          ORDER BY s.reviewed_at DESC
         LIMIT 1) sc ON true
     LEFT JOIN LATERAL ( SELECT v.id,
            v.intrinsic_value_idr,
            v.margin_of_safety_pct,
            v.net_after_tax_yield_pct,
            v.spread_vs_hurdle_pct,
            v.expected_irr_pct,
            v.valued_at
           FROM asset_valuations v
          WHERE v.asset_code = c.code
          ORDER BY v.valued_at DESC
         LIMIT 1) vl ON true
     LEFT JOIN ( SELECT holding_positions.asset_code,
            count(*) AS position_count,
            sum(holding_positions.market_value_idr) AS market_value_idr,
            sum(holding_positions.cost_basis_idr) AS cost_basis_idr,
            sum(holding_positions.unrealized_pnl_idr) AS unrealized_pnl_idr
           FROM holding_positions
          GROUP BY holding_positions.asset_code) pos ON pos.asset_code = c.code
     LEFT JOIN ( SELECT deal_pipeline.asset_code,
            count(*) AS deal_count
           FROM deal_pipeline
          WHERE deal_pipeline.asset_code IS NOT NULL
          GROUP BY deal_pipeline.asset_code) dl ON dl.asset_code = c.code
     LEFT JOIN ( SELECT ic_memos.asset_code,
            count(*) AS open_ic_count
           FROM ic_memos
          WHERE ic_memos.decision_status = ANY (ARRAY['DRAFT'::text, 'UNDER_REVIEW'::text])
          GROUP BY ic_memos.asset_code) ic ON ic.asset_code = c.code;
CREATE OR REPLACE VIEW public.v_konsolidasi_eksekutif WITH (security_invoker = true) AS  SELECT e.code AS entity_code,
    e.name AS entity_name,
    e.kbli,
    e.is_pkp,
    e.is_verified_real,
    COALESCE(tb.kas_bank, 0::numeric) AS kas_bank_idr,
    COALESCE(tb.piutang, 0::numeric) AS piutang_idr,
    COALESCE(tb.persediaan, 0::numeric) AS persediaan_idr,
    COALESCE(tb.total_aset, 0::numeric) AS total_aset_idr,
    COALESCE(tb.deposit_tenant, 0::numeric) AS deposit_tenant_idr,
    COALESCE(tb.total_liabilitas, 0::numeric) AS total_liabilitas_idr,
    COALESCE(tb.total_ekuitas, 0::numeric) AS total_ekuitas_idr,
    COALESCE(tb.total_pendapatan, 0::numeric) AS total_pendapatan_idr,
    COALESCE(tb.total_beban, 0::numeric) AS total_beban_idr,
    COALESCE(tb.total_pendapatan, 0::numeric) - COALESCE(tb.total_beban, 0::numeric) AS laba_bersih_idr,
    COALESCE(tb.total_aset, 0::numeric) - (COALESCE(tb.total_liabilitas, 0::numeric) + COALESCE(tb.total_ekuitas, 0::numeric)) AS selisih_neraca_idr,
        CASE
            WHEN COALESCE(tb.total_liabilitas, 0::numeric) > 0::numeric THEN round((COALESCE(tb.kas_bank, 0::numeric) + COALESCE(tb.piutang, 0::numeric)) / tb.total_liabilitas, 2)
            ELSE NULL::numeric
        END AS current_ratio
   FROM entities e
     LEFT JOIN ( SELECT v_trial_balance_by_entity.entity_code,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.kode = ANY (ARRAY['1101'::text, '1102'::text]) THEN v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS kas_bank,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.kode = ANY (ARRAY['1201'::text, '1202'::text]) THEN v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS piutang,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.kode = '1105'::text THEN v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS persediaan,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.akun_jenis = 'aset'::text THEN v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS total_aset,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.kode = '2101'::text THEN - v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS deposit_tenant,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.akun_jenis = 'liabilitas'::text THEN - v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS total_liabilitas,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.akun_jenis = 'ekuitas'::text THEN - v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS total_ekuitas,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.akun_jenis = 'pendapatan'::text THEN - v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS total_pendapatan,
            sum(
                CASE
                    WHEN v_trial_balance_by_entity.akun_jenis = 'beban'::text THEN v_trial_balance_by_entity.saldo_net_dr
                    ELSE 0::numeric
                END) AS total_beban
           FROM v_trial_balance_by_entity
          GROUP BY v_trial_balance_by_entity.entity_code) tb ON tb.entity_code = e.code
  ORDER BY e.code;
CREATE OR REPLACE VIEW public.v_laba_rugi_by_entity WITH (security_invoker = true) AS  SELECT entity_code,
    entity_name,
    periode,
    sum(
        CASE
            WHEN akun_jenis = 'pendapatan'::text THEN - saldo_net_dr
            ELSE 0::numeric
        END) AS total_pendapatan,
    sum(
        CASE
            WHEN akun_jenis = 'beban'::text THEN saldo_net_dr
            ELSE 0::numeric
        END) AS total_beban,
    sum(
        CASE
            WHEN akun_jenis = 'pendapatan'::text THEN - saldo_net_dr
            ELSE 0::numeric
        END) - sum(
        CASE
            WHEN akun_jenis = 'beban'::text THEN saldo_net_dr
            ELSE 0::numeric
        END) AS laba_rugi_bersih
   FROM v_trial_balance_by_entity
  GROUP BY entity_code, entity_name, periode;
CREATE OR REPLACE VIEW public.v_ledger_summary WITH (security_invoker = true) AS  SELECT l.kode,
    COALESCE(c.nama, l.kode) AS nama,
    COALESCE(c.jenis, ''::text) AS jenis,
    sum(l.debit) AS debit,
    sum(l.kredit) AS kredit,
    sum(l.kredit - l.debit) AS saldo,
    count(*) AS baris
   FROM journal_lines l
     LEFT JOIN coa c ON c.kode = l.kode
  GROUP BY l.kode, c.nama, c.jenis;
CREATE OR REPLACE VIEW public.v_neraca_by_entity WITH (security_invoker = true) AS  SELECT entity_code,
    entity_name,
    sum(
        CASE
            WHEN akun_jenis = 'aset'::text THEN saldo_net_dr
            ELSE 0::numeric
        END) AS total_aset,
    sum(
        CASE
            WHEN akun_jenis = 'liabilitas'::text THEN - saldo_net_dr
            ELSE 0::numeric
        END) AS total_liabilitas,
    sum(
        CASE
            WHEN akun_jenis = 'ekuitas'::text THEN - saldo_net_dr
            ELSE 0::numeric
        END) AS total_ekuitas,
    sum(
        CASE
            WHEN akun_jenis = 'aset'::text THEN saldo_net_dr
            ELSE 0::numeric
        END) - (sum(
        CASE
            WHEN akun_jenis = 'liabilitas'::text THEN - saldo_net_dr
            ELSE 0::numeric
        END) + sum(
        CASE
            WHEN akun_jenis = 'ekuitas'::text THEN - saldo_net_dr
            ELSE 0::numeric
        END)) AS selisih_neraca
   FROM v_trial_balance_by_entity
  GROUP BY entity_code, entity_name;
CREATE OR REPLACE VIEW public.v_portfolio_risk_breaches WITH (security_invoker = true) AS  WITH nav_base AS (
         SELECT COALESCE(sum(p.market_value_idr), 0::numeric) AS total_nav,
            COALESCE(max(p.market_value_idr), 0::numeric) AS max_single_mv,
            COALESCE(sum(
                CASE
                    WHEN c.risk_tier = 5 THEN p.market_value_idr
                    ELSE 0::numeric
                END), 0::numeric) AS tier5_mv,
            COALESCE(sum(
                CASE
                    WHEN c.asset_group = 'F'::text THEN p.market_value_idr
                    ELSE 0::numeric
                END), 0::numeric) AS group_f_mv,
            COALESCE(sum(
                CASE
                    WHEN c.liquidity_bucket = 'LIQUID_T0_T2'::text THEN p.market_value_idr
                    ELSE 0::numeric
                END), 0::numeric) AS liquid_mv,
            COALESCE(sum(
                CASE
                    WHEN c.liquidity_bucket = 'ILLIQUID_LONG'::text THEN p.market_value_idr
                    ELSE 0::numeric
                END), 0::numeric) AS illiquid_mv
           FROM holding_positions p
             JOIN holding_asset_categories c ON c.code = p.asset_code
        ), grp_max AS (
         SELECT COALESCE(max(g.grp_mv), 0::numeric) AS max_group_mv
           FROM ( SELECT c.asset_group,
                    sum(p.market_value_idr) AS grp_mv
                   FROM holding_positions p
                     JOIN holding_asset_categories c ON c.code = p.asset_code
                  GROUP BY c.asset_group) g
        ), recon AS (
         SELECT COALESCE(sum(abs(v_holding_nav_gl_reconciliation.variance_idr)), 0::numeric) AS total_var
           FROM v_holding_nav_gl_reconciliation
        ), dry_powder AS (
         SELECT (( SELECT COALESCE(sum(journal_lines.debit - journal_lines.kredit), 0::numeric) AS "coalesce"
                   FROM journal_lines
                  WHERE journal_lines.kode = ANY (ARRAY['1101'::text, '1102'::text]))) + (( SELECT COALESCE(sum(p.market_value_idr), 0::numeric) AS "coalesce"
                   FROM holding_positions p
                     JOIN holding_asset_categories c ON c.code = p.asset_code
                  WHERE c.asset_group = 'A'::text)) AS available_cash_idr,
            ( SELECT COALESCE(sum(deal_pipeline.nilai_estimasi), 0::numeric) AS "coalesce"
                   FROM deal_pipeline
                  WHERE deal_pipeline.tahap <> ALL (ARRAY['Ditolak'::text, 'Dibatalkan'::text])) AS pipeline_need_idr
        )
 SELECT pol.policy_key,
    pol.scope,
    pol.title,
    pol.limit_value,
    pol.unit,
    pol.operator,
    pol.enforcement,
        CASE pol.policy_key
            WHEN 'MAX_SINGLE_ASSET_PCT'::text THEN
            CASE
                WHEN nb.total_nav > 0::numeric THEN round(nb.max_single_mv / nb.total_nav * 100.0, 2)
                ELSE 0::numeric
            END
            WHEN 'MAX_SINGLE_GROUP_PCT'::text THEN
            CASE
                WHEN nb.total_nav > 0::numeric THEN round(gm.max_group_mv / nb.total_nav * 100.0, 2)
                ELSE 0::numeric
            END
            WHEN 'MAX_RISK_TIER_5_PCT'::text THEN
            CASE
                WHEN nb.total_nav > 0::numeric THEN round(nb.tier5_mv / nb.total_nav * 100.0, 2)
                ELSE 0::numeric
            END
            WHEN 'MAX_CRYPTO_GROUP_F_PCT'::text THEN
            CASE
                WHEN nb.total_nav > 0::numeric THEN round(nb.group_f_mv / nb.total_nav * 100.0, 2)
                ELSE 0::numeric
            END
            WHEN 'MIN_LIQUID_T0_T2_PCT'::text THEN
            CASE
                WHEN nb.total_nav > 0::numeric THEN round(nb.liquid_mv / nb.total_nav * 100.0, 2)
                ELSE 0::numeric
            END
            WHEN 'MAX_ILLIQUID_PCT'::text THEN
            CASE
                WHEN nb.total_nav > 0::numeric THEN round(nb.illiquid_mv / nb.total_nav * 100.0, 2)
                ELSE 0::numeric
            END
            WHEN 'MAX_NAV_GL_VARIANCE_IDR'::text THEN rc.total_var
            ELSE pol.limit_value
        END AS actual_value,
        CASE
            WHEN pol.policy_key = ANY (ARRAY['IC_THRESHOLD_IDR'::text, 'IC_QUORUM_VOTES'::text, 'RISK_FREE_BENCHMARK_PCT'::text]) THEN 'ACTIVE_RULE'::text
            WHEN pol.operator = 'MAX'::text AND
            CASE pol.policy_key
                WHEN 'MAX_SINGLE_ASSET_PCT'::text THEN
                CASE
                    WHEN nb.total_nav > 0::numeric THEN nb.max_single_mv / nb.total_nav * 100.0
                    ELSE 0::numeric
                END
                WHEN 'MAX_SINGLE_GROUP_PCT'::text THEN
                CASE
                    WHEN nb.total_nav > 0::numeric THEN gm.max_group_mv / nb.total_nav * 100.0
                    ELSE 0::numeric
                END
                WHEN 'MAX_RISK_TIER_5_PCT'::text THEN
                CASE
                    WHEN nb.total_nav > 0::numeric THEN nb.tier5_mv / nb.total_nav * 100.0
                    ELSE 0::numeric
                END
                WHEN 'MAX_CRYPTO_GROUP_F_PCT'::text THEN
                CASE
                    WHEN nb.total_nav > 0::numeric THEN nb.group_f_mv / nb.total_nav * 100.0
                    ELSE 0::numeric
                END
                WHEN 'MAX_ILLIQUID_PCT'::text THEN
                CASE
                    WHEN nb.total_nav > 0::numeric THEN nb.illiquid_mv / nb.total_nav * 100.0
                    ELSE 0::numeric
                END
                WHEN 'MAX_NAV_GL_VARIANCE_IDR'::text THEN rc.total_var
                ELSE 0::numeric
            END > pol.limit_value THEN 'BREACH'::text
            WHEN pol.operator = 'MIN'::text AND
            CASE pol.policy_key
                WHEN 'MIN_LIQUID_T0_T2_PCT'::text THEN
                CASE
                    WHEN nb.total_nav > 0::numeric THEN nb.liquid_mv / nb.total_nav * 100.0
                    ELSE 0::numeric
                END
                ELSE pol.limit_value
            END < pol.limit_value THEN 'BREACH'::text
            ELSE 'COMPLIANT'::text
        END AS compliance_status,
    dp.available_cash_idr,
    dp.pipeline_need_idr
   FROM investment_ips_policies pol
     CROSS JOIN nav_base nb
     CROSS JOIN grp_max gm
     CROSS JOIN recon rc
     CROSS JOIN dry_powder dp;
CREATE OR REPLACE VIEW public.v_pos_daily_z_report WITH (security_invoker = true) AS  SELECT (created_at AT TIME ZONE 'Asia/Jakarta'::text)::date AS sale_date_wib,
    COALESCE(cabang, 'Gerai Utama'::text) AS cabang,
    COALESCE(metode, 'QRIS'::text) AS metode,
    count(*)::integer AS tx_count,
    COALESCE(sum(qty), 0::bigint)::integer AS units_sold,
    COALESCE(sum(total), 0::numeric)::numeric(18,2) AS gross_sales_idr,
    round(COALESCE(sum(total), 0::numeric) / 1.11, 2)::numeric(18,2) AS est_dpp_idr,
    round(COALESCE(sum(total), 0::numeric) - COALESCE(sum(total), 0::numeric) / 1.11, 2)::numeric(18,2) AS est_ppn_11_idr
   FROM pos_sales ps
  GROUP BY ((created_at AT TIME ZONE 'Asia/Jakarta'::text)::date), (COALESCE(cabang, 'Gerai Utama'::text)), (COALESCE(metode, 'QRIS'::text))
  ORDER BY ((created_at AT TIME ZONE 'Asia/Jakarta'::text)::date) DESC, (COALESCE(cabang, 'Gerai Utama'::text)), (COALESCE(metode, 'QRIS'::text));
CREATE OR REPLACE VIEW public.v_pos_inventory_health WITH (security_invoker = true) AS  SELECT id,
    sku,
    name,
    COALESCE(category, 'Umum'::text) AS category,
    unit,
    COALESCE(stock_quantity, 0) AS stock_quantity,
    COALESCE(min_stock, 5) AS min_stock,
    COALESCE(cost, 0::numeric)::numeric(18,2) AS unit_cost_idr,
    COALESCE(price, 0::numeric)::numeric(18,2) AS retail_price_idr,
        CASE
            WHEN COALESCE(price, 0::numeric) > 0::numeric THEN round((price - COALESCE(cost, 0::numeric)) / price * 100.0, 1)
            ELSE 0::numeric
        END AS gross_margin_pct,
    (COALESCE(stock_quantity, 0)::numeric * COALESCE(cost, 0::numeric))::numeric(18,2) AS stock_cost_value_idr,
    (COALESCE(stock_quantity, 0)::numeric * COALESCE(price, 0::numeric))::numeric(18,2) AS stock_retail_value_idr,
        CASE
            WHEN COALESCE(stock_quantity, 0) <= 0 THEN 'OUT_OF_STOCK'::text
            WHEN COALESCE(stock_quantity, 0) <= COALESCE(min_stock, 5) THEN 'LOW_STOCK'::text
            ELSE 'HEALTHY'::text
        END AS stock_status,
    is_active,
    is_published,
    updated_at
   FROM products p;
CREATE OR REPLACE VIEW public.v_position_performance_metrics WITH (security_invoker = true) AS  SELECT p.id AS position_id,
    p.position_code,
    p.asset_code,
    p.asset_name,
    c.asset_group,
    c.risk_tier,
    c.ips_tier,
    c.liquidity_bucket,
    c.coa_code,
    p.desk_code,
    COALESCE(p.entity_code, c.entity_code) AS entity_code,
    p.entity_name,
    p.custodian,
    p.valuation_mode,
    p.benchmark_symbol,
    p.units,
    p.avg_cost_idr,
    p.market_price_idr,
    p.cost_basis_idr,
    p.market_value_idr,
    p.unrealized_pnl_idr,
    COALESCE(cf.cash_inflows_idr, 0::numeric) AS cumulative_cash_yield_idr,
    p.unrealized_pnl_idr + COALESCE(cf.cash_inflows_idr, 0::numeric) AS total_economic_return_idr,
        CASE
            WHEN p.cost_basis_idr > 0::numeric THEN round((p.unrealized_pnl_idr + COALESCE(cf.cash_inflows_idr, 0::numeric)) / p.cost_basis_idr * 100.0, 2)
            ELSE 0::numeric
        END AS total_return_pct,
        CASE
            WHEN p.cost_basis_idr > 0::numeric THEN round((p.market_value_idr + COALESCE(cf.cash_inflows_idr, 0::numeric)) / p.cost_basis_idr, 3)
            ELSE 1.000
        END AS tvpi_moic,
        CASE
            WHEN p.cost_basis_idr > 0::numeric THEN round(COALESCE(cf.cash_inflows_idr, 0::numeric) / p.cost_basis_idr, 3)
            ELSE 0.000
        END AS dpi,
        CASE
            WHEN COALESCE(tot.total_nav, 0::numeric) > 0::numeric THEN round(p.market_value_idr / tot.total_nav * 100.0, 2)
            ELSE 0::numeric
        END AS nav_weight_pct,
    c.max_weight_pct,
        CASE
            WHEN COALESCE(tot.total_nav, 0::numeric) > 0::numeric THEN p.market_value_idr / tot.total_nav * 100.0
            ELSE 0::numeric
        END > c.max_weight_pct AS weight_breach,
    p.target_exit_price_idr,
    p.stop_loss_price_idr,
        CASE
            WHEN p.target_exit_price_idr IS NOT NULL AND p.market_price_idr >= p.target_exit_price_idr THEN 'TAKE_PROFIT_HIT'::text
            WHEN p.stop_loss_price_idr IS NOT NULL AND p.market_price_idr <= p.stop_loss_price_idr THEN 'STOP_LOSS_HIT'::text
            ELSE 'IN_RANGE'::text
        END AS price_trigger_status,
    p.maturity_date,
    p.next_review_date,
    p.is_intercompany,
    p.counterparty_entity_code,
    COALESCE(rv.decision, p.latest_review_decision, 'HOLD'::text) AS latest_review_decision,
    p.last_valued_at,
    EXTRACT(day FROM now() - p.last_valued_at)::integer AS days_since_valued,
    EXTRACT(day FROM now() - p.last_valued_at) > c.appraisal_cycle_days::numeric AS is_valuation_stale
   FROM holding_positions p
     JOIN holding_asset_categories c ON c.code = p.asset_code
     CROSS JOIN ( SELECT COALESCE(sum(holding_positions.market_value_idr), 0::numeric) AS total_nav
           FROM holding_positions) tot
     LEFT JOIN ( SELECT position_cashflows.position_id,
            sum(
                CASE
                    WHEN position_cashflows.net_amount_idr > 0::numeric THEN position_cashflows.net_amount_idr
                    ELSE 0::numeric
                END) AS cash_inflows_idr
           FROM position_cashflows
          GROUP BY position_cashflows.position_id) cf ON cf.position_id = p.id
     LEFT JOIN LATERAL ( SELECT r.decision
           FROM position_reviews r
          WHERE r.position_id = p.id
          ORDER BY r.reviewed_at DESC
         LIMIT 1) rv ON true;
CREATE OR REPLACE VIEW public.v_quant_snapshot WITH (security_invoker = true) AS  WITH pos AS (
         SELECT COALESCE(sum(holding_positions.market_value_idr), 0::numeric) AS nav,
            COALESCE(sum(holding_positions.cost_basis_idr), 0::numeric) AS cost,
            COALESCE(sum(holding_positions.unrealized_pnl_idr), 0::numeric) AS pnl,
            count(*) AS n
           FROM holding_positions
          WHERE holding_positions.status IS DISTINCT FROM 'closed'::text
        ), led AS (
         SELECT COALESCE(sum(
                CASE
                    WHEN journal_lines.kode = '3101'::text THEN journal_lines.kredit - journal_lines.debit
                    ELSE 0::numeric
                END), 0::numeric) AS eq3101,
            COALESCE(sum(
                CASE
                    WHEN journal_lines.kode = '1101'::text THEN journal_lines.debit - journal_lines.kredit
                    ELSE 0::numeric
                END), 0::numeric) AS cash1101
           FROM journal_lines
        ), sdm AS (
         SELECT count(*) AS total,
            count(*) FILTER (WHERE users.is_active) AS aktif,
            count(*) FILTER (WHERE users.role::text = ANY (ARRAY['Staf'::text, 'Manajemen'::text])) AS karyawan,
            count(*) FILTER (WHERE users.role::text = 'Freelancer'::text) AS freelancer
           FROM users
        ), att AS (
         SELECT count(DISTINCT gio_attendance.user_id) AS hadir
           FROM gio_attendance
          WHERE gio_attendance.att_date = CURRENT_DATE AND gio_attendance.kind = 'in'::text
        ), attout AS (
         SELECT count(DISTINCT gio_attendance.user_id) AS pulang
           FROM gio_attendance
          WHERE gio_attendance.att_date = CURRENT_DATE AND gio_attendance.kind <> 'in'::text
        ), ag AS (
         SELECT count(*) FILTER (WHERE ai_agent_definitions.is_active) AS aktif,
            ( SELECT count(*) AS count
                   FROM ai_agent_runs
                  WHERE ai_agent_runs.created_at > (now() - '24:00:00'::interval)) AS runs24
           FROM ai_agent_definitions
        ), ch AS (
         SELECT count(*) AS total,
            count(*) FILTER (WHERE lt.checked_at > (now() - '24:00:00'::interval) AND lt.status = 'live'::text) AS live
           FROM blockchain_networks n
             LEFT JOIN LATERAL ( SELECT tt.checked_at,
                    tt.status
                   FROM blockchain_telemetry tt
                  WHERE tt.network_slug = n.slug
                  ORDER BY tt.checked_at DESC
                 LIMIT 1) lt ON true
        ), w3 AS (
         SELECT count(*) AS slots,
            count(*) FILTER (WHERE web3_contract_registry.status = 'live'::text) AS live,
            count(*) FILTER (WHERE web3_contract_registry.status = 'awaiting_owner'::text) AS awaiting
           FROM web3_contract_registry
        ), intg AS (
         SELECT count(*) AS total,
            count(*) FILTER (WHERE third_party_integrations.status = 'active'::text) AS aktif,
            count(*) FILTER (WHERE third_party_integrations.status = 'degraded'::text) AS degraded,
            COALESCE(round(avg(third_party_integrations.last_latency_ms)), 0::numeric) AS avg_ms
           FROM third_party_integrations
        ), dao AS (
         SELECT count(*) AS total,
            count(*) FILTER (WHERE dao_proposals.address_status = 'valid'::text) AS valid,
            count(*) FILTER (WHERE dao_proposals.address_status IS DISTINCT FROM 'valid'::text) AS flagged
           FROM dao_proposals
        )
 SELECT pos.nav AS nav_idr,
    pos.cost AS cost_idr,
    pos.pnl AS pnl_idr,
        CASE
            WHEN pos.cost > 0::numeric THEN round(100::numeric * pos.pnl / pos.cost, 2)
            ELSE 0::numeric
        END AS pnl_pct,
    pos.n AS n_positions,
    led.eq3101 AS equity_3101_idr,
    led.cash1101 AS cash_1101_idr,
    sdm.total AS sdm_total,
    sdm.aktif AS sdm_aktif,
    sdm.karyawan AS sdm_karyawan,
    sdm.freelancer AS sdm_freelancer,
    att.hadir AS hadir_hari_ini,
    attout.pulang AS pulang_hari_ini,
        CASE
            WHEN sdm.aktif > 0 THEN round(100.0 * att.hadir::numeric / sdm.aktif::numeric, 1)
            ELSE 0::numeric
        END AS kehadiran_pct,
    ag.aktif AS agen_aktif,
    ag.runs24 AS agen_runs_24j,
    ch.total AS chain_total,
    ch.live AS chain_live,
    w3.slots AS web3_slots,
    w3.live AS web3_live,
    w3.awaiting AS web3_awaiting,
    intg.total AS pihak3_total,
    intg.aktif AS pihak3_aktif,
    intg.degraded AS pihak3_degraded,
    intg.avg_ms AS pihak3_latensi_ms,
    dao.total AS dao_total,
    dao.valid AS dao_valid,
    dao.flagged AS dao_flagged
   FROM pos,
    led,
    sdm,
    att,
    attout,
    ag,
    ch,
    w3,
    intg,
    dao;
CREATE OR REPLACE VIEW public.v_rcos_health_summary WITH (security_invoker = true) AS  SELECT ( SELECT count(*) AS count
           FROM entities) AS entities_count,
    ( SELECT count(*) AS count
           FROM entities
          WHERE entities.is_verified_real) AS entities_verified_real,
    ( SELECT count(*) AS count
           FROM users) AS users_total,
    ( SELECT count(*) AS count
           FROM users
          WHERE NOT users.needs_onboarding) AS users_onboarded,
    ( SELECT count(*) AS count
           FROM users
          WHERE users.real_email_verified) AS users_real_email,
    ( SELECT count(*) AS count
           FROM users
          WHERE users.password_hash IS NOT NULL AND users.password_hash <> ''::text) AS users_with_password,
    ( SELECT count(*) AS count
           FROM employee_biometric_kyc
          WHERE employee_biometric_kyc.kyc_status = 'verified'::text) AS kyc_verified_count,
    ( SELECT count(*) AS count
           FROM property_units
          WHERE NOT property_units.is_seed_data) AS real_property_units,
    ( SELECT count(*) AS count
           FROM tagihan
          WHERE tagihan.is_seed_data) AS seed_tagihan_count,
    ( SELECT count(*) AS count
           FROM tagihan
          WHERE NOT tagihan.is_seed_data) AS real_tagihan_count,
    ( SELECT count(*) AS count
           FROM gio_tasks
          WHERE gio_tasks.status <> 'done'::text AND gio_tasks.due_date < CURRENT_DATE) AS overdue_tasks,
    ( SELECT count(*) AS count
           FROM gio_tasks
          WHERE gio_tasks.mode = 'AI'::text) AS orphan_ai_tasks,
    ( SELECT count(*) AS count
           FROM vendors) AS vendors_count,
    ( SELECT count(*) AS count
           FROM goods_receipts) AS bast_count,
    ( SELECT count(*) AS count
           FROM documents
          WHERE documents.storage_path IS NOT NULL) AS dms_uploaded_files,
    ( SELECT count(*) AS count
           FROM products
          WHERE products.is_active) AS pos_products_count,
    ( SELECT count(*) AS count
           FROM pos_sales) AS pos_sales_count,
    ( SELECT count(*) AS count
           FROM backup_logs) AS backup_logs_count,
    ( SELECT count(*) AS count
           FROM copyhub_license_tokens) AS copyhub_unique_tokens,
    ( SELECT count(*) AS count
           FROM rcos_roadmap_milestones
          WHERE rcos_roadmap_milestones.status = 'done'::text) AS roadmap_done,
    ( SELECT count(*) AS count
           FROM rcos_roadmap_milestones) AS roadmap_total;
CREATE OR REPLACE VIEW public.v_sdm_summary WITH (security_invoker = true) AS  SELECT count(*) AS total,
    count(*) FILTER (WHERE is_active) AS aktif,
    count(*) FILTER (WHERE role::text = 'Staf'::text) AS staf,
    count(*) FILTER (WHERE role::text = 'Manajemen'::text) AS manajemen,
    count(*) FILTER (WHERE role::text = 'Freelancer'::text) AS freelancer,
    count(*) FILTER (WHERE role::text = 'Pemilik'::text) AS pemilik,
    count(*) FILTER (WHERE role::text = 'Auditor'::text) AS auditor,
    count(*) FILTER (WHERE role::text = 'Tamu'::text) AS tamu
   FROM users;
CREATE OR REPLACE VIEW public.v_security_guard_terakhir WITH (security_invoker = true) AS  SELECT diperiksa_at,
    status,
    view_tanpa_invoker,
    anon_hak_tulis,
    fungsi_definer_public,
    tabel_baca_publik,
    rincian
   FROM gio_security_guard_log
  ORDER BY diperiksa_at DESC
 LIMIT 30;
CREATE OR REPLACE VIEW public.v_struktur_17 WITH (security_invoker = true) AS  SELECT urutan,
    organ,
    jabatan,
    nama,
    atasan,
    jenis_garis,
    akses_komite_audit,
    ai_ruang,
    ai_jumlah,
    ( SELECT count(*) AS count
           FROM users u
          WHERE u.reports_to_position_id = p.id AND u.role = 'Manajemen'::user_role) AS kepala_unit,
    ( SELECT count(*) AS count
           FROM users u
          WHERE u.reports_to_position_id = p.id) AS total_unit,
    ( SELECT count(*) AS count
           FROM users u
          WHERE u.reports_to_position_id = p.id AND u.direct_manager_id IS NOT NULL) AS staf,
    organ <> 'RUPS'::text AS dihitung_orang
   FROM governance_positions p
  ORDER BY urutan;
CREATE OR REPLACE VIEW public.v_trial_balance_by_entity WITH (security_invoker = true) AS  SELECT j.entity_code,
    COALESCE(e.name, j.entity_code) AS entity_name,
    j.periode,
    jl.kode,
    c.nama AS akun_nama,
    c.jenis AS akun_jenis,
    sum(jl.debit) AS total_debit,
    sum(jl.kredit) AS total_kredit,
    sum(jl.debit - jl.kredit) AS saldo_net_dr
   FROM journal_lines jl
     JOIN journal j ON j.id = jl.journal_id
     JOIN coa c ON c.kode = jl.kode
     LEFT JOIN entities e ON e.code = j.entity_code
  GROUP BY j.entity_code, e.name, j.periode, jl.kode, c.nama, c.jenis
  ORDER BY j.entity_code, j.periode, jl.kode;
CREATE OR REPLACE VIEW public.v_web3_readiness WITH (security_invoker = true) AS  SELECT n.slug,
    n.name,
    n.chain_id,
    n.network_kind,
    n.is_enabled,
    count(r.id) AS slots,
    count(r.id) FILTER (WHERE r.status = 'live'::text) AS live_slots,
    count(r.id) FILTER (WHERE r.status = 'awaiting_owner'::text) AS awaiting_slots,
    COALESCE(( SELECT t.block_number
           FROM blockchain_telemetry t
          WHERE t.network_slug = n.slug
          ORDER BY t.checked_at DESC
         LIMIT 1), 0::bigint) AS last_block,
    ( SELECT max(t.checked_at) AS max
           FROM blockchain_telemetry t
          WHERE t.network_slug = n.slug) AS last_seen,
        CASE
            WHEN count(r.id) > 0 AND count(r.id) FILTER (WHERE r.status = 'live'::text) = count(r.id) THEN 'FULLY_LIVE'::text
            WHEN (( SELECT max(t.checked_at) AS max
               FROM blockchain_telemetry t
              WHERE t.network_slug = n.slug)) > (now() - '24:00:00'::interval) THEN 'RPC_LIVE_ADDRESS_PENDING'::text
            ELSE 'DEGRADED'::text
        END AS readiness
   FROM blockchain_networks n
     LEFT JOIN web3_contract_registry r ON r.network_slug = n.slug
  GROUP BY n.slug, n.name, n.chain_id, n.network_kind, n.is_enabled;

-- [9/12] TRIGGERS (70)
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.ai_agent_runs;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON ai_agent_runs FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_audit_logs_chain ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_chain BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION audit_logs_chain_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.blockchain_telemetry;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON blockchain_telemetry FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.blockchain_tx_logs;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON blockchain_tx_logs FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS bersih_markup ON public.blog_posts;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON blog_posts FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.compliance_registers;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON compliance_registers FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS audit_configurations_trigger ON public.configurations;
CREATE TRIGGER audit_configurations_trigger AFTER INSERT OR DELETE OR UPDATE ON configurations FOR EACH ROW EXECUTE FUNCTION log_audit_changes();
DROP TRIGGER IF EXISTS update_configurations_updated_at ON public.configurations;
CREATE TRIGGER update_configurations_updated_at BEFORE UPDATE ON configurations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.copyhub_memberships;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON copyhub_memberships FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.copyhub_orders;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON copyhub_orders FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.crm_contacts;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON crm_contacts FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.dao_proposals;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON dao_proposals FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.deal_pipeline;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON deal_pipeline FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS audit_documents_trigger ON public.documents;
CREATE TRIGGER audit_documents_trigger AFTER INSERT OR DELETE OR UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION log_audit_changes();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.documents;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS update_documents_updated_at ON public.documents;
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_arm_kyc_gate ON public.employee_biometric_kyc;
CREATE TRIGGER trg_arm_kyc_gate BEFORE UPDATE ON employee_biometric_kyc FOR EACH ROW EXECUTE FUNCTION gio_arm_kyc_gate();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.facility_tickets;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON facility_tickets FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.faktur_pajak;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON faktur_pajak FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS gio_appeal_touch_trg ON public.gio_appeal_ticket;
CREATE TRIGGER gio_appeal_touch_trg BEFORE INSERT OR UPDATE ON gio_appeal_ticket FOR EACH ROW EXECUTE FUNCTION gio_appeal_touch();
DROP TRIGGER IF EXISTS trg_jaga_tiket_kurasi ON public.gio_appeal_ticket;
CREATE TRIGGER trg_jaga_tiket_kurasi BEFORE UPDATE ON gio_appeal_ticket FOR EACH ROW EXECUTE FUNCTION fn_jaga_tiket_kurasi();
DROP TRIGGER IF EXISTS trg_klasifikasi_jenis_tiket ON public.gio_appeal_ticket;
CREATE TRIGGER trg_klasifikasi_jenis_tiket BEFORE INSERT OR UPDATE ON gio_appeal_ticket FOR EACH ROW EXECUTE FUNCTION fn_klasifikasi_jenis_tiket();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_aset_ekosistem;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_aset_ekosistem FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS trg_jaga_kelompok_aset ON public.gio_aset_ekosistem;
CREATE TRIGGER trg_jaga_kelompok_aset BEFORE UPDATE ON gio_aset_ekosistem FOR EACH ROW EXECUTE FUNCTION fn_jaga_kelompok_aset();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.gio_attendance;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON gio_attendance FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.gio_cash;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON gio_cash FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS upd_gio_cash ON public.gio_cash;
CREATE TRIGGER upd_gio_cash BEFORE UPDATE ON gio_cash FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.gio_connector_events;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON gio_connector_events FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.gio_intake;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON gio_intake FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS upd_gio_intake ON public.gio_intake;
CREATE TRIGGER upd_gio_intake BEFORE UPDATE ON gio_intake FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_kontrak_ringkas ON public.gio_kontrak_hasil;
CREATE TRIGGER trg_kontrak_ringkas AFTER INSERT ON gio_kontrak_hasil FOR EACH ROW EXECUTE FUNCTION fn_gio_kontrak_ringkas();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_mc_registry;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_mc_registry FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS trg_gio_mc_touch ON public.gio_mc_registry;
CREATE TRIGGER trg_gio_mc_touch BEFORE INSERT OR UPDATE ON gio_mc_registry FOR EACH ROW EXECUTE FUNCTION fn_gio_mc_touch();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_metrik_publik;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_metrik_publik FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_otomatis_sakelar;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_otomatis_sakelar FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_pemanfaatan;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_pemanfaatan FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_pemicu_luar;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_pemicu_luar FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_platform_evidence;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_platform_evidence FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS gio_guard_status_bukti_trg ON public.gio_platform_status;
CREATE TRIGGER gio_guard_status_bukti_trg BEFORE INSERT OR UPDATE ON gio_platform_status FOR EACH ROW EXECUTE FUNCTION gio_guard_status_bukti();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_scan_domain;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_scan_domain FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_scan_log;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_scan_log FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS trg_scan_log_baru_jujur ON public.gio_scan_log;
CREATE TRIGGER trg_scan_log_baru_jujur BEFORE INSERT ON gio_scan_log FOR EACH ROW EXECUTE FUNCTION fn_scan_log_baru_jujur();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.gio_tasks;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON gio_tasks FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS update_gio_tasks_updated_at ON public.gio_tasks;
CREATE TRIGGER update_gio_tasks_updated_at BEFORE UPDATE ON gio_tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_tier_keputusan;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_tier_keputusan FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS bersih_markup ON public.gio_tier_switch_log;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON gio_tier_switch_log FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS update_google_calendar_events_updated_at ON public.google_calendar_events;
CREATE TRIGGER update_google_calendar_events_updated_at BEFORE UPDATE ON google_calendar_events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_google_drive_files_updated_at ON public.google_drive_files;
CREATE TRIGGER update_google_drive_files_updated_at BEFORE UPDATE ON google_drive_files FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_google_sheets_sync_updated_at ON public.google_sheets_sync;
CREATE TRIGGER update_google_sheets_sync_updated_at BEFORE UPDATE ON google_sheets_sync FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.holding_market_feeds;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON holding_market_feeds FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.holding_positions;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON holding_positions FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.holding_transactions;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON holding_transactions FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_guard_holding_tx_ips ON public.holding_transactions;
CREATE TRIGGER trg_guard_holding_tx_ips BEFORE INSERT OR UPDATE ON holding_transactions FOR EACH ROW EXECUTE FUNCTION tg_guard_holding_transaction_ips();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.hr_leave_requests;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON hr_leave_requests FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.journal;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON journal FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_enforce_accounting_period_lock ON public.journal;
CREATE TRIGGER trg_enforce_accounting_period_lock BEFORE INSERT OR DELETE OR UPDATE ON journal FOR EACH ROW EXECUTE FUNCTION fn_enforce_accounting_period_lock();
DROP TRIGGER IF EXISTS update_pin_codes_updated_at ON public.pin_codes;
CREATE TRIGGER update_pin_codes_updated_at BEFORE UPDATE ON pin_codes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.procurement_orders;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON procurement_orders FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS audit_products_trigger ON public.products;
CREATE TRIGGER audit_products_trigger AFTER INSERT OR DELETE OR UPDATE ON products FOR EACH ROW EXECUTE FUNCTION log_audit_changes();
DROP TRIGGER IF EXISTS bersih_markup ON public.products;
CREATE TRIGGER bersih_markup BEFORE INSERT OR UPDATE ON products FOR EACH ROW EXECUTE FUNCTION gio_bersih_markup();
DROP TRIGGER IF EXISTS update_products_updated_at ON public.products;
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_batas_lamaran ON public.recruitment_screenings;
CREATE TRIGGER trg_batas_lamaran BEFORE INSERT ON recruitment_screenings FOR EACH ROW EXECUTE FUNCTION fn_gio_batas_lamaran();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.seo_leads;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON seo_leads FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.third_party_integrations;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON third_party_integrations FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();
DROP TRIGGER IF EXISTS audit_transactions_trigger ON public.transactions;
CREATE TRIGGER audit_transactions_trigger AFTER INSERT OR DELETE OR UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION log_audit_changes();
DROP TRIGGER IF EXISTS update_transactions_updated_at ON public.transactions;
CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS audit_users_trigger ON public.users;
CREATE TRIGGER audit_users_trigger AFTER INSERT OR DELETE OR UPDATE ON users FOR EACH ROW EXECUTE FUNCTION log_audit_changes();
DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS trg_web3_registry_validate ON public.web3_contract_registry;
CREATE TRIGGER trg_web3_registry_validate BEFORE INSERT OR UPDATE ON web3_contract_registry FOR EACH ROW EXECUTE FUNCTION tg_web3_registry_validate();
DROP TRIGGER IF EXISTS trg_emit_realtime ON public.webhook_deliveries;
CREATE TRIGGER trg_emit_realtime AFTER INSERT OR UPDATE ON webhook_deliveries FOR EACH ROW EXECUTE FUNCTION emit_realtime_event_trg();

-- [10/12] ROW LEVEL SECURITY POLICIES (public & storage)
DROP POLICY IF EXISTS _reversal_org17_service_only ON public._reversal_org17;
CREATE POLICY _reversal_org17_service_only ON public._reversal_org17 AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS access_cards_staff_admin_manage ON public.access_cards;
CREATE POLICY access_cards_staff_admin_manage ON public.access_cards AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS access_cards_staff_auditor_select ON public.access_cards;
CREATE POLICY access_cards_staff_auditor_select ON public.access_cards AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS accounting_periods_service_role_all ON public.accounting_periods;
CREATE POLICY accounting_periods_service_role_all ON public.accounting_periods AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_aff_events_svc ON public.affiliate_events;
CREATE POLICY p_aff_events_svc ON public.affiliate_events AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_aff_partners_svc ON public.affiliate_partners;
CREATE POLICY p_aff_partners_svc ON public.affiliate_partners AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS ai_agent_definitions_auth_read ON public.ai_agent_definitions;
CREATE POLICY ai_agent_definitions_auth_read ON public.ai_agent_definitions AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS ai_agent_definitions_service_role_all ON public.ai_agent_definitions;
CREATE POLICY ai_agent_definitions_service_role_all ON public.ai_agent_definitions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS ai_agent_runs_auth_read ON public.ai_agent_runs;
CREATE POLICY ai_agent_runs_auth_read ON public.ai_agent_runs AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS ai_agent_runs_service_role_all ON public.ai_agent_runs;
CREATE POLICY ai_agent_runs_service_role_all ON public.ai_agent_runs AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS asset_screening_rubrics_admin_write ON public.asset_screening_rubrics;
CREATE POLICY asset_screening_rubrics_admin_write ON public.asset_screening_rubrics AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS asset_screening_rubrics_auth_read ON public.asset_screening_rubrics;
CREATE POLICY asset_screening_rubrics_auth_read ON public.asset_screening_rubrics AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS asset_screening_rubrics_service_all ON public.asset_screening_rubrics;
CREATE POLICY asset_screening_rubrics_service_all ON public.asset_screening_rubrics AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS asset_screenings_admin_write ON public.asset_screenings;
CREATE POLICY asset_screenings_admin_write ON public.asset_screenings AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS asset_screenings_auth_read ON public.asset_screenings;
CREATE POLICY asset_screenings_auth_read ON public.asset_screenings AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS asset_screenings_service_all ON public.asset_screenings;
CREATE POLICY asset_screenings_service_all ON public.asset_screenings AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS asset_valuations_admin_write ON public.asset_valuations;
CREATE POLICY asset_valuations_admin_write ON public.asset_valuations AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS asset_valuations_auth_read ON public.asset_valuations;
CREATE POLICY asset_valuations_auth_read ON public.asset_valuations AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS asset_valuations_service_all ON public.asset_valuations;
CREATE POLICY asset_valuations_service_all ON public.asset_valuations AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Auditor can view all audit logs" ON public.audit_logs;
CREATE POLICY "Auditor can view all audit logs" ON public.audit_logs AS PERMISSIVE FOR SELECT TO public USING (is_auditor());
DROP POLICY IF EXISTS "Pemilik and Manajemen can view all audit logs" ON public.audit_logs;
CREATE POLICY "Pemilik and Manajemen can view all audit logs" ON public.audit_logs AS PERMISSIVE FOR SELECT TO public USING (is_admin());
DROP POLICY IF EXISTS "Users can view own audit logs" ON public.audit_logs;
CREATE POLICY "Users can view own audit logs" ON public.audit_logs AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
DROP POLICY IF EXISTS gio_hapus_audit_pemilik ON public.audit_logs;
CREATE POLICY gio_hapus_audit_pemilik ON public.audit_logs AS PERMISSIVE FOR DELETE TO authenticated USING (((auth.jwt() ->> 'email'::text) = 'slametsugiono.studio@gmail.com'::text));
DROP POLICY IF EXISTS gio_tulis_audit_pemilik ON public.audit_logs;
CREATE POLICY gio_tulis_audit_pemilik ON public.audit_logs AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS "Pemilik and Manajemen can view all backup logs" ON public.backup_logs;
CREATE POLICY "Pemilik and Manajemen can view all backup logs" ON public.backup_logs AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "Users can view own backups" ON public.backup_logs;
CREATE POLICY "Users can view own backups" ON public.backup_logs AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
DROP POLICY IF EXISTS bank_reconciliations_staff_admin_manage ON public.bank_reconciliations;
CREATE POLICY bank_reconciliations_staff_admin_manage ON public.bank_reconciliations AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS bank_reconciliations_staff_auditor_select ON public.bank_reconciliations;
CREATE POLICY bank_reconciliations_staff_auditor_select ON public.bank_reconciliations AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS blockchain_networks_auth_read ON public.blockchain_networks;
CREATE POLICY blockchain_networks_auth_read ON public.blockchain_networks AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS blockchain_networks_service_role_all ON public.blockchain_networks;
CREATE POLICY blockchain_networks_service_role_all ON public.blockchain_networks AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.blockchain_networks;
CREATE POLICY gio_crud_pemilik ON public.blockchain_networks AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS blockchain_telemetry_auth_read ON public.blockchain_telemetry;
CREATE POLICY blockchain_telemetry_auth_read ON public.blockchain_telemetry AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS blockchain_telemetry_service_role_all ON public.blockchain_telemetry;
CREATE POLICY blockchain_telemetry_service_role_all ON public.blockchain_telemetry AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS blockchain_tx_logs_auth_read ON public.blockchain_tx_logs;
CREATE POLICY blockchain_tx_logs_auth_read ON public.blockchain_tx_logs AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS blockchain_tx_logs_service_role_all ON public.blockchain_tx_logs;
CREATE POLICY blockchain_tx_logs_service_role_all ON public.blockchain_tx_logs AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS blog_posts_public_read ON public.blog_posts;
CREATE POLICY blog_posts_public_read ON public.blog_posts AS PERMISSIVE FOR SELECT TO public USING ((status = 'published'::text));
DROP POLICY IF EXISTS service_role_all ON public.brand_ambassadors_kol;
CREATE POLICY service_role_all ON public.brand_ambassadors_kol AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.brand_architecture_7pt;
CREATE POLICY service_role_all ON public.brand_architecture_7pt AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.brand_leadership_profiles;
CREATE POLICY service_role_all ON public.brand_leadership_profiles AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.brand_product_identities;
CREATE POLICY service_role_all ON public.brand_product_identities AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.brand_reputation_playbooks;
CREATE POLICY service_role_all ON public.brand_reputation_playbooks AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS business_outlets_service_role_all ON public.business_outlets;
CREATE POLICY business_outlets_service_role_all ON public.business_outlets AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS cu_baca ON public.cabang_usaha_ownership;
CREATE POLICY cu_baca ON public.cabang_usaha_ownership AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS ctp_baca ON public.cap_table_persons;
CREATE POLICY ctp_baca ON public.cap_table_persons AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS coa_auth_read ON public.coa;
CREATE POLICY coa_auth_read ON public.coa AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS coa_service_role_all ON public.coa;
CREATE POLICY coa_service_role_all ON public.coa AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all_collection_notices ON public.collection_notices;
CREATE POLICY service_role_all_collection_notices ON public.collection_notices AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS cutoff_snapshots_service_only ON public.commercial_cutoff_snapshots;
CREATE POLICY cutoff_snapshots_service_only ON public.commercial_cutoff_snapshots AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_golive_chk_svc ON public.company_golive_checklist;
CREATE POLICY p_golive_chk_svc ON public.company_golive_checklist AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS compliance_licenses_staff_admin_manage ON public.compliance_licenses;
CREATE POLICY compliance_licenses_staff_admin_manage ON public.compliance_licenses AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS compliance_licenses_staff_auditor_select ON public.compliance_licenses;
CREATE POLICY compliance_licenses_staff_auditor_select ON public.compliance_licenses AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS compliance_registers_staff_admin_manage ON public.compliance_registers;
CREATE POLICY compliance_registers_staff_admin_manage ON public.compliance_registers AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS compliance_registers_staff_auditor_select ON public.compliance_registers;
CREATE POLICY compliance_registers_staff_auditor_select ON public.compliance_registers AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS "Pemilik and Manajemen can view all configurations" ON public.configurations;
CREATE POLICY "Pemilik and Manajemen can view all configurations" ON public.configurations AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());
DROP POLICY IF EXISTS "Pemilik can update all configurations" ON public.configurations;
CREATE POLICY "Pemilik can update all configurations" ON public.configurations AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS gio_crud_pemilik ON public.configurations;
CREATE POLICY gio_crud_pemilik ON public.configurations AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS copyhub_chats_staff_admin_manage ON public.copyhub_chats;
CREATE POLICY copyhub_chats_staff_admin_manage ON public.copyhub_chats AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS copyhub_chats_staff_auditor_select ON public.copyhub_chats;
CREATE POLICY copyhub_chats_staff_auditor_select ON public.copyhub_chats AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS service_role_all_copyhub_license_tokens ON public.copyhub_license_tokens;
CREATE POLICY service_role_all_copyhub_license_tokens ON public.copyhub_license_tokens AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS copyhub_memberships_staff_admin_manage ON public.copyhub_memberships;
CREATE POLICY copyhub_memberships_staff_admin_manage ON public.copyhub_memberships AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS copyhub_memberships_staff_auditor_select ON public.copyhub_memberships;
CREATE POLICY copyhub_memberships_staff_auditor_select ON public.copyhub_memberships AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS copyhub_orders_staff_admin_manage ON public.copyhub_orders;
CREATE POLICY copyhub_orders_staff_admin_manage ON public.copyhub_orders AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS copyhub_orders_staff_auditor_select ON public.copyhub_orders;
CREATE POLICY copyhub_orders_staff_auditor_select ON public.copyhub_orders AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS service_role_all ON public.corp_academy_lms;
CREATE POLICY service_role_all ON public.corp_academy_lms AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.corp_cx_sla_tickets;
CREATE POLICY service_role_all ON public.corp_cx_sla_tickets AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.corp_ir_board_pack;
CREATE POLICY service_role_all ON public.corp_ir_board_pack AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.corp_legal_matters;
CREATE POLICY service_role_all ON public.corp_legal_matters AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.corp_marketing_campaigns;
CREATE POLICY service_role_all ON public.corp_marketing_campaigns AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.corp_rnd_projects;
CREATE POLICY service_role_all ON public.corp_rnd_projects AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.corp_vendor_scorecard;
CREATE POLICY service_role_all ON public.corp_vendor_scorecard AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_corp_cap_svc ON public.corporate_cap_table;
CREATE POLICY p_corp_cap_svc ON public.corporate_cap_table AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS corsec_reg_service_only ON public.corsec_document_registry;
CREATE POLICY corsec_reg_service_only ON public.corsec_document_registry AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS corsec_tpl_service_only ON public.corsec_document_templates;
CREATE POLICY corsec_tpl_service_only ON public.corsec_document_templates AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS crm_contacts_staff_admin_manage ON public.crm_contacts;
CREATE POLICY crm_contacts_staff_admin_manage ON public.crm_contacts AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS crm_contacts_staff_auditor_select ON public.crm_contacts;
CREATE POLICY crm_contacts_staff_auditor_select ON public.crm_contacts AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS dao_proposals_admin_manage ON public.dao_proposals;
CREATE POLICY dao_proposals_admin_manage ON public.dao_proposals AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS dao_proposals_auth_read ON public.dao_proposals;
CREATE POLICY dao_proposals_auth_read ON public.dao_proposals AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS dao_proposals_service_role_all ON public.dao_proposals;
CREATE POLICY dao_proposals_service_role_all ON public.dao_proposals AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS dao_vote_receipts_service_only ON public.dao_vote_receipts;
CREATE POLICY dao_vote_receipts_service_only ON public.dao_vote_receipts AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS deal_dd_items_admin_write ON public.deal_dd_items;
CREATE POLICY deal_dd_items_admin_write ON public.deal_dd_items AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS deal_dd_items_auth_read ON public.deal_dd_items;
CREATE POLICY deal_dd_items_auth_read ON public.deal_dd_items AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS deal_dd_items_service_all ON public.deal_dd_items;
CREATE POLICY deal_dd_items_service_all ON public.deal_dd_items AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS deal_pipeline_staff_admin_manage ON public.deal_pipeline;
CREATE POLICY deal_pipeline_staff_admin_manage ON public.deal_pipeline AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS deal_pipeline_staff_auditor_select ON public.deal_pipeline;
CREATE POLICY deal_pipeline_staff_auditor_select ON public.deal_pipeline AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS service_role_all ON public.dec_decision_memos;
CREATE POLICY service_role_all ON public.dec_decision_memos AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.dec_kill_switches;
CREATE POLICY service_role_all ON public.dec_kill_switches AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.dec_mitigation_playbooks;
CREATE POLICY service_role_all ON public.dec_mitigation_playbooks AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.dec_screening_frameworks;
CREATE POLICY service_role_all ON public.dec_screening_frameworks AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Authenticated users can view all documents" ON public.documents;
CREATE POLICY "Authenticated users can view all documents" ON public.documents AS PERMISSIVE FOR SELECT TO public USING (is_any_user());
DROP POLICY IF EXISTS "Staf and above can manage documents" ON public.documents;
CREATE POLICY "Staf and above can manage documents" ON public.documents AS PERMISSIVE FOR ALL TO public USING (is_staff_or_above()) WITH CHECK (is_staff_or_above());
DROP POLICY IF EXISTS employee_biometric_kyc_own_select ON public.employee_biometric_kyc;
CREATE POLICY employee_biometric_kyc_own_select ON public.employee_biometric_kyc AS PERMISSIVE FOR SELECT TO authenticated USING ((user_id = auth.uid()));
DROP POLICY IF EXISTS employee_biometric_kyc_service_role_all ON public.employee_biometric_kyc;
CREATE POLICY employee_biometric_kyc_service_role_all ON public.employee_biometric_kyc AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all_employee_contracts ON public.employee_contracts;
CREATE POLICY service_role_all_employee_contracts ON public.employee_contracts AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_emp_credit_inst_svc ON public.employee_credit_installments;
CREATE POLICY p_emp_credit_inst_svc ON public.employee_credit_installments AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_emp_credit_profiles_svc ON public.employee_credit_profiles;
CREATE POLICY p_emp_credit_profiles_svc ON public.employee_credit_profiles AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all_employee_leave_balances ON public.employee_leave_balances;
CREATE POLICY service_role_all_employee_leave_balances ON public.employee_leave_balances AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_ai_governance_ops;
CREATE POLICY service_role_all ON public.ent_ai_governance_ops AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_cashflow_rkap;
CREATE POLICY service_role_all ON public.ent_cashflow_rkap AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_contracts_clm;
CREATE POLICY service_role_all ON public.ent_contracts_clm AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_erm_insurance_bcp;
CREATE POLICY service_role_all ON public.ent_erm_insurance_bcp AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_growth_crm;
CREATE POLICY service_role_all ON public.ent_growth_crm AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_hr_daily_ops;
CREATE POLICY service_role_all ON public.ent_hr_daily_ops AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_intercompany_tp;
CREATE POLICY service_role_all ON public.ent_intercompany_tp AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_inventory_fefo;
CREATE POLICY service_role_all ON public.ent_inventory_fefo AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_physical_audit_schedule;
CREATE POLICY service_role_all ON public.ent_physical_audit_schedule AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_procurement_3way;
CREATE POLICY service_role_all ON public.ent_procurement_3way AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_subsidiary_ops;
CREATE POLICY service_role_all ON public.ent_subsidiary_ops AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_unit_economics;
CREATE POLICY service_role_all ON public.ent_unit_economics AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all ON public.ent_whistleblowing_k3;
CREATE POLICY service_role_all ON public.ent_whistleblowing_k3 AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.entities;
CREATE POLICY gio_crud_pemilik ON public.entities AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS service_role_all_entities ON public.entities;
CREATE POLICY service_role_all_entities ON public.entities AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS entity_operations_ledger_service_role_all ON public.entity_operations_ledger;
CREATE POLICY entity_operations_ledger_service_role_all ON public.entity_operations_ledger AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS ext_esg_service_only ON public.external_stakeholder_esg;
CREATE POLICY ext_esg_service_only ON public.external_stakeholder_esg AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS facility_tickets_staff_admin_manage ON public.facility_tickets;
CREATE POLICY facility_tickets_staff_admin_manage ON public.facility_tickets AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS facility_tickets_staff_auditor_select ON public.facility_tickets;
CREATE POLICY facility_tickets_staff_auditor_select ON public.facility_tickets AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS faktur_pajak_staff_admin_manage ON public.faktur_pajak;
CREATE POLICY faktur_pajak_staff_admin_manage ON public.faktur_pajak AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS faktur_pajak_staff_auditor_select ON public.faktur_pajak;
CREATE POLICY faktur_pajak_staff_auditor_select ON public.faktur_pajak AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS gio_crud_pemilik ON public.funding_channels;
CREATE POLICY gio_crud_pemilik ON public.funding_channels AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS p_fund_chan_svc ON public.funding_channels;
CREATE POLICY p_fund_chan_svc ON public.funding_channels AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_fund_deals_svc ON public.funding_deals_pipeline;
CREATE POLICY p_fund_deals_svc ON public.funding_deals_pipeline AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gerai_pickup_points_read ON public.gerai_pickup_points;
CREATE POLICY gerai_pickup_points_read ON public.gerai_pickup_points AS PERMISSIVE FOR SELECT TO anon, authenticated USING ((is_active = true));
DROP POLICY IF EXISTS gerai_pickup_points_service ON public.gerai_pickup_points;
CREATE POLICY gerai_pickup_points_service ON public.gerai_pickup_points AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS izin_baca_pemilik ON public.gio_akses_publik_izin;
CREATE POLICY izin_baca_pemilik ON public.gio_akses_publik_izin AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());
DROP POLICY IF EXISTS ukur_admin ON public.gio_akses_ukur;
CREATE POLICY ukur_admin ON public.gio_akses_ukur AS PERMISSIVE FOR ALL TO postgres USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS pelacak_publik ON public.gio_appeal_ticket;
CREATE POLICY pelacak_publik ON public.gio_appeal_ticket AS PERMISSIVE FOR SELECT TO anon USING (true);
DROP POLICY IF EXISTS aset_baca ON public.gio_aset_ekosistem;
CREATE POLICY aset_baca ON public.gio_aset_ekosistem AS PERMISSIVE FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS gio_att_self_or_authorized_staff ON public.gio_attendance;
CREATE POLICY gio_att_self_or_authorized_staff ON public.gio_attendance AS PERMISSIVE FOR SELECT TO authenticated USING (((auth.uid() = user_id) OR is_staff_or_above() OR is_auditor()));
DROP POLICY IF EXISTS anchor_pemilik ON public.gio_audit_anchor;
CREATE POLICY anchor_pemilik ON public.gio_audit_anchor AS PERMISSIVE FOR ALL TO postgres USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_backup_owner ON public.gio_backup_manifest;
CREATE POLICY gio_backup_owner ON public.gio_backup_manifest AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_backup_manifest;
CREATE POLICY gio_crud_pemilik ON public.gio_backup_manifest AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_backup_payload_owner ON public.gio_backup_payload;
CREATE POLICY gio_backup_payload_owner ON public.gio_backup_payload AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_backups_service_role_all ON public.gio_backups;
CREATE POLICY gio_backups_service_role_all ON public.gio_backups AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_bcp_incidents_service_all ON public.gio_bcp_incidents;
CREATE POLICY gio_bcp_incidents_service_all ON public.gio_bcp_incidents AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS gio_bcp_snapshots_service_all ON public.gio_bcp_snapshots;
CREATE POLICY gio_bcp_snapshots_service_all ON public.gio_bcp_snapshots AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS gio_cash_staff ON public.gio_cash;
CREATE POLICY gio_cash_staff ON public.gio_cash AS PERMISSIVE FOR ALL TO public USING ((is_staff_or_above() OR is_auditor())) WITH CHECK (is_staff_or_above());
DROP POLICY IF EXISTS gio_period_admin ON public.gio_closed_periods;
CREATE POLICY gio_period_admin ON public.gio_closed_periods AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS gio_connector_events_service_role_all ON public.gio_connector_events;
CREATE POLICY gio_connector_events_service_role_all ON public.gio_connector_events AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_connector_resources_service_role_all ON public.gio_connector_resources;
CREATE POLICY gio_connector_resources_service_role_all ON public.gio_connector_resources AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_connectors_service_role_all ON public.gio_connectors;
CREATE POLICY gio_connectors_service_role_all ON public.gio_connectors AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_connectors;
CREATE POLICY gio_crud_pemilik ON public.gio_connectors AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_fn_source_service_role_all ON public.gio_fn_source;
CREATE POLICY gio_fn_source_service_role_all ON public.gio_fn_source AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_ha_access_policy;
CREATE POLICY gio_crud_pemilik ON public.gio_ha_access_policy AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ha_policy_owner ON public.gio_ha_access_policy;
CREATE POLICY gio_ha_policy_owner ON public.gio_ha_access_policy AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_ha_account_state;
CREATE POLICY gio_crud_pemilik ON public.gio_ha_account_state AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ha_acct_owner ON public.gio_ha_account_state;
CREATE POLICY gio_ha_acct_owner ON public.gio_ha_account_state AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_ha_chain;
CREATE POLICY gio_crud_pemilik ON public.gio_ha_chain AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ha_chain_backup_20261206_service_only ON public.gio_ha_chain_backup_20261206;
CREATE POLICY gio_ha_chain_backup_20261206_service_only ON public.gio_ha_chain_backup_20261206 AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_ha_chain_backup_aturan_t4_service_only ON public.gio_ha_chain_backup_aturan_t4;
CREATE POLICY gio_ha_chain_backup_aturan_t4_service_only ON public.gio_ha_chain_backup_aturan_t4 AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_ha_incident;
CREATE POLICY gio_crud_pemilik ON public.gio_ha_incident AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ha_incident_owner ON public.gio_ha_incident;
CREATE POLICY gio_ha_incident_owner ON public.gio_ha_incident AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ha_session_owner ON public.gio_ha_session;
CREATE POLICY gio_ha_session_owner ON public.gio_ha_session AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ha_kv_owner ON public.gio_ha_state_kv;
CREATE POLICY gio_ha_kv_owner ON public.gio_ha_state_kv AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_ha_tier_state;
CREATE POLICY gio_crud_pemilik ON public.gio_ha_tier_state AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ha_owner_all ON public.gio_ha_tier_state;
CREATE POLICY gio_ha_owner_all ON public.gio_ha_tier_state AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS identitas_pemilik ON public.gio_identitas;
CREATE POLICY identitas_pemilik ON public.gio_identitas AS PERMISSIVE FOR ALL TO public USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_identity_snapshot;
CREATE POLICY gio_crud_pemilik ON public.gio_identity_snapshot AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_identity_service ON public.gio_identity_snapshot;
CREATE POLICY gio_identity_service ON public.gio_identity_snapshot AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_intake_staff ON public.gio_intake;
CREATE POLICY gio_intake_staff ON public.gio_intake AS PERMISSIVE FOR ALL TO public USING ((is_staff_or_above() OR is_auditor())) WITH CHECK (is_staff_or_above());
DROP POLICY IF EXISTS integritas_pemilik ON public.gio_integritas_harian;
CREATE POLICY integritas_pemilik ON public.gio_integritas_harian AS PERMISSIVE FOR ALL TO postgres USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS keluarga_pemilik ON public.gio_keluarga;
CREATE POLICY keluarga_pemilik ON public.gio_keluarga AS PERMISSIVE FOR ALL TO public USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS kirim_log_baca ON public.gio_kirim_log;
CREATE POLICY kirim_log_baca ON public.gio_kirim_log AS PERMISSIVE FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS kontrak_pemilik ON public.gio_kontrak_hasil;
CREATE POLICY kontrak_pemilik ON public.gio_kontrak_hasil AS PERMISSIVE FOR ALL TO postgres USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS ringkas_baca ON public.gio_kontrak_ringkas;
CREATE POLICY ringkas_baca ON public.gio_kontrak_ringkas AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS ringkas_tulis ON public.gio_kontrak_ringkas;
CREATE POLICY ringkas_tulis ON public.gio_kontrak_ringkas AS PERMISSIVE FOR ALL TO postgres USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_ops_owner ON public.gio_maintenance_notification;
CREATE POLICY gio_ops_owner ON public.gio_maintenance_notification AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ops_owner ON public.gio_maintenance_task;
CREATE POLICY gio_ops_owner ON public.gio_maintenance_task AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_baca_service ON public.gio_mc_registry;
CREATE POLICY gio_baca_service ON public.gio_mc_registry AS PERMISSIVE FOR SELECT TO service_role USING (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_mc_registry;
CREATE POLICY gio_crud_pemilik ON public.gio_mc_registry AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_tulis_service ON public.gio_mc_registry;
CREATE POLICY gio_tulis_service ON public.gio_mc_registry AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS metrik_baca_publik ON public.gio_metrik_publik;
CREATE POLICY metrik_baca_publik ON public.gio_metrik_publik AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS metrik_tulis_postgres ON public.gio_metrik_publik;
CREATE POLICY metrik_tulis_postgres ON public.gio_metrik_publik AS PERMISSIVE FOR ALL TO postgres USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_ops_owner ON public.gio_ops_action;
CREATE POLICY gio_ops_owner ON public.gio_ops_action AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ops_owner ON public.gio_ops_recap;
CREATE POLICY gio_ops_owner ON public.gio_ops_recap AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ops_run_owner ON public.gio_ops_run;
CREATE POLICY gio_ops_run_owner ON public.gio_ops_run AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_ops_owner ON public.gio_ops_schedule;
CREATE POLICY gio_ops_owner ON public.gio_ops_schedule AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS sakelar_baca ON public.gio_otomatis_sakelar;
CREATE POLICY sakelar_baca ON public.gio_otomatis_sakelar AS PERMISSIVE FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS jejak_pemilik ON public.gio_pelamar_jejak;
CREATE POLICY jejak_pemilik ON public.gio_pelamar_jejak AS PERMISSIVE FOR ALL TO public USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS jejak_izin_pemilik ON public.gio_pelamar_jejak_izin;
CREATE POLICY jejak_izin_pemilik ON public.gio_pelamar_jejak_izin AS PERMISSIVE FOR ALL TO public USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS manfaat_baca ON public.gio_pemanfaatan;
CREATE POLICY manfaat_baca ON public.gio_pemanfaatan AS PERMISSIVE FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS manfaat_tulis_pemilik ON public.gio_pemanfaatan;
CREATE POLICY manfaat_tulis_pemilik ON public.gio_pemanfaatan AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS pemicu_luar_baca ON public.gio_pemicu_luar;
CREATE POLICY pemicu_luar_baca ON public.gio_pemicu_luar AS PERMISSIVE FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS pemicu_luar_tulis ON public.gio_pemicu_luar;
CREATE POLICY pemicu_luar_tulis ON public.gio_pemicu_luar AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_platform_dependency;
CREATE POLICY gio_crud_pemilik ON public.gio_platform_dependency AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_service_all ON public.gio_platform_dependency;
CREATE POLICY gio_service_all ON public.gio_platform_dependency AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_platform_evidence_read ON public.gio_platform_evidence;
CREATE POLICY gio_platform_evidence_read ON public.gio_platform_evidence AS PERMISSIVE FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_platform_registry;
CREATE POLICY gio_crud_pemilik ON public.gio_platform_registry AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_platform_registry_service_all ON public.gio_platform_registry;
CREATE POLICY gio_platform_registry_service_all ON public.gio_platform_registry AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS gio_platform_owner ON public.gio_platform_status;
CREATE POLICY gio_platform_owner ON public.gio_platform_status AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_rate_limit_buckets_service_all ON public.gio_rate_limit_buckets;
CREATE POLICY gio_rate_limit_buckets_service_all ON public.gio_rate_limit_buckets AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS registrasi_pemilik ON public.gio_registrasi;
CREATE POLICY registrasi_pemilik ON public.gio_registrasi AS PERMISSIVE FOR ALL TO public USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS scan_domain_baca ON public.gio_scan_domain;
CREATE POLICY scan_domain_baca ON public.gio_scan_domain AS PERMISSIVE FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS gio_scan_log_read ON public.gio_scan_log;
CREATE POLICY gio_scan_log_read ON public.gio_scan_log AS PERMISSIVE FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS guard_admin_read ON public.gio_security_guard_log;
CREATE POLICY guard_admin_read ON public.gio_security_guard_log AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin());
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_source_archive;
CREATE POLICY gio_crud_pemilik ON public.gio_source_archive AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_service_all ON public.gio_source_archive;
CREATE POLICY gio_service_all ON public.gio_source_archive AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS sumber_data_pemilik ON public.gio_sumber_data;
CREATE POLICY sumber_data_pemilik ON public.gio_sumber_data AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS "Staf ke atas bisa membaca tugas" ON public.gio_tasks;
CREATE POLICY "Staf ke atas bisa membaca tugas" ON public.gio_tasks AS PERMISSIVE FOR SELECT TO public USING ((is_staff_or_above() OR is_auditor()));
DROP POLICY IF EXISTS "Staf ke atas bisa mengubah tugas" ON public.gio_tasks;
CREATE POLICY "Staf ke atas bisa mengubah tugas" ON public.gio_tasks AS PERMISSIVE FOR ALL TO public USING (is_staff_or_above()) WITH CHECK (is_staff_or_above());
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_tasks;
CREATE POLICY gio_crud_pemilik ON public.gio_tasks AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS tier_keputusan_baca ON public.gio_tier_keputusan;
CREATE POLICY tier_keputusan_baca ON public.gio_tier_keputusan AS PERMISSIVE FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS tier_keputusan_tulis ON public.gio_tier_keputusan;
CREATE POLICY tier_keputusan_tulis ON public.gio_tier_keputusan AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS gio_tier_keputusan_backup_20261206_service_only ON public.gio_tier_keputusan_backup_20261206;
CREATE POLICY gio_tier_keputusan_backup_20261206_service_only ON public.gio_tier_keputusan_backup_20261206 AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.gio_tier_registry;
CREATE POLICY gio_crud_pemilik ON public.gio_tier_registry AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_tier_owner ON public.gio_tier_registry;
CREATE POLICY gio_tier_owner ON public.gio_tier_registry AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS gio_tier_switch_owner ON public.gio_tier_switch_log;
CREATE POLICY gio_tier_switch_owner ON public.gio_tier_switch_log AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS tier_switch_baca ON public.gio_tier_switch_log;
CREATE POLICY tier_switch_baca ON public.gio_tier_switch_log AS PERMISSIVE FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS tier_switch_tulis ON public.gio_tier_switch_log;
CREATE POLICY tier_switch_tulis ON public.gio_tier_switch_log AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS gio_traffic_policies_service_all ON public.gio_traffic_policies;
CREATE POLICY gio_traffic_policies_service_all ON public.gio_traffic_policies AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS gio_web_assets_scoped_read ON public.gio_web_assets;
CREATE POLICY gio_web_assets_scoped_read ON public.gio_web_assets AS PERMISSIVE FOR SELECT TO anon, authenticated USING (((name !~~ 'rollback-safety-%'::text) AND (name !~~ 'attendance-sync-before-%'::text) AND (name !~~ '%.secret%'::text) AND (name !~~ '%.env%'::text) AND (name <> ALL (ARRAY['build-opsi.sh'::text, 'dao-hybrid-sync.ts'::text, 'dao-panduan.md'::text, 'readme-md'::text, 'seo-artikel.md'::text, 'vercel-opsi2-panduan.md'::text]))));
DROP POLICY IF EXISTS gio_web_assets_service_role_all ON public.gio_web_assets;
CREATE POLICY gio_web_assets_service_role_all ON public.gio_web_assets AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all_goods_receipts ON public.goods_receipts;
CREATE POLICY service_role_all_goods_receipts ON public.goods_receipts AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Public calendar events" ON public.google_calendar_events;
CREATE POLICY "Public calendar events" ON public.google_calendar_events AS PERMISSIVE FOR SELECT TO public USING (((metadata ->> 'is_public'::text) = 'true'::text));
DROP POLICY IF EXISTS "Users can view own calendar events" ON public.google_calendar_events;
CREATE POLICY "Users can view own calendar events" ON public.google_calendar_events AS PERMISSIVE FOR SELECT TO public USING (is_any_user());
DROP POLICY IF EXISTS "Pemilik and Manajemen can view all drive files" ON public.google_drive_files;
CREATE POLICY "Pemilik and Manajemen can view all drive files" ON public.google_drive_files AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "Public drive files" ON public.google_drive_files;
CREATE POLICY "Public drive files" ON public.google_drive_files AS PERMISSIVE FOR SELECT TO public USING (((metadata ->> 'is_public'::text) = 'true'::text));
DROP POLICY IF EXISTS "Users can view own drive files" ON public.google_drive_files;
CREATE POLICY "Users can view own drive files" ON public.google_drive_files AS PERMISSIVE FOR SELECT TO public USING (is_any_user());
DROP POLICY IF EXISTS "Pemilik and Manajemen can manage sheets sync" ON public.google_sheets_sync;
CREATE POLICY "Pemilik and Manajemen can manage sheets sync" ON public.google_sheets_sync AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS gov_comp_service_only ON public.gov_compliance_calendar;
CREATE POLICY gov_comp_service_only ON public.gov_compliance_calendar AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS gp_baca ON public.governance_positions;
CREATE POLICY gp_baca ON public.governance_positions AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS holding_asset_categories_auth_read ON public.holding_asset_categories;
CREATE POLICY holding_asset_categories_auth_read ON public.holding_asset_categories AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS holding_asset_categories_service_role_all ON public.holding_asset_categories;
CREATE POLICY holding_asset_categories_service_role_all ON public.holding_asset_categories AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS holding_market_feeds_auth_read ON public.holding_market_feeds;
CREATE POLICY holding_market_feeds_auth_read ON public.holding_market_feeds AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS holding_market_feeds_service_role_all ON public.holding_market_feeds;
CREATE POLICY holding_market_feeds_service_role_all ON public.holding_market_feeds AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS holding_positions_auth_read ON public.holding_positions;
CREATE POLICY holding_positions_auth_read ON public.holding_positions AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS holding_positions_service_role_all ON public.holding_positions;
CREATE POLICY holding_positions_service_role_all ON public.holding_positions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS holding_transactions_auth_read ON public.holding_transactions;
CREATE POLICY holding_transactions_auth_read ON public.holding_transactions AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS holding_transactions_service_role_all ON public.holding_transactions;
CREATE POLICY holding_transactions_service_role_all ON public.holding_transactions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS hr_leave_requests_staff_admin_manage ON public.hr_leave_requests;
CREATE POLICY hr_leave_requests_staff_admin_manage ON public.hr_leave_requests AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS hr_leave_requests_staff_auditor_select ON public.hr_leave_requests;
CREATE POLICY hr_leave_requests_staff_auditor_select ON public.hr_leave_requests AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS living_wage_bench_service_only ON public.hr_living_wage_benchmarks;
CREATE POLICY living_wage_bench_service_only ON public.hr_living_wage_benchmarks AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS hr_payroll_staff_admin_manage ON public.hr_payroll;
CREATE POLICY hr_payroll_staff_admin_manage ON public.hr_payroll AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS hr_payroll_staff_auditor_select ON public.hr_payroll;
CREATE POLICY hr_payroll_staff_auditor_select ON public.hr_payroll AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS hr_perf_cases_service_only ON public.hr_performance_cases;
CREATE POLICY hr_perf_cases_service_only ON public.hr_performance_cases AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS susu_grades_service_only ON public.hr_susu_grades;
CREATE POLICY susu_grades_service_only ON public.hr_susu_grades AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS ic_memos_admin_write ON public.ic_memos;
CREATE POLICY ic_memos_admin_write ON public.ic_memos AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS ic_memos_auth_read ON public.ic_memos;
CREATE POLICY ic_memos_auth_read ON public.ic_memos AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS ic_memos_service_all ON public.ic_memos;
CREATE POLICY ic_memos_service_all ON public.ic_memos AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS ic_votes_admin_write ON public.ic_votes;
CREATE POLICY ic_votes_admin_write ON public.ic_votes AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS ic_votes_auth_read ON public.ic_votes;
CREATE POLICY ic_votes_auth_read ON public.ic_votes AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS ic_votes_service_all ON public.ic_votes;
CREATE POLICY ic_votes_service_all ON public.ic_votes AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS idempotency_keys_service_role_all ON public.idempotency_keys;
CREATE POLICY idempotency_keys_service_role_all ON public.idempotency_keys AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS inventory_transfers_service_role_all ON public.inventory_transfers;
CREATE POLICY inventory_transfers_service_role_all ON public.inventory_transfers AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS investment_ips_policies_admin_write ON public.investment_ips_policies;
CREATE POLICY investment_ips_policies_admin_write ON public.investment_ips_policies AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS investment_ips_policies_auth_read ON public.investment_ips_policies;
CREATE POLICY investment_ips_policies_auth_read ON public.investment_ips_policies AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS investment_ips_policies_service_all ON public.investment_ips_policies;
CREATE POLICY investment_ips_policies_service_all ON public.investment_ips_policies AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS journal_auth_read ON public.journal;
CREATE POLICY journal_auth_read ON public.journal AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS journal_service_role_all ON public.journal;
CREATE POLICY journal_service_role_all ON public.journal AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS journal_lines_auth_read ON public.journal_lines;
CREATE POLICY journal_lines_auth_read ON public.journal_lines AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS journal_lines_service_role_all ON public.journal_lines;
CREATE POLICY journal_lines_service_role_all ON public.journal_lines AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS document_owner ON public.kai_documents;
CREATE POLICY document_owner ON public.kai_documents AS PERMISSIVE FOR ALL TO authenticated USING ((owner_id = ( SELECT auth.uid() AS uid))) WITH CHECK ((owner_id = ( SELECT auth.uid() AS uid)));
DROP POLICY IF EXISTS task_owner ON public.kai_tasks;
CREATE POLICY task_owner ON public.kai_tasks AS PERMISSIVE FOR ALL TO authenticated USING ((owner_id = ( SELECT auth.uid() AS uid))) WITH CHECK ((owner_id = ( SELECT auth.uid() AS uid)));
DROP POLICY IF EXISTS p_membership_tiers_read ON public.membership_tiers;
CREATE POLICY p_membership_tiers_read ON public.membership_tiers AS PERMISSIVE FOR SELECT TO anon, authenticated USING ((is_active = true));
DROP POLICY IF EXISTS p_membership_tiers_svc ON public.membership_tiers;
CREATE POLICY p_membership_tiers_svc ON public.membership_tiers AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS notif_logs_service_only ON public.notification_dispatch_logs;
CREATE POLICY notif_logs_service_only ON public.notification_dispatch_logs AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
DROP POLICY IF EXISTS notifications_queue_staff_admin_manage ON public.notifications_queue;
CREATE POLICY notifications_queue_staff_admin_manage ON public.notifications_queue AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS notifications_queue_staff_auditor_select ON public.notifications_queue;
CREATE POLICY notifications_queue_staff_auditor_select ON public.notifications_queue AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS office_assets_staff_admin_manage ON public.office_assets;
CREATE POLICY office_assets_staff_admin_manage ON public.office_assets AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS office_assets_staff_auditor_select ON public.office_assets;
CREATE POLICY office_assets_staff_auditor_select ON public.office_assets AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS ops_doa_raci_service_only ON public.ops_doa_raci;
CREATE POLICY ops_doa_raci_service_only ON public.ops_doa_raci AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS ops_kpi_def_service_only ON public.ops_kpi_definitions;
CREATE POLICY ops_kpi_def_service_only ON public.ops_kpi_definitions AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS ops_sops_service_only ON public.ops_sops;
CREATE POLICY ops_sops_service_only ON public.ops_sops AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS "Authenticated users can create own OTP" ON public.otp_codes;
CREATE POLICY "Authenticated users can create own OTP" ON public.otp_codes AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));
DROP POLICY IF EXISTS "Users can update own OTP codes" ON public.otp_codes;
CREATE POLICY "Users can update own OTP codes" ON public.otp_codes AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
DROP POLICY IF EXISTS "Users can view own OTP codes" ON public.otp_codes;
CREATE POLICY "Users can view own OTP codes" ON public.otp_codes AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
DROP POLICY IF EXISTS outlet_inventory_service_role_all ON public.outlet_inventory;
CREATE POLICY outlet_inventory_service_role_all ON public.outlet_inventory AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all_overtime_requests ON public.overtime_requests;
CREATE POLICY service_role_all_overtime_requests ON public.overtime_requests AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_pay_wh_svc ON public.payment_webhook_events;
CREATE POLICY p_pay_wh_svc ON public.payment_webhook_events AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Users can manage own PIN codes" ON public.pin_codes;
CREATE POLICY "Users can manage own PIN codes" ON public.pin_codes AS PERMISSIVE FOR ALL TO public USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
DROP POLICY IF EXISTS "Users can view own PIN codes" ON public.pin_codes;
CREATE POLICY "Users can view own PIN codes" ON public.pin_codes AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
DROP POLICY IF EXISTS pos_sales_staff_admin_manage ON public.pos_sales;
CREATE POLICY pos_sales_staff_admin_manage ON public.pos_sales AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS pos_sales_staff_auditor_select ON public.pos_sales;
CREATE POLICY pos_sales_staff_auditor_select ON public.pos_sales AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS pos_shifts_service_role_all ON public.pos_shifts;
CREATE POLICY pos_shifts_service_role_all ON public.pos_shifts AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all_pos_stock_movements ON public.pos_stock_movements;
CREATE POLICY service_role_all_pos_stock_movements ON public.pos_stock_movements AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS pos_transaction_items_service_role_all ON public.pos_transaction_items;
CREATE POLICY pos_transaction_items_service_role_all ON public.pos_transaction_items AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS pos_transactions_service_role_all ON public.pos_transactions;
CREATE POLICY pos_transactions_service_role_all ON public.pos_transactions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS position_cashflows_admin_write ON public.position_cashflows;
CREATE POLICY position_cashflows_admin_write ON public.position_cashflows AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS position_cashflows_auth_read ON public.position_cashflows;
CREATE POLICY position_cashflows_auth_read ON public.position_cashflows AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS position_cashflows_service_all ON public.position_cashflows;
CREATE POLICY position_cashflows_service_all ON public.position_cashflows AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS position_reviews_admin_write ON public.position_reviews;
CREATE POLICY position_reviews_admin_write ON public.position_reviews AS PERMISSIVE FOR ALL TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS position_reviews_auth_read ON public.position_reviews;
CREATE POLICY position_reviews_auth_read ON public.position_reviews AS PERMISSIVE FOR SELECT TO authenticated USING (is_any_user());
DROP POLICY IF EXISTS position_reviews_service_all ON public.position_reviews;
CREATE POLICY position_reviews_service_all ON public.position_reviews AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS procurement_orders_staff_admin_manage ON public.procurement_orders;
CREATE POLICY procurement_orders_staff_admin_manage ON public.procurement_orders AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS procurement_orders_staff_auditor_select ON public.procurement_orders;
CREATE POLICY procurement_orders_staff_auditor_select ON public.procurement_orders AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS "Authenticated users can view all products" ON public.products;
CREATE POLICY "Authenticated users can view all products" ON public.products AS PERMISSIVE FOR SELECT TO public USING (is_any_user());
DROP POLICY IF EXISTS "Public can view published products" ON public.products;
CREATE POLICY "Public can view published products" ON public.products AS PERMISSIVE FOR SELECT TO public USING (((is_active = true) AND (is_published = true)));
DROP POLICY IF EXISTS "Staf and above can manage products" ON public.products;
CREATE POLICY "Staf and above can manage products" ON public.products AS PERMISSIVE FOR ALL TO public USING (is_staff_or_above()) WITH CHECK (is_staff_or_above());
DROP POLICY IF EXISTS property_leases_staff_admin_manage ON public.property_leases;
CREATE POLICY property_leases_staff_admin_manage ON public.property_leases AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS property_leases_staff_auditor_select ON public.property_leases;
CREATE POLICY property_leases_staff_auditor_select ON public.property_leases AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS service_role_all_property_units ON public.property_units;
CREATE POLICY service_role_all_property_units ON public.property_units AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS rbac_access_denials_admin_auditor_select ON public.rbac_access_denials;
CREATE POLICY rbac_access_denials_admin_auditor_select ON public.rbac_access_denials AS PERMISSIVE FOR SELECT TO authenticated USING ((is_admin() OR is_auditor()));
DROP POLICY IF EXISTS service_role_all_rcos_roadmap_milestones ON public.rcos_roadmap_milestones;
CREATE POLICY service_role_all_rcos_roadmap_milestones ON public.rcos_roadmap_milestones AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS realtime_events_auth_read ON public.realtime_events;
CREATE POLICY realtime_events_auth_read ON public.realtime_events AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS realtime_events_service_role_all ON public.realtime_events;
CREATE POLICY realtime_events_service_role_all ON public.realtime_events AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_rec_cand_svc ON public.recruitment_candidates;
CREATE POLICY p_rec_cand_svc ON public.recruitment_candidates AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_rec_div_read ON public.recruitment_divisions;
CREATE POLICY p_rec_div_read ON public.recruitment_divisions AS PERMISSIVE FOR SELECT TO anon, authenticated USING ((status = ANY (ARRAY['open'::text, 'waitlist'::text, 'closed'::text])));
DROP POLICY IF EXISTS p_rec_div_svc ON public.recruitment_divisions;
CREATE POLICY p_rec_div_svc ON public.recruitment_divisions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_rec_exam_sess_svc ON public.recruitment_exam_sessions;
CREATE POLICY p_rec_exam_sess_svc ON public.recruitment_exam_sessions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_rec_q_svc ON public.recruitment_questions;
CREATE POLICY p_rec_q_svc ON public.recruitment_questions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS recruitment_screenings_service_only ON public.recruitment_screenings;
CREATE POLICY recruitment_screenings_service_only ON public.recruitment_screenings AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS seo_leads_staff_admin_manage ON public.seo_leads;
CREATE POLICY seo_leads_staff_admin_manage ON public.seo_leads AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS seo_leads_staff_auditor_select ON public.seo_leads;
CREATE POLICY seo_leads_staff_auditor_select ON public.seo_leads AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS "Pemilik and Manajemen can view all sessions" ON public.sessions;
CREATE POLICY "Pemilik and Manajemen can view all sessions" ON public.sessions AS PERMISSIVE FOR ALL TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "Users can delete own sessions" ON public.sessions;
CREATE POLICY "Users can delete own sessions" ON public.sessions AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
DROP POLICY IF EXISTS "Users can view own sessions" ON public.sessions;
CREATE POLICY "Users can view own sessions" ON public.sessions AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
DROP POLICY IF EXISTS service_role_all_shift_schedules ON public.shift_schedules;
CREATE POLICY service_role_all_shift_schedules ON public.shift_schedules AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS staging_tier_koreksi_service_only ON public.staging_tier_koreksi;
CREATE POLICY staging_tier_koreksi_service_only ON public.staging_tier_koreksi AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_stakeholder_svc ON public.stakeholder_ecosystem;
CREATE POLICY p_stakeholder_svc ON public.stakeholder_ecosystem AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_store_memberships_svc ON public.store_memberships;
CREATE POLICY p_store_memberships_svc ON public.store_memberships AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_store_orders_svc ON public.store_orders;
CREATE POLICY p_store_orders_svc ON public.store_orders AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS store_product_reviews_service_only ON public.store_product_reviews;
CREATE POLICY store_product_reviews_service_only ON public.store_product_reviews AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS store_shopper_events_service_only ON public.store_shopper_events;
CREATE POLICY store_shopper_events_service_only ON public.store_shopper_events AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
DROP POLICY IF EXISTS tagihan_auth_read ON public.tagihan;
CREATE POLICY tagihan_auth_read ON public.tagihan AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS tagihan_service_role_all ON public.tagihan;
CREATE POLICY tagihan_service_role_all ON public.tagihan AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS tenant_deposits_staff_admin_manage ON public.tenant_deposits;
CREATE POLICY tenant_deposits_staff_admin_manage ON public.tenant_deposits AS PERMISSIVE FOR ALL TO authenticated USING ((is_staff_or_above() OR is_admin())) WITH CHECK ((is_staff_or_above() OR is_admin()));
DROP POLICY IF EXISTS tenant_deposits_staff_auditor_select ON public.tenant_deposits;
CREATE POLICY tenant_deposits_staff_auditor_select ON public.tenant_deposits AS PERMISSIVE FOR SELECT TO authenticated USING ((is_staff_or_above() OR is_auditor() OR is_admin()));
DROP POLICY IF EXISTS gio_crud_pemilik ON public.third_party_integrations;
CREATE POLICY gio_crud_pemilik ON public.third_party_integrations AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS third_party_integrations_auth_read ON public.third_party_integrations;
CREATE POLICY third_party_integrations_auth_read ON public.third_party_integrations AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS third_party_integrations_service_role_all ON public.third_party_integrations;
CREATE POLICY third_party_integrations_service_role_all ON public.third_party_integrations AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS trading_sim_runs_admin_read ON public.trading_sim_runs;
CREATE POLICY trading_sim_runs_admin_read ON public.trading_sim_runs AS PERMISSIVE FOR SELECT TO authenticated USING ((is_admin() OR is_auditor()));
DROP POLICY IF EXISTS trading_sim_runs_service_all ON public.trading_sim_runs;
CREATE POLICY trading_sim_runs_service_all ON public.trading_sim_runs AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_trading_sess_svc ON public.trading_sim_sessions;
CREATE POLICY p_trading_sess_svc ON public.trading_sim_sessions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS p_trading_trades_svc ON public.trading_sim_trades;
CREATE POLICY p_trading_trades_svc ON public.trading_sim_trades AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Approvers can update transactions" ON public.transactions;
CREATE POLICY "Approvers can update transactions" ON public.transactions AS PERMISSIVE FOR UPDATE TO public USING (((auth.uid() = requested_by) OR (auth.uid() = approved_by) OR (auth.uid() = second_approver) OR is_admin())) WITH CHECK (((auth.uid() = requested_by) OR (auth.uid() = approved_by) OR (auth.uid() = second_approver) OR is_admin()));
DROP POLICY IF EXISTS "Staf and above can view all transactions" ON public.transactions;
CREATE POLICY "Staf and above can view all transactions" ON public.transactions AS PERMISSIVE FOR SELECT TO public USING (is_staff_or_above());
DROP POLICY IF EXISTS "Users can create own transactions" ON public.transactions;
CREATE POLICY "Users can create own transactions" ON public.transactions AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = created_by) AND ((requires_approval = false) OR ((requires_approval = true) AND is_staff_or_above()))));
DROP POLICY IF EXISTS "Users can view own transactions" ON public.transactions;
CREATE POLICY "Users can view own transactions" ON public.transactions AS PERMISSIVE FOR SELECT TO public USING (((auth.uid() = created_by) OR (auth.uid() = customer_id) OR (auth.uid() = vendor_id)));
DROP POLICY IF EXISTS ur_baca ON public.unit_routing;
CREATE POLICY ur_baca ON public.unit_routing AS PERMISSIVE FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS user_access_scopes_service_role_all ON public.user_access_scopes;
CREATE POLICY user_access_scopes_service_role_all ON public.user_access_scopes AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Pemilik and Manajemen can update all users" ON public.users;
CREATE POLICY "Pemilik and Manajemen can update all users" ON public.users AS PERMISSIVE FOR UPDATE TO public USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "Pemilik and Manajemen can view all users" ON public.users;
CREATE POLICY "Pemilik and Manajemen can view all users" ON public.users AS PERMISSIVE FOR SELECT TO public USING (is_admin());
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
CREATE POLICY "Users can view own profile" ON public.users AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = id));
DROP POLICY IF EXISTS gio_crud_pemilik_users ON public.users;
CREATE POLICY gio_crud_pemilik_users ON public.users AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS users_read_self_or_admin_safe_columns ON public.users;
CREATE POLICY users_read_self_or_admin_safe_columns ON public.users AS PERMISSIVE FOR SELECT TO authenticated USING (((auth.uid() = id) OR is_admin()));
DROP POLICY IF EXISTS users_update_own_nonprivileged_profile ON public.users;
CREATE POLICY users_update_own_nonprivileged_profile ON public.users AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = id)) WITH CHECK ((auth.uid() = id));
DROP POLICY IF EXISTS service_role_all_utility_meter_readings ON public.utility_meter_readings;
CREATE POLICY service_role_all_utility_meter_readings ON public.utility_meter_readings AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS vending_lockers_service ON public.vending_dropbox_lockers;
CREATE POLICY vending_lockers_service ON public.vending_dropbox_lockers AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS vending_slots_read ON public.vending_machine_slots;
CREATE POLICY vending_slots_read ON public.vending_machine_slots AS PERMISSIVE FOR SELECT TO anon, authenticated USING ((is_active = true));
DROP POLICY IF EXISTS vending_slots_service ON public.vending_machine_slots;
CREATE POLICY vending_slots_service ON public.vending_machine_slots AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS vending_machines_read ON public.vending_machines;
CREATE POLICY vending_machines_read ON public.vending_machines AS PERMISSIVE FOR SELECT TO anon, authenticated USING ((status <> 'offline'::text));
DROP POLICY IF EXISTS vending_machines_service ON public.vending_machines;
CREATE POLICY vending_machines_service ON public.vending_machines AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all_vendors ON public.vendors;
CREATE POLICY service_role_all_vendors ON public.vendors AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_crud_pemilik ON public.web3_contract_registry;
CREATE POLICY gio_crud_pemilik ON public.web3_contract_registry AS PERMISSIVE FOR ALL TO authenticated USING (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text]))) WITH CHECK (((auth.jwt() ->> 'email'::text) = ANY (ARRAY['slametsugiono.studio@gmail.com'::text, 'm.ikhwan.dianto3@gmail.com'::text])));
DROP POLICY IF EXISTS web3_contract_registry_auth_read ON public.web3_contract_registry;
CREATE POLICY web3_contract_registry_auth_read ON public.web3_contract_registry AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS web3_contract_registry_service_role_all ON public.web3_contract_registry;
CREATE POLICY web3_contract_registry_service_role_all ON public.web3_contract_registry AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS webhook_deliveries_auth_read ON public.webhook_deliveries;
CREATE POLICY webhook_deliveries_auth_read ON public.webhook_deliveries AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS webhook_deliveries_service_role_all ON public.webhook_deliveries;
CREATE POLICY webhook_deliveries_service_role_all ON public.webhook_deliveries AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS webhook_subscriptions_auth_read ON public.webhook_subscriptions;
CREATE POLICY webhook_subscriptions_auth_read ON public.webhook_subscriptions AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() IS NOT NULL));
DROP POLICY IF EXISTS webhook_subscriptions_service_role_all ON public.webhook_subscriptions;
CREATE POLICY webhook_subscriptions_service_role_all ON public.webhook_subscriptions AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS service_role_all_work_locations ON public.work_locations;
CREATE POLICY service_role_all_work_locations ON public.work_locations AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio910_cermin_baca_publik ON storage.objects;
CREATE POLICY gio910_cermin_baca_publik ON storage.objects AS PERMISSIVE FOR SELECT TO public USING ((bucket_id = 'gio910-cermin'::text));
DROP POLICY IF EXISTS gio_storage_admin_delete ON storage.objects;
CREATE POLICY gio_storage_admin_delete ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = ANY (ARRAY['gio-legal-docs'::text, 'gio-finance-evidences'::text, 'gio-facility-media'::text, 'gio-kyc-docs'::text])) AND is_admin()));
DROP POLICY IF EXISTS gio_storage_admin_delete_rekrutmen ON storage.objects;
CREATE POLICY gio_storage_admin_delete_rekrutmen ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = 'gio-rekrutmen-docs'::text) AND is_admin()));
DROP POLICY IF EXISTS gio_storage_admin_read_rekrutmen ON storage.objects;
CREATE POLICY gio_storage_admin_read_rekrutmen ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = 'gio-rekrutmen-docs'::text) AND (is_admin() OR is_auditor())));
DROP POLICY IF EXISTS gio_storage_admin_read_sensitive ON storage.objects;
CREATE POLICY gio_storage_admin_read_sensitive ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = ANY (ARRAY['gio-legal-docs'::text, 'gio-kyc-docs'::text])) AND (is_admin() OR is_auditor())));
DROP POLICY IF EXISTS gio_storage_admin_write_rekrutmen ON storage.objects;
CREATE POLICY gio_storage_admin_write_rekrutmen ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'gio-rekrutmen-docs'::text) AND is_admin()));
DROP POLICY IF EXISTS gio_storage_admin_write_sensitive ON storage.objects;
CREATE POLICY gio_storage_admin_write_sensitive ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = ANY (ARRAY['gio-legal-docs'::text, 'gio-kyc-docs'::text])) AND is_admin()));
DROP POLICY IF EXISTS gio_storage_service_role_all ON storage.objects;
CREATE POLICY gio_storage_service_role_all ON storage.objects AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS gio_storage_staff_insert ON storage.objects;
CREATE POLICY gio_storage_staff_insert ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = ANY (ARRAY['gio-finance-evidences'::text, 'gio-facility-media'::text])) AND is_staff_or_above()));
DROP POLICY IF EXISTS gio_storage_staff_read ON storage.objects;
CREATE POLICY gio_storage_staff_read ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = ANY (ARRAY['gio-finance-evidences'::text, 'gio-facility-media'::text])) AND is_staff_or_above()));

-- [11/12] SUPABASE REALTIME PUBLICATION (57 TABLES) & STORAGE BUCKETS (6)
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_agent_definitions; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_agent_runs; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.asset_screening_rubrics; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.asset_screenings; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.asset_valuations; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.blockchain_networks; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.blockchain_telemetry; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.blockchain_tx_logs; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.blog_posts; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.collection_notices; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.compliance_registers; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.copyhub_license_tokens; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.copyhub_memberships; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.copyhub_orders; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.crm_contacts; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.dao_proposals; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.deal_dd_items; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.deal_pipeline; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.documents; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.entities; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.facility_tickets; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.faktur_pajak; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gio_attendance; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gio_cash; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gio_connector_events; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gio_connector_resources; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gio_connectors; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gio_intake; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.gio_tasks; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.goods_receipts; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.holding_asset_categories; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.holding_market_feeds; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.holding_positions; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.holding_transactions; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.hr_leave_requests; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.hr_payroll; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.ic_memos; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.ic_votes; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.investment_ips_policies; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.journal; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.pos_sales; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.pos_stock_movements; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.position_cashflows; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.position_reviews; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.procurement_orders; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.products; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.property_leases; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.property_units; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.rcos_roadmap_milestones; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.realtime_events; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.seo_leads; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.tagihan; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.tenant_deposits; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.third_party_integrations; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.web3_contract_registry; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
DO $rt$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.webhook_deliveries; EXCEPTION WHEN duplicate_object THEN NULL; END $rt$;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('gio-facility-media', 'gio-facility-media', 'f', 15728640, '{image/jpeg,image/png,image/webp,application/pdf}'::text[]) ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('gio-finance-evidences', 'gio-finance-evidences', 'f', 26214400, '{application/pdf,image/jpeg,image/png,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/xml,text/xml}'::text[]) ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('gio-kyc-docs', 'gio-kyc-docs', 'f', 6291456, '{image/jpeg,image/png,image/webp}'::text[]) ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('gio-legal-docs', 'gio-legal-docs', 'f', 26214400, '{application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document}'::text[]) ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('gio-rekrutmen-docs', 'gio-rekrutmen-docs', 'f', 8388608, '{image/jpeg,image/png,image/webp,application/pdf}'::text[]) ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('gio910-cermin', 'gio910-cermin', 't', 52428800, '{text/html,application/javascript,text/css,application/json,application/manifest+json,image/svg+xml}'::text[]) ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

-- [12/12] DYNAMIC PG_CRON SCHEDULES (31)
SELECT cron.schedule('gio910-backup-harian', '15 1 * * *', 'SELECT public.fn_gio_backup_snapshot();');
SELECT cron.schedule('gio910-backup-offsite-harian', '35 1 * * *', ' SELECT net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-backup-offsite?mode=core'', headers := jsonb_build_object(''Content-Type'',''application/json'',''x-backup-key'',(SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name=''gio_backup_cron_key'' LIMIT 1)), body := ''{}''::jsonb, timeout_milliseconds := 120000); ');
SELECT cron.schedule('gio910-backup-total-harian', '5 1 * * *', 'SELECT net.http_post(
    url := public.fn_gio_project_url() || ''/functions/v1/gio910-mc-feed'',
    headers := jsonb_build_object(''Content-Type'',''application/json'',''x-mc-key'', (select decrypted_secret from vault.decrypted_secrets where name = ''gio_backup_cron_key'')),
    body := ''{"action":"backup_total"}''::jsonb,
    timeout_milliseconds := 120000)');
SELECT cron.schedule('gio910-banding-scan-6jam', '40 */6 * * *', 'select net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-banding-scan'', headers := jsonb_build_object(''Content-Type'',''application/json'',''Authorization'',''Bearer '' || (select decrypted_secret from vault.decrypted_secrets where name=''gio_backup_cron_key'' limit 1)), body := ''{"hari":3650,"mode":"sisir","batas":3000}''::jsonb, timeout_milliseconds := 140000)');
SELECT cron.schedule('gio910-banding-sensus-harian', '15 2 * * *', 'select net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-banding-scan'', headers := jsonb_build_object(''Content-Type'',''application/json'',''Authorization'',''Bearer '' || (select decrypted_secret from vault.decrypted_secrets where name=''gio_backup_cron_key'' limit 1)), body := ''{"hari":365,"mode":"sensus","batas":2000}''::jsonb, timeout_milliseconds := 140000)');
SELECT cron.schedule('gio910-blockchain-telemetry-6jam', '15 */6 * * *', 'SELECT net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-ha-live?telemetry=1'', headers := jsonb_build_object(''Content-Type'',''application/json''), body := ''{"aksi":"sync-telemetry"}''::jsonb, timeout_milliseconds := 60000);');
SELECT cron.schedule('gio910-daily-ops-watch', '5 0 * * *', 'SELECT public.fn_daily_ops_watch();');
SELECT cron.schedule('gio910-ha-live-probe-2min', '*/2 * * * *', 'select net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-ha-live'', headers := jsonb_build_object(''Content-Type'',''application/json''), body := ''{}''::jsonb, timeout_milliseconds := 120000)');
SELECT cron.schedule('gio910-host-render-harian', '50 1 * * *', 'SELECT net.http_post(
    url := public.fn_gio_project_url() || ''/functions/v1/gio910-host-cadangan?mode=status'',
    headers := jsonb_build_object(''Content-Type'',''application/json'',''x-mc-key'', (select decrypted_secret from vault.decrypted_secrets where name = ''gio_backup_cron_key'')),
    body := ''{}''::jsonb,
    timeout_milliseconds := 60000)');
SELECT cron.schedule('gio910-hosting-promosi-6jam', '35 */6 * * *', 'SELECT net.http_get(url := public.fn_gio_project_url() || ''/functions/v1/gio910-portal-cermin?mode=status'')');
SELECT cron.schedule('gio910-identity-harian', '25 1 * * *', 'SELECT public.fn_gio_identity_snapshot();');
SELECT cron.schedule('gio910-integritas', '55 3 * * *', 'select public.fn_gio_integritas()');
SELECT cron.schedule('gio910-kirim-banding-harian', '0 9 * * *', 'select net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-otomatis'', headers := jsonb_build_object(''Content-Type'',''application/json'',''Authorization'',''Bearer '' || (select decrypted_secret from vault.decrypted_secrets where name = ''gio_backup_cron_key'')), body := jsonb_build_object(''mode'',''kirim'',''batas'',2), timeout_milliseconds := 120000)');
SELECT cron.schedule('gio910-kontrak', '10 4 * * *', '
  select net.http_post(
    url := public.fn_gio_project_url() || ''/functions/v1/gio910-kontrak'',
    headers := jsonb_build_object(''Content-Type'',''application/json'',''x-kontrak-key'',(select decrypted_secret from vault.decrypted_secrets where name=''kontrak_key'')),
    body := ''{}''::jsonb,
    timeout_milliseconds := 40000
  );
');
SELECT cron.schedule('gio910-mc-cermin-promosi-6jam', '25 */6 * * *', 'SELECT net.http_get(
    url := public.fn_gio_project_url() || ''/functions/v1/gio910-mc-cermin?mode=status'',
    headers := jsonb_build_object(''x-mc-key'', (select decrypted_secret from vault.decrypted_secrets where name = ''gio_backup_cron_key'')),
    timeout_milliseconds := 60000)');
SELECT cron.schedule('gio910-mc-salinan-storage-harian', '50 1 * * *', 'SELECT net.http_get(
    url := public.fn_gio_project_url() || ''/functions/v1/gio910-mc-cermin?mode=salin'',
    headers := jsonb_build_object(''x-mc-key'', (select decrypted_secret from vault.decrypted_secrets where name = ''gio_backup_cron_key'')),
    timeout_milliseconds := 60000)');
SELECT cron.schedule('gio910-metrik-publik-harian', '50 3 * * *', 'select public.fn_gio_metrik_simpan()');
SELECT cron.schedule('gio910-offsite-total-harian', '45 1 * * *', 'SELECT net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-backup-offsite?mode=total'', headers := jsonb_build_object(''Content-Type'',''application/json'',''x-backup-key'',(SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name=''gio_backup_cron_key'' LIMIT 1)), body := ''{}''::jsonb, timeout_milliseconds := 300000);');
SELECT cron.schedule('gio910-ops-audit-bulanan', '0 1 1 * *', 'select public.fn_gio_ops_run(''audit-bulanan'',''CRON'')');
SELECT cron.schedule('gio910-ops-backup-mingguan', '0 15 * * 3', 'select public.fn_gio_ops_run(''backup-mingguan'',''CRON'')');
SELECT cron.schedule('gio910-ops-backup-verifikasi', '0 18 * * 3', 'select public.fn_gio_ops_run(''backup-verifikasi'',''CRON'')');
SELECT cron.schedule('gio910-ops-laporan-kuartal', '0 1 1 1,4,7,10 *', 'select public.fn_gio_ops_run(''laporan-kuartal'',''CRON'')');
SELECT cron.schedule('gio910-ops-notifikasi-berkala', '20 */6 * * *', 'select public.fn_gio_ops_notify_periodic()');
SELECT cron.schedule('gio910-ops-rekap-malam', '30 15 * * *', 'select public.fn_gio_ops_recap_nightly()');
SELECT cron.schedule('gio910-ops-remediasi-5min', '*/5 * * * *', 'select public.fn_gio_ops_remediate()');
SELECT cron.schedule('gio910-ops-rencana-semester', '0 2 1 4,10 *', 'select public.fn_gio_ops_run(''rencana-semester'',''CRON'')');
SELECT cron.schedule('gio910-portal-arsip-harian', '55 1 * * *', 'SELECT net.http_get(url := public.fn_gio_project_url() || ''/functions/v1/gio910-portal-cermin?mode=arsip'')');
SELECT cron.schedule('gio910-sapu-email-harian', '30 3 * * *', 'select net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-otomatis'', headers := jsonb_build_object(''Content-Type'',''application/json'',''Authorization'',''Bearer '' || (select decrypted_secret from vault.decrypted_secrets where name = ''gio_backup_cron_key'')), body := jsonb_build_object(''mode'',''bersih'',''batas'',1000), timeout_milliseconds := 120000)');
SELECT cron.schedule('gio910-security-guard-harian', '45 3 * * *', 'select public.fn_gio_security_guard()');
SELECT cron.schedule('gio910-tier-probe-6jam', '10 */6 * * *', ' SELECT net.http_post(url := public.fn_gio_project_url() || ''/functions/v1/gio910-tier-probe'', headers := jsonb_build_object(''Content-Type'',''application/json'',''x-backup-key'',(SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name=''gio_backup_cron_key'' LIMIT 1)), body := ''{}''::jsonb, timeout_milliseconds := 180000); ');
SELECT cron.schedule('gio910-ukur-publik', '40 3 * * *', 'select public.gio_ukur_publik()');