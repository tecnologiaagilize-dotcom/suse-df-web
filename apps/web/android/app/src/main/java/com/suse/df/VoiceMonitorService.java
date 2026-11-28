package com.suse.df;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import com.getcapacitor.JSObject;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class VoiceMonitorService extends Service implements RecognitionListener, LocationListener {
    public static final String PREFERENCES = "suse_voice_monitor";
    private static final String CHANNEL_ID = "suse_voice_monitor";
    private static final int NOTIFICATION_ID = 8417;
    public static volatile boolean isRunning = false;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService deliveryExecutor = Executors.newSingleThreadExecutor();
    private SpeechRecognizer recognizer;
    private LocationManager locationManager;
    private Location lastLocation;
    private boolean restarting = false;
    private boolean detectionSent = false;

    @Override
    public void onCreate() {
        super.onCreate();
        isRunning = true;
        createNotificationChannel();
        startForegroundCompat();
        locationManager = (LocationManager) getSystemService(LOCATION_SERVICE);
        startLocationUpdates();
        startRecognition();
        emitState("monitoring", "service_started");
    }

    private void startForegroundCompat() {
        Intent stopIntent = new Intent(this, VoiceMonitorService.class);
        stopIntent.setAction("STOP_MONITORING");
        PendingIntent stopPending = PendingIntent.getService(this, 1, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(com.suse.df.R.mipmap.ic_launcher)
                .setContentTitle("SUSE-DF em monitorização")
                .setContentText("Microfone e localização activos durante a jornada")
                .setOngoing(true)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .addAction(new NotificationCompat.Action(0, "Parar", stopPending))
                .build();
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE | ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Monitorização SUSE-DF", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Indica que a monitorização nativa da jornada está activa.");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    private void startLocationUpdates() {
        if (locationManager == null || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return;
        try {
            Location gps = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            Location network = locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
            lastLocation = newer(gps, network);
            locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 15000L, 10f, this, Looper.getMainLooper());
            locationManager.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 30000L, 25f, this, Looper.getMainLooper());
        } catch (SecurityException ignored) {
            emitState("error", "location_permission_revoked");
        }
    }

    private Location newer(Location a, Location b) {
        if (a == null) return b;
        if (b == null) return a;
        return a.getTime() >= b.getTime() ? a : b;
    }

    private void startRecognition() {
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            emitState("error", "native_speech_unavailable");
            return;
        }
        mainHandler.post(() -> {
            try {
                if (recognizer != null) recognizer.destroy();
                recognizer = SpeechRecognizer.createSpeechRecognizer(this);
                recognizer.setRecognitionListener(this);
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, getPrefs().getString("locale", "pt-BR"));
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
                recognizer.startListening(intent);
                emitState("listening", "recognition_started");
            } catch (Exception error) {
                emitState("error", "recognition_start_failed");
                scheduleRestart(1500L);
            }
        });
    }

    private void scheduleRestart(long delay) {
        if (restarting || detectionSent || !isRunning) return;
        restarting = true;
        mainHandler.postDelayed(() -> {
            restarting = false;
            if (isRunning && !detectionSent) startRecognition();
        }, delay);
    }

    private SharedPreferences getPrefs() {
        return getSharedPreferences(PREFERENCES, MODE_PRIVATE);
    }

    private String normalize(String value) {
        if (value == null) return "";
        return Normalizer.normalize(value.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
    }

    private boolean matchesPhrase(String transcript) {
        String phrase = normalize(getPrefs().getString("phrase", "socorro"));
        String text = normalize(transcript);
        if (phrase.isEmpty() || text.isEmpty()) return false;
        if (text.contains(phrase)) return true;
        String[] target = phrase.split(" ");
        String[] words = text.split(" ");
        for (int i = 0; i <= words.length - target.length; i++) {
            StringBuilder candidate = new StringBuilder();
            for (int j = 0; j < target.length; j++) {
                if (j > 0) candidate.append(' ');
                candidate.append(words[i + j]);
            }
            if (similarity(candidate.toString(), phrase) >= 0.85) return true;
        }
        return false;
    }

    private double similarity(String a, String b) {
        if (a.equals(b)) return 1.0;
        int[][] d = new int[a.length() + 1][b.length() + 1];
        for (int i = 0; i <= a.length(); i++) d[i][0] = i;
        for (int j = 0; j <= b.length(); j++) d[0][j] = j;
        for (int i = 1; i <= a.length(); i++) for (int j = 1; j <= b.length(); j++) {
            int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
            d[i][j] = Math.min(Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1), d[i - 1][j - 1] + cost);
        }
        return 1.0 - ((double) d[a.length()][b.length()] / Math.max(a.length(), b.length()));
    }

    private void handleTranscript(String transcript) {
        JSObject event = new JSObject();
        event.put("text", transcript == null ? "" : transcript);
        VoiceEmergencyPlugin.emitNativeEvent("voiceTranscript", event);
        if (!detectionSent && matchesPhrase(transcript)) {
            detectionSent = true;
            getPrefs().edit().putString("lastDetectionAt", String.valueOf(System.currentTimeMillis())).apply();
            emitState("confirmed", "secret_phrase_detected");
            deliverEmergency(transcript);
        }
    }

    private void deliverEmergency(String transcript) {
        final String endpoint = getPrefs().getString("endpoint", "");
        final String token = getPrefs().getString("accessToken", "");
        final String userId = getPrefs().getString("userId", "");
        final String clientEventId = UUID.randomUUID().toString();
        final Location location = lastLocation;
        deliveryExecutor.execute(() -> {
            try {
                if (endpoint.isEmpty() || token.isEmpty() || userId.isEmpty()) throw new IllegalStateException("native_delivery_not_configured");
                double latitude = location == null ? -15.793889 : location.getLatitude();
                double longitude = location == null ? -47.882778 : location.getLongitude();
                double accuracy = location == null ? 0 : location.getAccuracy();
                JSONObject payload = new JSONObject();
                payload.put("trigger_type", "voice");
                payload.put("latitude", latitude);
                payload.put("longitude", longitude);
                payload.put("accuracy", accuracy);
                payload.put("notes", "Acionado por frase de emergência nativa");
                payload.put("client_event_id", clientEventId);
                payload.put("detector_version", "android-speech-native-1");
                HttpURLConnection connection = (HttpURLConnection) new URL(endpoint).openConnection();
                connection.setRequestMethod("POST");
                connection.setRequestProperty("Authorization", "Bearer " + token);
                connection.setRequestProperty("apikey", token);
                connection.setRequestProperty("Content-Type", "application/json");
                connection.setRequestProperty("X-SUSE-Client-Event-Id", clientEventId);
                connection.setDoOutput(true);
                byte[] body = payload.toString().getBytes(StandardCharsets.UTF_8);
                try (OutputStream output = connection.getOutputStream()) { output.write(body); }
                int status = connection.getResponseCode();
                InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
                String response = readBody(stream);
                if (status < 200 || status >= 300) throw new IllegalStateException("delivery_http_" + status);
                String alertId = null;
                try { alertId = new JSONObject(response).optJSONObject("alert") == null ? null : new JSONObject(response).optJSONObject("alert").optString("id", null); } catch (Exception ignored) {}
                JSObject event = new JSObject();
                event.put("status", "sent");
                event.put("reason", "COMANDO_VOZ_FRASE_SECRETA");
                event.put("clientEventId", clientEventId);
                if (alertId != null) event.put("alertId", alertId);
                VoiceEmergencyPlugin.emitNativeEvent("emergencyDetected", event);
                VoiceEmergencyPlugin.emitNativeEvent("deliveryChanged", event);
            } catch (Exception error) {
                JSObject event = new JSObject();
                event.put("status", "failed");
                event.put("reason", error.getMessage() == null ? "delivery_failed" : error.getMessage());
                event.put("clientEventId", clientEventId);
                VoiceEmergencyPlugin.emitNativeEvent("emergencyDetected", event);
                VoiceEmergencyPlugin.emitNativeEvent("deliveryChanged", event);
            }
        });
    }

    private String readBody(InputStream stream) throws Exception {
        if (stream == null) return "";
        StringBuilder result = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) result.append(line);
        }
        return result.toString();
    }

    private void emitState(String state, String reason) {
        JSObject event = new JSObject();
        event.put("state", state);
        event.put("reason", reason);
        VoiceEmergencyPlugin.emitNativeEvent("voiceStateChanged", event);
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "STOP_MONITORING".equals(intent.getAction())) stopSelf();
        return START_STICKY;
    }
    @Override public void onDestroy() {
        isRunning = false;
        mainHandler.removeCallbacksAndMessages(null);
        if (recognizer != null) { recognizer.cancel(); recognizer.destroy(); recognizer = null; }
        if (locationManager != null) locationManager.removeUpdates(this);
        deliveryExecutor.shutdownNow();
        emitState("stopped", "service_destroyed");
        super.onDestroy();
    }
    @Nullable @Override public IBinder onBind(Intent intent) { return null; }
    @Override public void onReadyForSpeech(Bundle params) { }
    @Override public void onBeginningOfSpeech() { }
    @Override public void onRmsChanged(float rmsdB) { }
    @Override public void onBufferReceived(byte[] buffer) { }
    @Override public void onEndOfSpeech() { scheduleRestart(250L); }
    @Override public void onError(int error) { emitState("listening_retry", "speech_error_" + error); scheduleRestart(750L); }
    @Override public void onResults(Bundle results) { ArrayList<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (list != null) for (String text : list) { handleTranscript(text); if (detectionSent) break; } scheduleRestart(250L); }
    @Override public void onPartialResults(Bundle results) { ArrayList<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (list != null && !list.isEmpty()) handleTranscript(list.get(0)); }
    @Override public void onEvent(int eventType, Bundle params) { }
    @Override public void onLocationChanged(Location location) { lastLocation = location; }
    @Override public void onProviderEnabled(String provider) { }
    @Override public void onProviderDisabled(String provider) { }
}
