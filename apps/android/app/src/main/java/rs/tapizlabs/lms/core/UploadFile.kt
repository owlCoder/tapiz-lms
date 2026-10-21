package rs.tapizlabs.lms.core

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import javax.inject.Inject

// Leave room for multipart framing under the API production profile's 4.5 MB request limit.
const val MAX_API_UPLOAD_MB = 4

class UploadFile @Inject constructor(@ApplicationContext private val context: Context) {
    suspend fun <T> use(uri: Uri, maxMb: Int, allowedMimeTypes: List<String> = emptyList(), block: suspend (File, String, String) -> T): T = withContext(Dispatchers.IO) {
        val resolver = context.contentResolver
        val mime = resolver.getType(uri) ?: "application/octet-stream"
        val name = resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } ?: "upload"
        if (allowedMimeTypes.isNotEmpty() && mime !in allowedMimeTypes) throw UploadValidationException(CurrentUploadMessages.type())
        val max = maxMb.coerceIn(1, 100).toLong() * 1024 * 1024
        val temp = File.createTempFile("tapiz-upload-", ".upload", context.cacheDir)
        try {
            resolver.openInputStream(uri).use { input -> requireNotNull(input); temp.outputStream().use { output ->
                val buffer = ByteArray(8192); var total = 0L
                while (true) { val read = input.read(buffer); if (read < 0) break; total += read; if (total > max) throw UploadValidationException(CurrentUploadMessages.size(maxMb)); output.write(buffer, 0, read) }
            } }
            block(temp, safeUploadName(name), mime)
        } finally { temp.delete() }
    }
}
internal fun safeUploadName(name: String) = name.substringAfterLast('/').substringAfterLast('\\').replace("\"", "_").replace("\r", "_").replace("\n", "_")
class UploadValidationException(message: String) : Exception(message)
private object CurrentUploadMessages {
    fun type() = rs.tapizlabs.lms.ui.i18n.CurrentStrings.value.practical.invalidType
    fun size(maxMb: Int) = "${rs.tapizlabs.lms.ui.i18n.CurrentStrings.value.practical.fileLimit}: $maxMb MB"
}
