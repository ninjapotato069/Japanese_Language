package com.jlptcheatcodes.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import java.io.IOException;
import java.io.OutputStream;

/** Android 10+ only: put a file in the phone's Downloads folder. No permission is needed for files the app makes itself. */
final class Downloads29 {
    private Downloads29() { }

    static Uri save(Context c, String name, String mime, byte[] data) throws IOException {
        ContentResolver r = c.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri u = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (u == null) throw new IOException("no place to save");
        try {
            OutputStream o = r.openOutputStream(u);
            if (o == null) throw new IOException("cannot write");
            try { o.write(data); } finally { o.close(); }
        } catch (IOException e) { r.delete(u, null, null); throw e; }
        ContentValues done = new ContentValues();
        done.put(MediaStore.MediaColumns.IS_PENDING, 0);
        r.update(u, done, null, null);
        return u;
    }
}
