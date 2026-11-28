import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') || 'https://suse-df-web-web.vercel.app,http://localhost:5173')
  .split(',').map((origin) => origin.trim()).filter(Boolean);

const headersFor = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
  'Content-Type': 'application/json'
});

const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: headersFor(origin) });

serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response('ok', { status: 204, headers: headersFor(origin) });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405, origin);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Autenticação obrigatória' }, 401, origin);

    const body = await req.json();
    const triggerType = body?.trigger_type === 'voice' ? 'voice' : 'button';
    const latitude = Number(body?.latitude);
    const longitude = Number(body?.longitude);
    const notes = typeof body?.notes === 'string' ? body.notes.slice(0, 2000) : 'Acionado via SOS';
    const clientEventId = typeof body?.client_event_id === 'string' ? body.client_event_id.slice(0, 120) : null;
    const detectorVersion = typeof body?.detector_version === 'string' ? body.detector_version.slice(0, 80) : null;

    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return json({ error: 'Coordenadas inválidas' }, 422, origin);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return json({ error: 'Token inválido' }, 401, origin);

    let { data, error } = await supabase.rpc('trigger_emergency_rpc', {
      p_trigger_type: triggerType,
      p_latitude: latitude,
      p_longitude: longitude,
      p_notes: notes,
      p_client_event_id: clientEventId,
      p_detector_version: detectorVersion
    });

    // Compatibilidade durante a janela em que o SQL de idempotência ainda não foi aplicado.
    if (error) {
      ({ data, error } = await supabase.rpc('trigger_emergency_rpc', {
        p_trigger_type: triggerType,
        p_latitude: latitude,
        p_longitude: longitude,
        p_notes: notes
      }));
    }

    if (error) {
      console.error('[Emergency RPC]', error);
      return json({ error: 'Não foi possível criar o chamado', code: 'RPC_FAILED' }, 500, origin);
    }

    return json(data, 200, origin);
  } catch (error) {
    console.error('[Emergency Function]', error);
    return json({ error: 'Pedido inválido' }, 400, origin);
  }
});
