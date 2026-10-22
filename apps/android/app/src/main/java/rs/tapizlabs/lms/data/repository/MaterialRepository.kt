package rs.tapizlabs.lms.data.repository

import android.net.Uri
import okhttp3.MultipartBody
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.asRequestBody
import retrofit2.HttpException
import retrofit2.Response
import rs.tapizlabs.lms.core.*
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlms.sdk.generated.apis.MaterialsApi
import rs.tapizlms.sdk.generated.models.MaterialCreateRequest
import rs.tapizlms.sdk.generated.models.MaterialUpdateRequest
import javax.inject.Inject
import javax.inject.Singleton

interface MaterialAccess {
    suspend fun page(subject: Int, page: Int): Outcome<MaterialPage>
    suspend fun detail(id: Int): Outcome<Material>
    suspend fun save(subject: Int, id: Int?, title: String, description: String, folder: String): Outcome<Int>
    suspend fun delete(subject: Int, id: Int): Outcome<Unit>
    suspend fun deleteAttachment(subject: Int, id: Int, attachment: Int): Outcome<Unit>
    suspend fun download(id: Int): Outcome<String>
    suspend fun upload(subject: Int, id: Int, uri: Uri): Outcome<Unit>
}

/** Live paginated materials for both roles; all mutations clear the existing student's offline copy. */
@Singleton
class MaterialRepository @Inject constructor(private val api: MaterialsApi, private val raw: TapizApi, private val upload: UploadFile, private val student: StudentRepository) : MaterialAccess {
    private fun <T> Response<T>.checked(): T { if (!isSuccessful) throw HttpException(this); return requireNotNull(body()) }
    override suspend fun page(subject: Int, page: Int): Outcome<MaterialPage> = apiCall { val body = api.materialGetBySubject(subject, page, 20).checked(); MaterialPage(body.data.map { it.toMaterial() }, body.page, body.totalPages) }
    override suspend fun detail(id: Int): Outcome<Material> = apiCall { api.materialGetById(id).checked().toMaterial() }
    override suspend fun save(subject: Int, id: Int?, title: String, description: String, folder: String): Outcome<Int> = apiCall {
        val body = if (id == null) api.materialCreate(subject, MaterialCreateRequest(title.trim(), description, folder)).checked()
        else api.materialUpdate(id, MaterialUpdateRequest(title = title.trim(), description = description, folder = folder)).checked()
        body.id
    }.also { if (it is Outcome.Success) student.invalidateMaterials(subject) }
    override suspend fun delete(subject: Int, id: Int): Outcome<Unit> = apiCall { api.materialDelete(id).checked(); Unit }.also { if (it is Outcome.Success) student.invalidateMaterials(subject) }
    override suspend fun deleteAttachment(subject: Int, id: Int, attachment: Int): Outcome<Unit> = apiCall { api.materialDeleteAttachment(id, attachment).checked(); Unit }.also { if (it is Outcome.Success) student.invalidateMaterials(subject) }
    override suspend fun download(id: Int): Outcome<String> = apiCall { api.materialGetAttachmentDownloadUrl(id).checked().url }
    override suspend fun upload(subject: Int, id: Int, uri: Uri): Outcome<Unit> = apiCall {
        upload.use(uri, MAX_API_UPLOAD_MB) { file, name, mime -> uploadLocal(id, file, name, mime) }
    }.also { if (it is Outcome.Success) student.invalidateMaterials(subject) }
    private suspend fun uploadLocal(id: Int, file: java.io.File, name: String, mime: String) {
        raw.uploadMaterial(id, MultipartBody.Part.createFormData("file", safeUploadName(name), file.asRequestBody(mime.toMediaType()))).checked().close()
    }
}
