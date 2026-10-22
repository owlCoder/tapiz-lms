package rs.tapizlabs.lms

import android.content.Context
import androidx.core.content.FileProvider
import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.toRequestBody
import rs.tapizlabs.lms.core.LocalTestNetworkGuard
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.Material
import java.io.Closeable
import java.util.concurrent.TimeUnit

/** Creates only its own DEMO rows and deletes their exact IDs, including on a failed assertion. */
class LocalSyllabusFixture(private val deps: LocalTestDependencies) : Closeable {
    private val context get() = ApplicationProvider.getApplicationContext<Context>()
    private val client = okhttp3.OkHttpClient.Builder().addInterceptor(LocalTestNetworkGuard())
        .followRedirects(false).followSslRedirects(false).callTimeout(15, TimeUnit.SECONDS).build()
    private val ids = mutableListOf<Int>()
    var subjectId = 0; private set
    var subjectName = ""; private set
    var weekId: Int? = null; private set
    var weekNumber = 0; private set
    lateinit var linked: Material; private set
    lateinit var textOnly: Material; private set
    var hidden = 0; private set
    var deleted = 0; private set
    private fun <T> Outcome<T>.ok(): T = when (this) {
        is Outcome.Success -> data
        is Outcome.Failure -> error("Local DEMO syllabus: HTTP $code $message")
    }
    private suspend fun request(path: String, method: String, body: JsonObject? = null): JsonElement {
        check(BuildConfig.LOCAL_TEST_MODE)
        val token = requireNotNull(deps.tokens().current())
        val request = okhttp3.Request.Builder().url(BuildConfig.API_BASE_URL + path).header("Authorization", "Bearer $token")
            .method(method, body?.toString()?.toRequestBody("application/json".toMediaType())).build()
        return client.newCall(request).execute().use { response ->
            check(response.isSuccessful) { "Local fixture $method failed: ${response.code}" }
            Json.parseToJsonElement(requireNotNull(response.body).string())
        }
    }
    fun create() = runBlocking {
        check(BuildConfig.LOCAL_TEST_MODE)
        deps.auth().logout(); deps.auth().login("asistent@demo.tapiz.local", "DemoLozinka123!").ok()
        val subject = deps.subjects().subjects(false).ok().first { it.code.startsWith("DEMO-") }
        subjectId = subject.id; subjectName = subject.name
        try {
            suspend fun material(title: String): Int = deps.materials().save(subjectId, null, title, "<p>Opis lokalnog materijala za plan rada.</p>", "Android QA Plan").ok().also { ids += it }
            val id = material("Android QA Plan · Priprema i vežbe")
            textOnly = deps.materials().detail(material("Android QA Plan · Uputstvo bez priloga")).ok()
            hidden = material("Android QA Plan · Neobjavljen materijal")
            request("materials/$hidden", "PATCH", buildJsonObject { put("isPublished", false) })
            deleted = material("Android QA Plan · Obrisano")
            repeat(2) { index ->
                val file = java.io.File(context.cacheDir, "android-qa-plan-${index + 1}.pdf")
                val document = android.graphics.pdf.PdfDocument()
                try {
                    val page = document.startPage(android.graphics.pdf.PdfDocument.PageInfo.Builder(300, 300, 1).create())
                    page.canvas.drawText("Local DEMO syllabus ${index + 1}", 20f, 50f, android.graphics.Paint().apply { textSize = 14f })
                    document.finishPage(page); file.outputStream().use(document::writeTo)
                    deps.materials().upload(subjectId, id, FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)).ok()
                } finally { document.close(); file.delete() }
            }
            linked = deps.materials().detail(id).ok()
            val used = deps.learning().syllabus(subjectId).ok().map { it.weekNumber }.toSet()
            weekNumber = (1..52).first { it !in used }
            weekId = request("syllabus/subjects/$subjectId", "POST", buildJsonObject {
                put("weekNumber", weekNumber); put("title", "Android QA Povezani materijali")
                put("description", "Priprema za nedelju: opis, više priloga i dodatno uputstvo.")
                putJsonArray("materialIds") { ids.forEach { add(it) } }
            }).jsonObject.getValue("id").jsonPrimitive.int
            deps.materials().delete(subjectId, deleted).ok(); ids.remove(deleted)
        } catch (failure: Throwable) { close(); throw failure }
    }
    override fun close() = runBlocking {
        if (ids.isEmpty() && weekId == null) return@runBlocking
        deps.auth().logout(); deps.auth().login("asistent@demo.tapiz.local", "DemoLozinka123!").ok()
        weekId?.let { request("syllabus/$it", "DELETE"); weekId = null }
        ids.toList().forEach { deps.materials().delete(subjectId, it).ok(); ids.remove(it) }
    }
}
