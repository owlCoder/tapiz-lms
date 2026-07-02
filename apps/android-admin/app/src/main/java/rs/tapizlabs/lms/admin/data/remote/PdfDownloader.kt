package rs.tapizlabs.lms.admin.data.remote

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import rs.tapizlabs.lms.admin.BuildConfig
import java.io.File
import java.io.IOException
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Downloads an invoice PDF via a hand-written OkHttp GET (the generated SDK's
 * `billingPdf` is TypeScript-only — not part of the Kotlin client target) and
 * saves it into the device's public Downloads folder (visible in the Files app
 * and any Downloads-aware picker, not just this app's private sandbox) via
 * [MediaStore.Downloads] on API 29+, falling back to the legacy public Downloads
 * directory on API 26-28. Reuses the app's shared [OkHttpClient] so the
 * `Authorization` header from [AuthInterceptor] is attached automatically.
 */
@Singleton
class PdfDownloader @Inject constructor(
    private val client: OkHttpClient,
) {
    sealed interface Result {
        data class Success(val uri: Uri, val displayName: String) : Result
        data class Failure(val message: String) : Result
    }

    /** Downloads `GET admin/billing/{id}/pdf` and saves it to the public Downloads collection. */
    suspend fun download(context: Context, invoiceId: Int, fileName: String): Result = withContext(Dispatchers.IO) {
        val url = BuildConfig.API_BASE_URL.trimEnd('/') + "/admin/billing/$invoiceId/pdf"
        val request = Request.Builder().url(url).get().build()
        try {
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.Failure("Preuzimanje nije uspelo (${response.code}).")
                }
                val body = response.body ?: return@withContext Result.Failure("Prazan odgovor servera.")
                val bytes = body.byteStream()
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val resolver = context.contentResolver
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                        put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI
                    val uri = resolver.insert(collection, values)
                        ?: return@withContext Result.Failure("Nije moguće kreirati fajl u Downloads.")
                    resolver.openOutputStream(uri)?.use { out -> bytes.copyTo(out) }
                        ?: return@withContext Result.Failure("Nije moguće upisati fajl u Downloads.")
                    values.clear()
                    values.put(MediaStore.Downloads.IS_PENDING, 0)
                    resolver.update(uri, values, null, null)
                    Result.Success(uri, fileName)
                } else {
                    @Suppress("DEPRECATION")
                    val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                    dir.mkdirs()
                    val file = File(dir, fileName)
                    file.outputStream().use { out -> bytes.copyTo(out) }
                    Result.Success(FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file), fileName)
                }
            }
        } catch (e: IOException) {
            Result.Failure("Nema veze sa serverom. Proveri internet konekciju.")
        } catch (e: SecurityException) {
            Result.Failure("Nema dozvole za upis u Downloads.")
        }
    }

    /**
     * Opens a previously downloaded PDF with an external viewer via its content:// URI.
     * Returns false (instead of crashing) if no app can handle it — common on bare
     * emulators/devices with no PDF viewer installed, or without the `<queries>`
     * package-visibility declaration this app's manifest needs for API 30+.
     */
    fun openFile(context: Context, uri: Uri): Boolean {
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/pdf")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        return try {
            context.startActivity(intent)
            true
        } catch (e: android.content.ActivityNotFoundException) {
            false
        }
    }
}
