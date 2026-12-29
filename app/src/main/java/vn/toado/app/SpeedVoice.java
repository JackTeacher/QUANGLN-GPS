package vn.toado.app;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import java.util.Set;

// Use a locally installed voice and avoid queued directions after passing a turn.
final class SpeedVoice {
    private final Context context;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable unavailable;
    private TextToSpeech engine;
    private ToneGenerator tone;
    private boolean ready, failed, closed;
    private int sequence;
    private String pending;
    private final Runnable timeout = () -> {
        if (pending != null) fallback();
    };

    SpeedVoice(Context context, Runnable unavailable) {
        this.context = context.getApplicationContext();
        this.unavailable = unavailable;
    }

    void prepare() {
        if (closed || engine != null || failed) return;
        try {
            engine = new TextToSpeech(context, status -> main.post(() -> initialized(status)));
        } catch (RuntimeException e) {
            failed = true;
        }
    }

    private void initialized(int status) {
        if (closed || engine == null) return;
        try {
            Set<Voice> voices = status == TextToSpeech.SUCCESS ? engine.getVoices() : null;
            Voice best = null;
            if (voices != null) for (Voice voice : voices) {
                if (!"vi".equals(voice.getLocale().getLanguage()) || voice.isNetworkConnectionRequired()
                        || voice.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                if (best == null || voice.getQuality() > best.getQuality()) best = voice;
            }
            if (best != null && engine.setVoice(best) == TextToSpeech.SUCCESS) {
                engine.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { }
                    @Override public void onError(String id) {
                        main.post(() -> { if (id.equals(String.valueOf(sequence)) && !closed) fallback(); });
                    }
                });
                ready = true;
            }
        } catch (RuntimeException ignored) { /* A speech engine can disappear at any time. */ }
        failed = !ready;
        if (pending != null) play();
    }

    void warn(int speed, int limit) {
        if (closed || limit < 5 || limit > 160 || speed <= limit || speed > 540) return;
        stop();
        pending = "Bạn đang chạy " + speed + " ki lô mét một giờ. Giới hạn " + limit + ". Hãy giảm tốc độ.";
        prepare();
        if (ready || failed) play();
        else main.postDelayed(timeout, 3000);
    }

    void guide(String message) {
        if (closed || message.isEmpty() || message.length() > 180) return;
        // The navigation scheduler already checked priority and the current fix.
        // Flush an older prompt instead of dropping an urgent turn silently.
        stop();
        pending = message.replaceAll("[\\p{Cntrl}<>]", " ");
        sequence++;
        prepare();
        if (ready || failed) play();
        else main.postDelayed(timeout, 2500);
    }

    private void play() {
        main.removeCallbacks(timeout);
        String message = pending;
        pending = null;
        try {
            if (ready && engine.speak(message, TextToSpeech.QUEUE_FLUSH, null,
                    String.valueOf(sequence)) == TextToSpeech.SUCCESS) return;
        } catch (RuntimeException ignored) { }
        fallback();
    }

    private void fallback() {
        stop();
        beep();
        unavailable.run();
    }

    void beep() {
        if (closed) return;
        try {
            if (tone == null) tone = new ToneGenerator(AudioManager.STREAM_MUSIC, 55);
            tone.startTone(ToneGenerator.TONE_PROP_BEEP2, 300);
        } catch (RuntimeException ignored) { /* The visual warning remains available. */ }
    }

    void stop() {
        sequence++;
        pending = null;
        main.removeCallbacks(timeout);
        if (ready) {
            try { engine.stop(); } catch (RuntimeException ignored) { ready = false; failed = true; }
        }
        if (tone != null) tone.stopTone();
    }

    void close() {
        closed = true;
        stop();
        if (engine != null) engine.shutdown();
        if (tone != null) tone.release();
    }
}
