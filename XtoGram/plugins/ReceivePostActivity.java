package threadtile.plugin;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class ReceivePostActivity extends Activity {
    private static final Pattern POST = Pattern.compile(
        "(?i)https?://(?:(?:www|mobile|m)\\.)?(?:x\\.com|twitter\\.com)/(?:[a-z0-9_]+|i/web)/status/([0-9]{1,20})(?![a-z0-9_])"
    );

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Intent incoming = getIntent();
        if (Intent.ACTION_SEND.equals(incoming.getAction()) && "text/plain".equals(incoming.getType())) {
            CharSequence text = incoming.getCharSequenceExtra(Intent.EXTRA_TEXT);
            Matcher match = POST.matcher(text == null ? "" : text);
            Uri.Builder route = Uri.parse("threadtile:///quick-share").buildUpon()
                .appendQueryParameter("request", UUID.randomUUID().toString());
            if (match.find()) route.appendQueryParameter("id", match.group(1));
            Intent open = new Intent(Intent.ACTION_VIEW, route.build(), this, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(open);
        }
        finish();
    }
}
