package rs.tapizlabs.lms.data.repository

import android.net.Uri
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.MultipartBody
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.asRequestBody
import retrofit2.HttpException
import retrofit2.Response
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlms.sdk.generated.apis.KnowledgeApi
import rs.tapizlms.sdk.generated.models.KnowledgeSubmissionGradeRequest
import java.io.File
import java.math.BigDecimal
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class PracticalRepository @Inject constructor(private val api: KnowledgeApi, private val raw: TapizApi, private val json: Json, private val upload: rs.tapizlabs.lms.core.UploadFile) {
    private fun <T> Response<T>.checked(): T { if (!isSuccessful) throw HttpException(this); return requireNotNull(body()) }
    private inline fun <reified W, reified M> W.model(): M = json.decodeFromString(json.encodeToString(this))
    suspend fun activities(subjectId: Int): Outcome<List<PracticalActivity>> = apiCall { api.knowledgePracticalBySubject(subjectId).checked().map { it.model() } }
    suspend fun detail(id: Int): Outcome<PracticalActivity> = apiCall { api.knowledgePracticalDetail(id).checked().model() }
    suspend fun mySubmission(id: Int): Outcome<PracticalSubmission?> = apiCall { json.decodeFromString(raw.mySubmissionRaw(id).checked().string()) }
    suspend fun submissions(id: Int): Outcome<List<PracticalSubmission>> = apiCall { api.knowledgeSubmissionsList(id).checked().map { it.model() } }
    suspend fun deleteFile(activity: Int, file: Int): Outcome<Unit> = apiCall { api.knowledgeSubmissionFileDelete(activity, file).checked(); Unit }
    suspend fun grade(submission: Int, score: Double?, comment: String): Outcome<Unit> = apiCall { api.knowledgeSubmissionGrade(submission, KnowledgeSubmissionGradeRequest(score?.let { BigDecimal.valueOf(it) }, comment)).checked(); Unit }
    suspend fun download(id: Int, submission: Boolean): Outcome<String> = apiCall {
        if (submission) api.knowledgeSubmissionFileDownload(id).checked().url else api.knowledgePracticalAttachmentDownload(id).checked().url
    }
    suspend fun submit(activity: PracticalActivity, uri: Uri): Outcome<Unit> = apiCall {
        upload.use(uri, activity.uploadLimitMb, activity.allowedMimeTypes) { file, name, mime -> uploadFile(activity.id, file, name, mime) }
    }
    private suspend fun uploadFile(id: Int, file: File, name: String, mime: String) {
        val safeName = rs.tapizlabs.lms.core.safeUploadName(name)
        raw.submitPractical(id, MultipartBody.Part.createFormData("file", safeName, file.asRequestBody(mime.toMediaType()))).checked().close()
    }
}
