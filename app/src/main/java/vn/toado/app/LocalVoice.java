package vn.toado.app;

import android.content.res.AssetManager;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Handler;
import android.os.Looper;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class LocalVoice {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService reader = Executors.newSingleThreadExecutor();
    private AudioTrack track;
    private int token;
    private static final int RATE = 16000;

    void play(AssetManager assets, List<String> clips, Runnable failure) {
        stop();
        int call = token;
        reader.execute(() -> {
            try {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                for (String clip : clips) {
                    try (InputStream in = assets.open("vi/" + clip + ".ulaw")) {
                        int n;
                        while ((n = in.read(buffer)) > 0) out.write(buffer,0,n);
                    }
                    out.write(255);
                }
                byte[] encoded = out.toByteArray();
                short[] pcm = new short[encoded.length];
                for (int i=0; i<pcm.length; i++) pcm[i]=VietnamesePrompts.decode(encoded[i]);
                main.post(() -> {
                    if (token != call) return;
                    try {
                        track = new AudioTrack.Builder()
                                .setAudioAttributes(new AudioAttributes.Builder()
                                        .setUsage(AudioAttributes.USAGE_MEDIA)
                                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                                .setAudioFormat(new AudioFormat.Builder().setSampleRate(RATE)
                                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                                .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(pcm.length * 2).build();
                        if (track.write(pcm,0,pcm.length) != pcm.length) throw new IllegalStateException();
                        track.play();
                        main.postDelayed(() -> { if (call == token) stop(); }, pcm.length * 1000L / RATE + 550);
                    } catch (RuntimeException e) {
                        stop();
                        failure.run();
                    }
                });
            } catch (IOException | RuntimeException ex) {
                main.post(() -> { if (call == token) failure.run(); });
            }
        });
    }

    void stop() {
        token++;
        if (track != null) {
            track.release();
            track = null;
        }
    }

    void close() {
        stop();
        reader.shutdownNow();
    }
}
