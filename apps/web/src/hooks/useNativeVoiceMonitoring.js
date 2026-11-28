import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  addNativeVoiceListener,
  configureNativeVoice,
  isNativeVoiceAvailable,
  requestNativeVoicePermissions,
  startNativeVoiceMonitoring,
  stopNativeVoiceMonitoring
} from '../services/NativeVoiceEmergencyService';

export function useNativeVoiceMonitoring({ user, phrase, enabled, onTranscript, onState, onEmergency }) {
  const callbacks = useRef({ onTranscript, onState, onEmergency });
  callbacks.current = { onTranscript, onState, onEmergency };

  useEffect(() => {
    if (!enabled || !user || !isNativeVoiceAvailable()) return undefined;

    let cancelled = false;
    const listeners = [];

    const start = async () => {
      try {
        const [{ data: sessionData }, permissions] = await Promise.all([
          supabase.auth.getSession(),
          requestNativeVoicePermissions()
        ]);
        if (cancelled) return;
        if (permissions?.microphone !== 'granted' || permissions?.location !== 'granted') {
          callbacks.current.onState?.({ state: 'error', reason: 'native_permissions_denied' });
          return;
        }
        const accessToken = sessionData?.session?.access_token;
        if (!accessToken) throw new Error('Sessão SUSE sem token de acesso.');

        await configureNativeVoice({
          phrase: phrase || 'socorro',
          userId: user.id,
          accessToken,
          sessionId: user.id
        });

        listeners.push(await addNativeVoiceListener('voiceTranscript', event => callbacks.current.onTranscript?.(event.text || '')));
        listeners.push(await addNativeVoiceListener('voiceStateChanged', event => callbacks.current.onState?.(event)));
        listeners.push(await addNativeVoiceListener('emergencyDetected', event => {
          if (event?.status === 'sent' || event?.alertId) callbacks.current.onEmergency?.(event);
          else callbacks.current.onState?.({ state: 'error', reason: event?.reason || 'native_delivery_failed' });
        }));

        if (!cancelled) await startNativeVoiceMonitoring();
      } catch (error) {
        if (!cancelled) callbacks.current.onState?.({ state: 'error', reason: error?.message || 'native_monitoring_failed' });
      }
    };

    start();

    return () => {
      cancelled = true;
      listeners.forEach(listener => listener?.remove?.());
      stopNativeVoiceMonitoring().catch(() => {});
    };
  }, [enabled, user?.id, phrase]);
}

export default useNativeVoiceMonitoring;
