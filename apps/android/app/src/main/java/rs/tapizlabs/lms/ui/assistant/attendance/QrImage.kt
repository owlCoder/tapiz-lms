package rs.tapizlabs.lms.ui.assistant.attendance

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.i18n.LocalStrings

/**
 * Renders a `data:image/png;base64,…` QR produced by the backend. The PNG is
 * decoded once (keyed by [dataUrl]) and drawn on a white plate so the QR stays
 * scannable in dark theme. Returns an empty box if the payload can't be decoded.
 */
@Composable
fun QrImage(dataUrl: String, modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    val bitmap = remember(dataUrl) { decodeDataUrl(dataUrl) }
    Box(
        modifier = modifier
            .size(300.dp)
            .clip(RoundedCornerShape(20.dp))
            .background(Color.White)
            .padding(12.dp),
        contentAlignment = Alignment.Center,
    ) {
        if (bitmap != null) {
            Image(
                bitmap = bitmap.asImageBitmap(),
                contentDescription = strings.assistantQrContentDescription,
                contentScale = ContentScale.Fit,
                modifier = Modifier.fillMaxSize(),
            )
        }
    }
}

private fun decodeDataUrl(dataUrl: String): android.graphics.Bitmap? = try {
    val base64 = dataUrl.substringAfter("base64,", missingDelimiterValue = "")
    if (base64.isBlank()) null
    else {
        val bytes = Base64.decode(base64, Base64.DEFAULT)
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
    }
} catch (_: Exception) {
    null
}
