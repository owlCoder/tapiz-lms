package rs.tapizlabs.lms.admin.data.remote

import android.content.Context
import android.content.Intent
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
 * opens it with a viewer app through a [FileProvider] URI. Reuses the app's
 * shared [OkHttpClient] so the `Authorization` header from [AuthInterceptor]
 * is attached automatically.
 */
@Singleton
class PdfDownloader @Inject constructor(
    private val client: OkHttpClient,
) {
    sealed interface Result {
        data class Success(val file: File) : Result
        data class Failure(val message: String) : Result
    }

    /** Downloads `GET admin/billing/{id}/pdf` and saves it under the app's external files dir. */
    suspend fun download(context: Context, invoiceId: Int, fileName: String): Result = withContext(Dispatchers.IO) {
        val url = BuildConfig.API_BASE_URL.trimEnd('/') + "/admin/billing/$invoiceId/pdf"
        val request = Request.Builder().url(url).get().build()
        try {
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    return@withContext Result.Failure("Preuzimanje nije uspelo (${response.code}).")
                }
                val body = response.body ?: return@withContext Result.Failure("Prazan odgovor servera.")
                val dir = File(context.getExternalFilesDir(null), "downloads").apply { mkdirs() }
                val file = File(dir, fileName)
                file.outputStream().use { out -> body.byteStream().copyTo(out) }
                Result.Success(file)
            }
        } catch (e: IOException) {
            Result.Failure("Nema veze sa serverom. Proveri internet konekciju.")
        }
    }

    /** Opens a previously downloaded PDF with an external viewer via a content:// URI. */
    fun openFile(context: Context, file: File) {
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/pdf")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }
}
