import { supabase } from '../lib/supabase';

const isNetworkLikeError = (error) => {
  const message = String(error?.message || error || '').toLowerCase();
  return error?.status === 404 || message.includes('fetch') || message.includes('network') || message.includes('edge function') || message.includes('function') || message.includes('404');
};

const recordEvent = async ({ userId, alertId = null, eventType, severity = 'info', payload = {} }) => {
  try {
    await supabase.from('monitoring_events').insert({
      user_id: userId || null,
      alert_id: alertId,
      event_type: eventType,
      severity,
      payload
    });
  } catch (error) {
    // Observabilidade nunca pode impedir o SOS.
    console.warn('[Monitoring] Falha ao registar evento:', error?.message || error);
  }
};

export const createEmergency = async ({ userId, triggerType, latitude, longitude, notes }) => {
  const payload = {
    trigger_type: triggerType === 'voice' ? 'voice' : 'button',
    latitude: Number(latitude),
    longitude: Number(longitude),
    notes: notes || 'Acionado via SOS'
  };

  // A biometria não é consultada neste fluxo por decisão de segurança operacional.
  try {
    const { data, error } = await supabase.functions.invoke('trigger-emergency', { body: payload });
    if (!error && data?.alert) {
      await recordEvent({ userId, alertId: data.alert.id, eventType: 'sos_created', payload: { channel: 'edge_function' } });
      return data;
    }
    if (error) throw error;
  } catch (edgeError) {
    await recordEvent({ userId, eventType: 'sos_edge_function_failed', severity: 'warning', payload: { message: edgeError?.message || String(edgeError) } });
    if (!isNetworkLikeError(edgeError)) throw edgeError;
  }

  // Compatibilidade enquanto a Edge Function não estiver publicada; mantém as regras no RPC.
  const { data, error } = await supabase.rpc('trigger_emergency_rpc', {
    p_trigger_type: payload.trigger_type,
    p_latitude: payload.latitude,
    p_longitude: payload.longitude,
    p_notes: payload.notes
  });

  if (error) {
    await recordEvent({ userId, eventType: 'sos_rpc_failed', severity: 'error', payload: { message: error.message } });
    throw error;
  }

  await recordEvent({ userId, alertId: data?.alert?.id || null, eventType: 'sos_created', payload: { channel: 'rpc_fallback' } });
  return data;
};

export const recordMonitoringEvent = recordEvent;

export default { createEmergency, recordMonitoringEvent };
