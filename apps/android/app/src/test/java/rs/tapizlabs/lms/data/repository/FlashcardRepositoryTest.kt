package rs.tapizlabs.lms.data.repository

import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import retrofit2.Retrofit
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.StudyShareLink
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlms.sdk.generated.apis.FlashcardsApi
import java.util.concurrent.TimeUnit

class FlashcardRepositoryTest {
    private lateinit var server: MockWebServer
    private lateinit var repo: FlashcardRepository
    private val set = """{"id":1,"name":"Set","subjectId":5,"subjectName":"Demo","subjectAcademicYear":"2026/27","studentId":1,"cardCount":1,"createdAt":"now","updatedAt":"now"}"""
    private fun card(answer: String = "4") = """{"id":7,"setId":1,"question":"2+2?","answer":"$answer","position":0,"createdAt":"now"}"""
    private fun respond(body: String, code: Int = 200) = server.enqueue(MockResponse().setResponseCode(code).setBody(body).setHeader("Content-Type", "application/json"))
    private fun <T> Outcome<T>.ok(): T = (this as Outcome.Success).data

    @Before fun setup() {
        server = MockWebServer().also { it.start() }
        val json = Json { ignoreUnknownKeys = true; explicitNulls = true }
        val retrofit = Retrofit.Builder().baseUrl(server.url("api/"))
            .client(OkHttpClient.Builder().callTimeout(3, TimeUnit.SECONDS).build())
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType())).build()
        repo = FlashcardRepository(retrofit.create(FlashcardsApi::class.java), retrofit.create(TapizApi::class.java), json)
    }
    @After fun stop() { server.shutdown() }

    @Test fun `concurrent visits share reads and reopening cards performs no extra request`() = runTest {
        respond("[$set]")
        val results = List(6) { async { repo.sets().ok() } }.awaitAll()
        assertTrue(results.all { it.single().name == "Set" })
        respond("[${card()}]")
        repeat(3) { assertEquals("4", repo.cards(1, false).ok().single().answer) }
        assertEquals(2, server.requestCount)
    }
    @Test fun `editing a card invalidates its contents and preserves the set list`() = runTest {
        respond("[$set]"); repo.sets().ok()
        respond("[${card()}]"); repo.cards(1, false).ok()
        respond(card("6")); repo.saveCard(1, 7, "3+3?", "6").ok()
        respond("[${card("6")}]")
        assertEquals("6", repo.cards(1, false).ok().single().answer)
        assertEquals(1, repo.sets().ok().size)
        assertEquals(4, server.requestCount)
        repeat(2) { server.takeRequest() }
        assertEquals("PATCH", server.takeRequest().method)
    }
    @Test fun `adding and deleting cards refresh counts while published cards with the same id stay cached`() = runTest {
        respond("[$set]"); repo.sets().ok()
        respond("[${card()}]"); repo.cards(1, false).ok()
        respond("[${card("published")}]"); repo.cards(1, true).ok()
        respond(card("new"), 201); repo.saveCard(1, null, "New?", "new").ok()
        respond("[$set]"); repo.sets().ok()
        respond("[${card("new")}]"); assertEquals("new", repo.cards(1, false).ok().single().answer)
        assertEquals("published", repo.cards(1, true).ok().single().answer)
        respond("{\"ok\":true}"); repo.deleteCard(1, 7).ok()
        respond("[]"); assertTrue(repo.cards(1, false).ok().isEmpty())
        respond("[]"); assertTrue(repo.sets().ok().isEmpty())
        assertEquals(9, server.requestCount)
    }
    @Test fun `failed writes retain the last successful cards`() = runTest {
        respond("[${card()}]"); repo.cards(1, false).ok()
        respond("{\"code\":\"FAILED\"}", 500)
        assertTrue(repo.saveCard(1, 7, "New?", "6") is Outcome.Failure)
        assertEquals("4", repo.cards(1, false).ok().single().answer)
        assertEquals(2, server.requestCount)
    }
    @Test fun `logout cache clearing and explicit refresh discard private and published values`() = runTest {
        repeat(3) { pass ->
            respond("[$set]"); repo.sets().ok()
            respond("[${card()}]"); repo.cards(1, false).ok()
            respond("[${card("published")}]"); repo.cards(1, true).ok()
            respond("[]"); repo.publishedSets(5).ok()
            if (pass == 0) repo.clearCache() else repo.refreshFlashcards()
        }
        assertEquals(12, server.requestCount)
    }
    @Test fun `sharing decodes null and always reads live state after creating or revoking`() = runTest {
        respond("null"); assertNull(repo.shareLink(1).ok())
        respond("{\"token\":\"abc\",\"expiresAt\":null}", 201)
        assertEquals("abc", repo.createShareLink(1).ok().token)
        respond("{\"token\":\"abc\",\"expiresAt\":null}")
        assertEquals("abc", repo.shareLink(1).ok()?.token)
        respond("{\"ok\":true}"); repo.revokeShareLink(1).ok()
        respond("null"); assertNull(repo.shareLink(1).ok())
        assertEquals(5, server.requestCount)
        server.takeRequest()
        val create = server.takeRequest()
        assertEquals("POST", create.method)
        assertEquals("/api/flashcards/sets/1/share", create.path)
        assertEquals("{}", create.body.readUtf8()) // Same no-expiry behavior as web.
        server.takeRequest()
        assertEquals("DELETE", server.takeRequest().method)
    }
    @Test fun `public links use the configured web origin and encode the opaque token`() {
        assertEquals("https://tapizlms.vercel.app/public/flashcard-sets/abc", StudyShareLink("abc").publicUrl("https://tapizlms.vercel.app"))
        assertEquals("http://127.0.0.1:5173/public/flashcard-sets/a%2Fb%3Ftoken=x", StudyShareLink("a/b?token=x").publicUrl("http://127.0.0.1:5173"))
    }
}
