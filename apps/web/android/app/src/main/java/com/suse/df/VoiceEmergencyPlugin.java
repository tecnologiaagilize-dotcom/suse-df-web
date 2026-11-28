package com.suse.df;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "VoiceEmergency")
public class VoiceEmergencyPlugin extends Plugin {
    private static final int REQUEST_PERMISSIONS = 7321;
    private static VoiceEmergencyPlugin instance;
    private PluginCall pendingPermissionCall;

    public VoiceEmergencyPlugin() {
        instance = this;
    }

    public static void emitNativeEvent(String event, JSObject data) {
        if (instance != null) {
            instance.notifyListeners(event, data, true);
        }
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        Activity activity = getActivity();
        java.util.ArrayList<String> missing = new java.util.ArrayList<>();
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            missing.add(Manifest.permission.RECORD_AUDIO);
        }
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            missing.add(Manifest.permission.ACCESS_FINE_LOCATION);
        }
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            missing.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        if (missing.isEmpty()) {
            resolvePermissions(call);
            return;
        }
        pendingPermissionCall = call;
        ActivityCompat.requestPermissions(activity, missing.toArray(new String[0]), REQUEST_PERMISSIONS);
    }

    @Override
    public void handleOnRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.handleOnRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_PERMISSIONS && pendingPermissionCall != null) {
            resolvePermissions(pendingPermissionCall);
            pendingPermissionCall = null;
        }
    }

    private void resolvePermissions(PluginCall call) {
        Activity activity = getActivity();
        JSObject result = new JSObject();
        result.put("microphone", ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED ? "granted" : "denied");
        result.put("location", ContextCompat.checkSelfPermission(activity, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ? "granted" : "denied");
        if (Build.VERSION.SDK_INT >= 33) {
            result.put("notifications", ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED ? "granted" : "denied");
        } else {
            result.put("notifications", "granted");
        }
        call.resolve(result);
    }

    @PluginMethod
    public void configure(PluginCall call) {
        String phrase = call.getString("phrase", "socorro");
        String locale = call.getString("locale", "pt-BR");
        String userId = call.getString("userId", "");
        String accessToken = call.getString("accessToken", "");
        String endpoint = call.getString("emergencyEndpoint", "");
        String sessionId = call.getString("sessionId", "");
        if (phrase == null || phrase.trim().length() < 2 || userId == null || userId.isEmpty() || accessToken == null || accessToken.isEmpty() || endpoint == null || endpoint.isEmpty()) {
            call.reject("Configuração nativa incompleta: frase, utilizador, token e endpoint são obrigatórios.");
            return;
        }
        getContext().getSharedPreferences(VoiceMonitorService.PREFERENCES, 0).edit()
                .putString("phrase", phrase.trim())
                .putString("locale", locale)
                .putString("userId", userId)
                .putString("accessToken", accessToken)
                .putString("endpoint", endpoint)
                .putString("sessionId", sessionId == null ? "" : sessionId)
                .apply();
        call.resolve();
    }

    @PluginMethod
    public void startMonitoring(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getActivity(), Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            call.reject("Permissão de microfone não concedida.");
            return;
        }
        if (ContextCompat.checkSelfPermission(getActivity(), Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            call.reject("Permissão de localização não concedida.");
            return;
        }
        Intent intent = new Intent(getContext(), VoiceMonitorService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ContextCompat.startForegroundService(getContext(), intent);
        } else {
            getContext().startService(intent);
        }
        JSObject result = new JSObject();
        result.put("state", "monitoring");
        result.put("native", true);
        call.resolve(result);
    }

    @PluginMethod
    public void stopMonitoring(PluginCall call) {
        getContext().stopService(new Intent(getContext(), VoiceMonitorService.class));
        JSObject result = new JSObject();
        result.put("state", "stopped");
        call.resolve(result);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        android.content.SharedPreferences prefs = getContext().getSharedPreferences(VoiceMonitorService.PREFERENCES, 0);
        JSObject result = new JSObject();
        result.put("state", VoiceMonitorService.isRunning ? "monitoring" : "stopped");
        result.put("microphone", ContextCompat.checkSelfPermission(getActivity(), Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED);
        result.put("location", ContextCompat.checkSelfPermission(getActivity(), Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED);
        result.put("lastDetectionAt", prefs.getString("lastDetectionAt", ""));
        call.resolve(result);
    }
}
