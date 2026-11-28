import { Capacitor, registerPlugin } from '@capacitor/core';

const VoiceEmergency = registerPlugin('VoiceEmergency');

export const isNativeVoiceAvailable = () => Capacitor.isNativePlatform();

export const requestNativeVoicePermissions = () => VoiceEmergency.requestPermissions();

export const configureNativeVoice = async ({ phrase, userId, accessToken, sessionId }) => {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!supabaseUrl || !accessToken || !userId) {
    throw new Error('Sessão SUSE incompleta para monitorização nativa.');
  }
  return VoiceEmergency.configure({
    phrase,
    locale: 'pt-BR',
    userId,
    accessToken,
    sessionId: sessionId || userId,
    emergencyEndpoint: `${supabaseUrl}/functions/v1/trigger-emergency`
  });
};

export const startNativeVoiceMonitoring = () => VoiceEmergency.startMonitoring();
export const stopNativeVoiceMonitoring = () => VoiceEmergency.stopMonitoring();
export const getNativeVoiceStatus = () => VoiceEmergency.getStatus();
export const addNativeVoiceListener = (eventName, listener) => VoiceEmergency.addListener(eventName, listener);

export default {
  isNativeVoiceAvailable,
  requestNativeVoicePermissions,
  configureNativeVoice,
  startNativeVoiceMonitoring,
  stopNativeVoiceMonitoring,
  getNativeVoiceStatus,
  addNativeVoiceListener
};
