-- SUSE-DF: idempotência para alertas criados por monitoramento nativo.
-- Executar no SQL Editor antes de publicar a Edge Function actualizada.

CREATE TABLE IF NOT EXISTS public.emergency_client_events (
    client_event_id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    alert_id UUID REFERENCES public.emergency_alerts(id) ON DELETE SET NULL,
    detector_version TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.emergency_client_events ENABLE ROW LEVEL SECURITY;

DROP FUNCTION IF EXISTS public.trigger_emergency_rpc(TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT);

CREATE OR REPLACE FUNCTION public.trigger_emergency_rpc(
    p_trigger_type TEXT,
    p_latitude DOUBLE PRECISION,
    p_longitude DOUBLE PRECISION,
    p_notes TEXT,
    p_client_event_id TEXT DEFAULT NULL,
    p_detector_version TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_existing_alert RECORD;
    v_new_alert RECORD;
    v_event RECORD;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado';
    END IF;

    IF p_client_event_id IS NOT NULL AND length(trim(p_client_event_id)) > 0 THEN
        SELECT * INTO v_event
        FROM public.emergency_client_events
        WHERE client_event_id = trim(p_client_event_id)
        LIMIT 1;

        IF v_event IS NOT NULL THEN
            SELECT id, status, created_at INTO v_existing_alert
            FROM public.emergency_alerts
            WHERE id = v_event.alert_id;
            RETURN jsonb_build_object(
                'success', false,
                'already_processed', true,
                'already_active', true,
                'alert', jsonb_build_object(
                    'id', v_existing_alert.id,
                    'status', v_existing_alert.status,
                    'created_at', v_existing_alert.created_at
                )
            );
        END IF;
    END IF;

    SELECT id, status, created_at INTO v_existing_alert
    FROM public.emergency_alerts
    WHERE user_id = v_user_id
      AND status IN ('active', 'acknowledged', 'investigating', 'waiting_police_validation')
    ORDER BY created_at DESC
    LIMIT 1;

    IF v_existing_alert IS NOT NULL THEN
        IF p_client_event_id IS NOT NULL AND length(trim(p_client_event_id)) > 0 THEN
            INSERT INTO public.emergency_client_events(client_event_id, user_id, alert_id, detector_version)
            VALUES (trim(p_client_event_id), v_user_id, v_existing_alert.id, p_detector_version)
            ON CONFLICT (client_event_id) DO NOTHING;
        END IF;
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Já existe uma ocorrência em andamento.',
            'already_active', true,
            'alert', jsonb_build_object(
                'id', v_existing_alert.id,
                'status', v_existing_alert.status,
                'created_at', v_existing_alert.created_at
            )
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = v_user_id) THEN
        INSERT INTO public.users (id, email, name, secret_word)
        VALUES (v_user_id, (SELECT email FROM auth.users WHERE id = v_user_id), 'Motorista', 'socorro');
    END IF;

    INSERT INTO public.emergency_alerts (user_id, status, trigger_type, initial_lat, initial_lng, notes)
    VALUES (v_user_id, 'active', CASE WHEN p_trigger_type = 'voice' THEN 'voice' ELSE 'button' END, p_latitude, p_longitude, p_notes)
    RETURNING id, status, created_at INTO v_new_alert;

    IF p_client_event_id IS NOT NULL AND length(trim(p_client_event_id)) > 0 THEN
        INSERT INTO public.emergency_client_events(client_event_id, user_id, alert_id, detector_version)
        VALUES (trim(p_client_event_id), v_user_id, v_new_alert.id, p_detector_version)
        ON CONFLICT (client_event_id) DO NOTHING;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'alert', jsonb_build_object('id', v_new_alert.id, 'status', v_new_alert.status, 'created_at', v_new_alert.created_at)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.trigger_emergency_rpc(TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.trigger_emergency_rpc(TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT) TO authenticated;
