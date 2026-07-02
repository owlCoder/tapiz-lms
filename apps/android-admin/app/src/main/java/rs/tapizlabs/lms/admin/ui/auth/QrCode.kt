package rs.tapizlabs.lms.admin.ui.auth

import android.graphics.Bitmap
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter

/**
 * Renders [content] (the TOTP `otpauthUrl`) as a local QR [Bitmap] — the admin
 * API only ever returns the URL string, never a rendered image, so this is the
 * only way to show a scannable code.
 */
fun renderQrBitmap(content: String, size: Int, dark: Color, light: Color): Bitmap {
    val matrix = QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, size, size)
    val darkArgb = dark.toArgb()
    val lightArgb = light.toArgb()
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    for (x in 0 until size) {
        for (y in 0 until size) {
            bitmap.setPixel(x, y, if (matrix[x, y]) darkArgb else lightArgb)
        }
    }
    return bitmap
}

/** Composable helper caching the rendered bitmap for a given [content]. */
@Composable
fun rememberQrBitmap(content: String, size: Int, dark: Color, light: Color): Bitmap =
    remember(content, size, dark, light) { renderQrBitmap(content, size, dark, light) }
