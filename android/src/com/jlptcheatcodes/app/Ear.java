package com.jlptcheatcodes.app;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import java.util.ArrayList;

/** The phone's own speech recogniser, set to Japanese. The page calls start() and stop(); what is heard goes back through
 *  window.__ear(type, text) with type partial, final (alternatives, one per line), error or denied. */
final class Ear implements RecognitionListener {
    static final String MIC = "android.permission.RECORD_AUDIO";
    static final int REQ_MIC = 8;
    private final MainActivity act;
    private SpeechRecognizer sr;
    private boolean listening = false;

    Ear(MainActivity a) { act = a; }

    @JavascriptInterface public boolean ready() {
        try { return SpeechRecognizer.isRecognitionAvailable(act); } catch (Exception e) { return false; }
    }

    @JavascriptInterface public void start() {
        act.runOnUiThread(new Runnable() {
            @Override public void run() {
                if (Build.VERSION.SDK_INT >= 23 && act.checkSelfPermission(MIC) != PackageManager.PERMISSION_GRANTED) act.requestPermissions(new String[] { MIC }, REQ_MIC);
                else listen();
            }
        });
    }

    @JavascriptInterface public void stop() {
        act.runOnUiThread(new Runnable() { @Override public void run() { halt(); } });
    }

    /** The answer to the permission prompt. */
    void permission(boolean granted) {
        if (granted) listen(); else tell("denied", "");
    }

    private void listen() {
        try {
            if (sr == null) { sr = SpeechRecognizer.createSpeechRecognizer(act); sr.setRecognitionListener(this); }
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ja-JP");
            i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 4);
            i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, act.getPackageName());
            listening = true;
            sr.startListening(i);
        } catch (Exception e) { listening = false; tell("error", "start"); }
    }

    /** Stop without reporting anything: the page has already moved on. */
    void halt() {
        listening = false;
        if (sr != null) try { sr.cancel(); } catch (Exception e) { }
    }

    void close() {
        listening = false;
        if (sr != null) try { sr.destroy(); } catch (Exception e) { }
        sr = null;
    }

    private void tell(String type, String text) { act.js("window.__ear&&window.__ear(" + quote(type) + "," + quote(text) + ")"); }

    static String quote(String s) { return org.json.JSONObject.quote(s == null ? "" : s); }

    private static ArrayList<String> heard(Bundle b) { return b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); }

    @Override public void onPartialResults(Bundle b) {
        ArrayList<String> l = heard(b);
        if (listening && l != null && !l.isEmpty() && l.get(0) != null && l.get(0).length() > 0) tell("partial", l.get(0));
    }

    @Override public void onResults(Bundle b) {
        if (!listening) return;
        listening = false;
        ArrayList<String> l = heard(b);
        StringBuilder s = new StringBuilder();
        if (l != null) for (String x : l) { if (x == null) continue; if (s.length() > 0) s.append('\n'); s.append(x); }
        tell("final", s.toString());
    }

    @Override public void onError(int code) {
        if (!listening) return;
        listening = false;
        // 9: no permission; 12 and 13: Japanese is not available on this phone
        if (code == 9 || code == 12 || code == 13) { tell("denied", String.valueOf(code)); return; }
        if (code == 8 || code == 5 || code == 11) close();      // busy, client or disconnected: start afresh next time
        tell("error", String.valueOf(code));
    }

    @Override public void onReadyForSpeech(Bundle b) { }
    @Override public void onBeginningOfSpeech() { }
    @Override public void onRmsChanged(float v) { }
    @Override public void onBufferReceived(byte[] b) { }
    @Override public void onEndOfSpeech() { }
    @Override public void onEvent(int t, Bundle b) { }
}
