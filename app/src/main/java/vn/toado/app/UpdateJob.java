package vn.toado.app;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.os.Handler;
import android.os.Looper;

import java.io.IOException;
import org.json.JSONException;

public final class UpdateJob extends JobService {
    private final Handler main = new Handler(Looper.getMainLooper());
    private Thread running;

    @Override public boolean onStartJob(JobParameters params) {
        UpdateMonitor monitor = new UpdateMonitor(this);
        if (!monitor.enabled()) return false;
        running = new Thread(() -> {
            Thread task = Thread.currentThread();
            boolean failed = false;
            try {
                monitor.fetch(false, false);
            } catch (InterruptedException stopped) {
                return;
            } catch (IOException | JSONException | RuntimeException error) {
                failed = true;
            }
            boolean retry = failed;
            main.post(() -> {
                if (running != task) return;
                running = null;
                if (!retry) monitor.announce();
                jobFinished(params, retry && monitor.enabled());
            });
        }, "gps-update-check");
        running.start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (running != null) running.interrupt();
        running = null;
        return new UpdateMonitor(this).enabled();
    }
}
