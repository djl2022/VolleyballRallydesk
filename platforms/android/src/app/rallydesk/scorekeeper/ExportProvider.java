package app.rallydesk.scorekeeper;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;

/** Gives a chosen app a read-only grant to the one export being shared. */
public final class ExportProvider extends ContentProvider {
    static final String AUTHORITY = "app.rallydesk.scorekeeper.exports";

    @Override public boolean onCreate() { return true; }

    static Uri uriFor(File file) {
        return new Uri.Builder().scheme("content").authority(AUTHORITY)
            .appendPath(file.getParentFile().getName()).appendPath(file.getName()).build();
    }

    static String mime(String name) {
        if (name.endsWith(".txt")) return "text/plain";
        return name.endsWith(".csv") ? "text/csv" : "application/json";
    }

    static boolean validName(String name) {
        return name != null && name.matches("[^/\\\\\\p{Cntrl}]+\\.(json|csv|txt)");
    }

    private File resolve(Uri uri) {
        List<String> parts = uri.getPathSegments();
        if (!AUTHORITY.equals(uri.getAuthority()) || parts.size() != 2 ||
                !parts.get(0).matches("[0-9a-f-]{36}") ||
                !validName(parts.get(1)))
            throw new IllegalArgumentException("Invalid export");
        return new File(new File(new File(getContext().getCacheDir(), "exports"), parts.get(0)), parts.get(1));
    }

    @Override public String getType(Uri uri) { return mime(resolve(uri).getName()); }

    @Override public Cursor query(Uri uri, String[] projection, String selection, String[] args, String order) {
        File file = resolve(uri);
        String[] cols = projection != null ? projection : new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor cursor = new MatrixCursor(cols);
        if (file.isFile()) {
            Object[] row = new Object[cols.length];
            for (int i = 0; i < cols.length; i++) {
                if (OpenableColumns.DISPLAY_NAME.equals(cols[i])) row[i] = file.getName();
                else if (OpenableColumns.SIZE.equals(cols[i])) row[i] = file.length();
            }
            cursor.addRow(row);
        }
        return cursor;
    }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("Read-only export");
        return ParcelFileDescriptor.open(resolve(uri), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues values, String s, String[] a) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException(); }
}
