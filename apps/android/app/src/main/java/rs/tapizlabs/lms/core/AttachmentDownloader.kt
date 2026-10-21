package rs.tapizlabs.lms.core

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.ResponseBody
import java.io.File
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Downloads a material attachment (streamed through Retrofit so the auth header is
 * attached) into the app's external files `downloads/` dir, then hands it to a
 * viewer app via a [FileProvider] content URI. All disk/network work is off the
 * main thread.
 */
@Singleton
class AttachmentDownloader @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    /** Saves [body] under [fileName], returns the file or null on failure. */
    suspend fun save(fileName: String, body: ResponseBody): File? = withContext(Dispatchers.IO) {
        try {
            val dir = File(context.getExternalFilesDir(null), "downloads").apply { mkdirs() }
            val safeName = fileName.ifBlank { "prilog" }.replace(Regex("[^A-Za-z0-9._-]"), "_")
            val file = File(dir, safeName)
            body.byteStream().use { input ->
                file.outputStream().use { output -> input.copyTo(output) }
            }
            file
        } catch (_: Exception) {
            null
        }
    }

    /**
     * Opens a remote [url] in an external viewer/browser. Used for resources the
     * backend exposes as a signed URL (e.g. post attachments) rather than a
     * streamed body. Returns false if nothing can open it.
     */
    fun openUrl(url: String): Boolean {
        if (rs.tapizlabs.lms.BuildConfig.LOCAL_TEST_MODE &&
            !runCatching { isLocalTestHost(java.net.URI(url).host.orEmpty()) }.getOrDefault(false)) return false
        return try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }

    /** Opens [file] in an external viewer. Returns false if nothing can open it. */
    fun open(file: File, mimeType: String?): Boolean {
        return try {
            val uri: Uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
            val intent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, mimeType ?: "*/*")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }
}
