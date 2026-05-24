BEGIN;

-- =============================================
-- MISS GAMBA - Schéma Supabase complet
-- =============================================

-- Extension UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================
-- TABLES
-- =============================================

CREATE TABLE IF NOT EXISTS candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  age INT NOT NULL CHECK (age >= 18 AND age <= 35),
  bio TEXT,
  photo_url TEXT,
  votes INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vote_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  pack_votes INT NOT NULL,
  amount_xaf INT NOT NULL,
  payment_reference TEXT UNIQUE NOT NULL,
  cinetpay_transaction_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  delta INT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  logo_url TEXT,
  event_name TEXT NOT NULL DEFAULT 'Miss Gamba',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insérer une ligne de paramètres par défaut
INSERT INTO site_settings (event_name) VALUES ('Miss Gamba')
ON CONFLICT DO NOTHING;

-- =============================================
-- FONCTION RPC ATOMIQUE
-- =============================================

CREATE OR REPLACE FUNCTION increment_candidate_votes(p_candidate_id UUID, p_delta INT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE candidates
  SET votes = GREATEST(0, votes + p_delta)
  WHERE id = p_candidate_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Candidate not found: %', p_candidate_id;
  END IF;
END;
$$;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- candidates : lecture publique, écriture service_role
CREATE POLICY "candidates_public_read"
  ON candidates FOR SELECT
  USING (true);

CREATE POLICY "candidates_service_write"
  ON candidates FOR ALL
  USING (auth.role() = 'service_role');

-- site_settings : lecture publique
CREATE POLICY "settings_public_read"
  ON site_settings FOR SELECT
  USING (true);

CREATE POLICY "settings_service_write"
  ON site_settings FOR ALL
  USING (auth.role() = 'service_role');

-- vote_transactions : service_role uniquement
CREATE POLICY "transactions_service_only"
  ON vote_transactions FOR ALL
  USING (auth.role() = 'service_role');

-- admin_adjustments : service_role uniquement
CREATE POLICY "adjustments_service_only"
  ON admin_adjustments FOR ALL
  USING (auth.role() = 'service_role');

-- =============================================
-- REALTIME
-- =============================================

ALTER PUBLICATION supabase_realtime ADD TABLE candidates;

-- =============================================
-- STORAGE BUCKETS
-- =============================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('photos', 'photos', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('settings', 'settings', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Policies storage
CREATE POLICY "photos_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'photos');

CREATE POLICY "photos_service_write"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'photos' AND auth.role() = 'service_role');

CREATE POLICY "photos_service_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'photos' AND auth.role() = 'service_role');

CREATE POLICY "photos_service_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'photos' AND auth.role() = 'service_role');

CREATE POLICY "settings_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'settings');

CREATE POLICY "settings_service_write"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'settings' AND auth.role() = 'service_role');

CREATE POLICY "settings_service_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'settings' AND auth.role() = 'service_role');

COMMIT;
