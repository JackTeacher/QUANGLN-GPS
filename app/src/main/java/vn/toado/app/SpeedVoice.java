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
import java.util.Locale;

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
    private final LocalVoice local = new LocalVoice();
    private boolean builtIn;

    void preferLocal(boolean enabled) {
        if (builtIn != enabled) stop();
        builtIn = enabled;
    }

    boolean prefersLocal() { return builtIn; }
    private final Runnable timeout = () -> {
        if (pending != null) fallback();
    };

    SpeedVoice(Context context, Runnable unavailable) {
        this.context = context.getApplicationContext();
        this.unavailable = unavailable;
    }

    void prepare() {
        if (closed || builtIn || engine != null || failed) return;
        try {
            engine = new TextToSpeech(context, status -> main.post(() -> initialized(status)));
        } catch (RuntimeException e) {
            failed = true;
        }
    }

    private void initialized(int status) {
        if (closed || engine == null) return;
        try {
            if (status != TextToSpeech.SUCCESS) throw new IllegalStateException();
            // Some engines populate getVoices only after a locale is selected.
            boolean vietnamese = engine.setLanguage(Locale.forLanguageTag("vi-VN")) >= TextToSpeech.LANG_AVAILABLE;
            Set<Voice> voices = engine.getVoices();
            Voice best = null;
            if (voices != null) for (Voice voice : voices) {
                if (!"vi".equals(voice.getLocale().getLanguage()) || voice.isNetworkConnectionRequired()
                        || (voice.getFeatures() != null && voice.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))) continue;
                if (best == null || voice.getQuality() > best.getQuality()) best = voice;
            }
            boolean selected = best != null && engine.setVoice(best) == TextToSpeech.SUCCESS;
            Voice active = engine.getVoice();
            if ((selected || vietnamese) && active != null && "vi".equals(active.getLocale().getLanguage())
                    && !active.isNetworkConnectionRequired() && (active.getFeatures() == null ||
                    !active.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))) {
                engine.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {
                        main.post(() -> { if (String.valueOf(sequence).equals(id)) main.removeCallbacks(timeout); });
                    }
                    @Override public void onDone(String id) {
                        main.post(() -> {
                            if (String.valueOf(sequence).equals(id)) {
                                pending = null;
                                main.removeCallbacks(timeout);
                            }
                        });
                    }
                    @Override public void onError(String id) {
                        main.post(() -> { if (String.valueOf(sequence).equals(id) && !closed && pending != null) fallback(); });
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
        if (ready || failed || builtIn) play();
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
        if (ready || failed || builtIn) play();
        else main.postDelayed(timeout, 2500);
    }

    private void play() {
        main.removeCallbacks(timeout);
        String message = pending;
        try {
            if (!builtIn && ready && engine.speak(message, TextToSpeech.QUEUE_FLUSH, null,
                    String.valueOf(sequence)) == TextToSpeech.SUCCESS) {
                main.postDelayed(timeout, 2400);
                return;
            }
        } catch (RuntimeException ignored) { }
        fallback();
    }

    private void fallback() {
        if (closed || pending == null) return;
        String message = pending;
        stop();
        local.play(context.getAssets(), VietnamesePrompts.select(message), () -> {
            if (!closed) {
                beep();
                unavailable.run();
            }
        });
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
        local.stop();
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
        local.close();
        if (engine != null) engine.shutdown();
        if (tone != null) tone.release();
    }
}
