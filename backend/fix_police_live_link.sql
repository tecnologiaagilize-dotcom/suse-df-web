-- SUSE-DF: correcção do link policial de localização em tempo real
-- Execute este ficheiro no SQL Editor do Supabase antes de testar novamente.
-- A falha ocorria porque partes do sistema usavam share_tokens e outras share_links.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.authorized_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT,
  phone TEXT NOT NULL UNIQUE,
  organization TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.authorized_agents
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS organization TEXT,
  ADD COLUMN IF NOT EXISTS matricula TEXT,
  ADD COLUMN IF NOT EXISTS posto_graduacao TEXT,
  ADD COLUMN IF NOT EXISTS lotacao TEXT,
  ADD COLUMN IF NOT EXISTS viatura TEXT,
  ADD COLUMN IF NOT EXISTS observacoes TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.authorized_agents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff manage agents" ON public.authorized_agents;
DROP POLICY IF EXISTS "Authenticated users manage agents" ON public.authorized_agents;
DROP POLICY IF EXISTS "Staff manage authorized agents" ON public.authorized_agents;
CREATE POLICY "Staff manage authorized agents" ON public.authorized_agents
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.staff WHERE id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.staff WHERE id = auth.uid()));
GRANT ALL ON public.authorized_agents TO authenticated;
GRANT ALL ON public.authorized_agents TO service_role;

CREATE TABLE IF NOT EXISTS public.share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES public.emergency_alerts(id) ON DELETE CASCADE,
  created_by UUID,
  share_token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.share_links
  ADD COLUMN IF NOT EXISTS alert_id UUID,
  ADD COLUMN IF NOT EXISTS created_by UUID,
  ADD COLUMN IF NOT EXISTS share_token TEXT,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.share_links
  ADD COLUMN IF NOT EXISTS agent_id UUID REFERENCES public.authorized_agents(id);

-- Não alteramos a FK de created_by: instalações antigas podem referenciar
-- auth.users, enquanto o schema original referencia staff. A função só grava
-- o auth.uid() e a leitura pública não depende dessa relação.

CREATE INDEX IF NOT EXISTS idx_share_links_token ON public.share_links(share_token);
CREATE INDEX IF NOT EXISTS idx_share_links_alert ON public.share_links(alert_id);

ALTER TABLE public.share_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage share links" ON public.share_links;
CREATE POLICY "Staff manage share links" ON public.share_links
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.staff WHERE id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.staff WHERE id = auth.uid()));

DROP FUNCTION IF EXISTS public.generate_share_link(UUID, TEXT, TEXT, INT);
CREATE OR REPLACE FUNCTION public.generate_share_link(
  p_alert_id UUID,
  p_agent_phone TEXT,
  p_agent_name TEXT DEFAULT 'Agente de Campo',
  p_expires_in_hours INT DEFAULT 4
) RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_agent_id UUID;
  v_token TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.staff WHERE id = auth.uid()) THEN
    RAISE EXCEPTION 'Apenas utilizadores de gestão podem gerar links';
  END IF;

  SELECT id INTO v_agent_id
  FROM public.authorized_agents
  WHERE phone = p_agent_phone
  LIMIT 1;

  IF v_agent_id IS NULL THEN
    INSERT INTO public.authorized_agents (name, phone)
    VALUES (COALESCE(NULLIF(p_agent_name, ''), 'Agente de Campo'), p_agent_phone)
    RETURNING id INTO v_agent_id;
  END IF;

  v_token := encode(gen_random_bytes(24), 'hex');

  INSERT INTO public.share_links (alert_id, agent_id, created_by, share_token, expires_at, is_active)
  VALUES (
    p_alert_id,
    v_agent_id,
    auth.uid(),
    v_token,
    NOW() + make_interval(hours => GREATEST(COALESCE(p_expires_in_hours, 4), 1)),
    TRUE
  );

  RETURN v_token;
END;
$$;

DROP FUNCTION IF EXISTS public.get_shared_alert_data(TEXT);
CREATE OR REPLACE FUNCTION public.get_shared_alert_data(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_alert_id UUID;
  v_result JSONB;
BEGIN
  SELECT alert_id INTO v_alert_id
  FROM public.share_links
  WHERE share_token = trim(p_token)
    AND is_active = TRUE
    AND expires_at > NOW();

  IF v_alert_id IS NULL THEN
    RETURN jsonb_build_object('valid', FALSE, 'error', 'Token inválido ou expirado');
  END IF;

  SELECT jsonb_build_object(
    'valid', TRUE,
    'alert_id', a.id,
    'status', a.status,
    'current_lat', COALESCE((SELECT latitude FROM public.location_updates WHERE alert_id = a.id ORDER BY recorded_at DESC LIMIT 1), a.initial_lat),
    'current_lng', COALESCE((SELECT longitude FROM public.location_updates WHERE alert_id = a.id ORDER BY recorded_at DESC LIMIT 1), a.initial_lng),
    'last_update', COALESCE((SELECT recorded_at FROM public.location_updates WHERE alert_id = a.id ORDER BY recorded_at DESC LIMIT 1), a.created_at),
    'driver_name', u.name,
    'car_brand', u.car_brand,
    'car_model', u.car_model,
    'car_plate', u.car_plate,
    'car_color', u.car_color
  ) INTO v_result
  FROM public.emergency_alerts a
  LEFT JOIN public.users u ON u.id = a.user_id
  WHERE a.id = v_alert_id;

  RETURN COALESCE(v_result, jsonb_build_object('valid', FALSE, 'error', 'Ocorrência não encontrada'));
END;
$$;

GRANT EXECUTE ON FUNCTION public.generate_share_link(UUID, TEXT, TEXT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_shared_alert_data(TEXT) TO anon, authenticated;
