package com.suse.df;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VoiceEmergencyPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
