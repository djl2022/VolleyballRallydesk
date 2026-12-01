package app.rallydesk.scorekeeper;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Collections;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class RallyDeskActivity extends Activity {
    private static final String PAGE = "https://appassets.androidplatform.net/index.html";
    private static final int PICK_FILES = 21, CREATE_FILE = 22;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private WebView desk;
    private ValueCallback<Uri[]> pickerCallback;
    private File pendingSave;
    private boolean saveEnglish;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (saved != null && saved.getString("save") != null) {
            pendingSave = new File(saved.getString("save"));
            saveEnglish = saved.getBoolean("english");
        }
        FrameLayout frame = new FrameLayout(this);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets margins = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(margins.left, margins.top, margins.right, margins.bottom);
                return insets;
            });
        }
        desk = new WebView(this);
        frame.addView(desk);
        frame.setBackgroundColor(0xff174535);
        setContentView(frame);
        WebSettings settings = desk.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        desk.addJavascriptInterface(new LocalFiles(), "RallyDeskFiles");
        desk.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                if (PAGE.equals(req.getUrl().toString())) {
                    try {
                        String policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; " +
                            "img-src data: blob:; font-src data:; connect-src blob:; frame-src 'none'; " +
                            "form-action 'none'; base-uri 'none'; object-src 'none'; worker-src 'none'";
                        return new WebResourceResponse("text/html", "utf-8", 200, "OK",
                            Collections.singletonMap("Content-Security-Policy", policy), getAssets().open("index.html"));
                    } catch (IOException failed) { return emptyResponse(); }
                }
                return emptyResponse();
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri uri = req.getUrl();
                if (req.isForMainFrame() && PAGE.equals(uri.buildUpon().fragment(null).build().toString())) return false;
                if (req.isForMainFrame() && req.hasGesture() && "https".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                    catch (ActivityNotFoundException ignored) { /* No external browser installed. */ }
                }
                return true;
            }
        });
        desk.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                    FileChooserParams params) {
                if (pickerCallback != null) pickerCallback.onReceiveValue(null);
                pickerCallback = callback;
                // Some document providers label JSON backups as text/plain or application/octet-stream.
                // Let the scorer choose the file and let the desk validate its JSON backup format.
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(pick, PICK_FILES); }
                catch (ActivityNotFoundException missing) { pickerCallback = null; callback.onReceiveValue(null); }
                return true;
            }
        });
        desk.loadUrl(PAGE);
        io.execute(this::pruneExports);
    }

    private static WebResourceResponse emptyResponse() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }

    private static String text(boolean english, String zh, String en) { return english ? en : zh; }

    private void notifyFile(boolean english, boolean success) {
        runOnUiThread(() -> Toast.makeText(this, success ? text(english, "文件已保存", "File saved") :
            text(english, "文件操作失败，请重试", "Could not complete the file operation. Please try again."),
            Toast.LENGTH_LONG).show());
    }

    private void pruneExports() {
        File[] folders = new File(getCacheDir(), "exports").listFiles();
        if (folders == null) return;
        long stale = System.currentTimeMillis() - 7 * 24 * 60 * 60 * 1000L;
        for (File folder : folders) {
            if (!folder.getName().matches("[0-9a-f-]{36}") || folder.lastModified() >= stale) continue;
            File[] files = folder.listFiles();
            if (files != null) for (File file : files) file.delete();
            folder.delete();
        }
    }

    public final class LocalFiles {
        @JavascriptInterface public void failed(boolean english) { notifyFile(english, false); }

        @JavascriptInterface public void offer(String name, String data, boolean english) {
            if (name == null || data == null || !name.matches("[^/\\\\\\p{Cntrl}]+\\.(json|csv)")) {
                failed(english); return;
            }
            io.execute(() -> {
                File folder = new File(new File(getCacheDir(), "exports"), UUID.randomUUID().toString());
                try {
                    if (!folder.mkdirs()) throw new IOException("Cannot create export directory");
                    File file = new File(folder, name);
                    Files.write(file.toPath(), Base64.decode(data, Base64.DEFAULT));
                    runOnUiThread(() -> { if (!isFinishing() && !isDestroyed()) chooseExport(file, english); });
                } catch (IOException | IllegalArgumentException problem) { failed(english); }
            });
        }
    }

    private void chooseExport(File file, boolean english) {
        String[] choices = {text(english, "保存到文件…", "Save to Files…"), text(english, "分享给其他应用…", "Share with another app…")};
        new AlertDialog.Builder(this).setTitle(file.getName()).setItems(choices, (dialog, which) -> {
            if (which == 0) {
                pendingSave = file;
                saveEnglish = english;
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(ExportProvider.mime(file.getName())).putExtra(Intent.EXTRA_TITLE, file.getName());
                try { startActivityForResult(create, CREATE_FILE); }
                catch (ActivityNotFoundException unavailable) { pendingSave = null; notifyFile(english, false); }
            } else {
                Uri uri = ExportProvider.uriFor(file);
                Intent send = new Intent(Intent.ACTION_SEND).setType(ExportProvider.mime(file.getName()))
                    .putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                send.setClipData(ClipData.newRawUri(file.getName(), uri));
                try { startActivity(Intent.createChooser(send, choices[1])); }
                catch (ActivityNotFoundException unavailable) { notifyFile(english, false); }
            }
        }).setNegativeButton(text(english, "取消", "Cancel"), null).show();
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_FILES && pickerCallback != null) {
            ArrayList<Uri> files = new ArrayList<>();
            if (result == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    for (int i = 0; i < data.getClipData().getItemCount(); i++)
                        addSelection(files, data.getClipData().getItemAt(i).getUri());
                } else addSelection(files, data.getData());
            }
            ValueCallback<Uri[]> callback = pickerCallback;
            pickerCallback = null;
            callback.onReceiveValue(files.isEmpty() ? null : files.toArray(new Uri[0]));
        } else if (request == CREATE_FILE) {
            File file = pendingSave;
            boolean english = saveEnglish;
            pendingSave = null;
            if (result != RESULT_OK || file == null || data == null || data.getData() == null) return;
            Uri uri = data.getData();
            io.execute(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException("No output stream");
                    Files.copy(file.toPath(), out);
                    notifyFile(english, true);
                } catch (IOException | SecurityException failed) { notifyFile(english, false); }
            });
        }
    }

    private static void addSelection(ArrayList<Uri> files, Uri uri) {
        if (uri != null && "content".equals(uri.getScheme()) && !ExportProvider.AUTHORITY.equals(uri.getAuthority()))
            files.add(uri);
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        if (pendingSave != null) state.putString("save", pendingSave.getAbsolutePath());
        state.putBoolean("english", saveEnglish);
    }

    @Override public void onBackPressed() {
        desk.evaluateJavascript("(function(){var d=Array.from(document.querySelectorAll('dialog[open]')).pop();" +
            "if(!d)return false;if(typeof d.requestClose==='function')d.requestClose();" +
            "else if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true;})()",
            handled -> { if (!"true".equals(handled)) RallyDeskActivity.super.onBackPressed(); });
    }

    @Override protected void onDestroy() {
        if (pickerCallback != null) { pickerCallback.onReceiveValue(null); pickerCallback = null; }
        desk.removeJavascriptInterface("RallyDeskFiles");
        desk.destroy();
        io.shutdown();
        super.onDestroy();
    }
}
