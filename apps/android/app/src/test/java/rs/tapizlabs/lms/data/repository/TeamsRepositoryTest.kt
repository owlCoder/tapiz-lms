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
import rs.tapizlms.sdk.generated.apis.TeamsApi
import java.util.concurrent.TimeUnit

class TeamsRepositoryTest {
    private lateinit var server: MockWebServer
    private lateinit var repo: TeamsRepository
    private fun team(name: String = "Team") = """{"id":7,"subjectId":5,"name":"$name","scoreColumnId":91,"createdAt":"now","members":[]}"""
    private fun respond(body: String, code: Int = 200) = server.enqueue(MockResponse().setResponseCode(code).setHeader("Content-Type", "application/json").setBody(body))
    private fun <T> Outcome<T>.ok(): T = (this as Outcome.Success).data
    @Before fun setup() {
        server = MockWebServer().also { it.start() }
        val json = Json { ignoreUnknownKeys = true; explicitNulls = true }
        val retrofit = Retrofit.Builder().baseUrl(server.url("api/"))
            .client(OkHttpClient.Builder().callTimeout(3, TimeUnit.SECONDS).build())
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType())).build()
        repo = TeamsRepository(retrofit.create(TeamsApi::class.java), json)
    }
    @After fun stop() { server.shutdown() }
    @Test fun `concurrent subject visits share one list and do not preload roster`() = runTest {
        respond("[${team()}]")
        assertTrue(List(6) { async { repo.teams(5).ok() } }.awaitAll().all { it.single().id == 7 })
        assertEquals(1, repo.teams(5).ok().size)
        assertEquals(1, server.requestCount)
        assertEquals("/api/teams/subjects/5", server.takeRequest().path)
    }
    @Test fun `rename sends only the name preserves score link and returns state without a list read`() = runTest {
        respond("[${team()}]"); repo.teams(5).ok()
        respond(team("A & B"))
        val updated = repo.rename(5, 7, " A & B ").ok()
        assertEquals("A & B", updated.name); assertEquals(91, updated.scoreColumnId)
        assertEquals(2, server.requestCount)
        server.takeRequest()
        val request = server.takeRequest()
        assertEquals("PATCH", request.method); assertEquals("/api/teams/7", request.path)
        assertEquals("""{"name":"A & B"}""", request.body.readUtf8())
        respond("[${team("A & B")}]"); assertEquals("A & B", repo.teams(5).ok().single().name)
        assertEquals(3, server.requestCount)
    }
    @Test fun `bulk add deduplicates ids uses one request and retains partial success details`() = runTest {
        respond("""{"team":${team()},"added":[2],"duplicates":[3]}""")
        val result = repo.addMembers(5, 7, listOf(2, 3, 2)).ok()
        assertEquals(listOf(2), result.added); assertEquals(listOf(3), result.duplicates)
        assertEquals(1, server.requestCount)
        val request = server.takeRequest()
        assertEquals("/api/teams/7/members/bulk", request.path)
        assertEquals("""{"studentIds":[2,3]}""", request.body.readUtf8())
        assertTrue(repo.addMembers(5, 7, emptyList()) is Outcome.Failure)
        assertTrue(repo.addMembers(5, 7, (1..201).toList()) is Outcome.Failure)
        assertEquals(1, server.requestCount)
    }
    @Test fun `failed mutation keeps cached list and another subject stays cached after success`() = runTest {
        respond("[${team()}]"); repo.teams(5).ok()
        respond("[]"); repo.teams(6).ok()
        respond("{\"message\":\"Denied\"}", 403)
        assertTrue(repo.delete(5, 7) is Outcome.Failure)
        assertEquals(1, repo.teams(5).ok().size)
        respond("{\"ok\":true}"); repo.delete(5, 7).ok()
        assertTrue(repo.teams(6).ok().isEmpty())
        respond("[]"); assertTrue(repo.teams(5).ok().isEmpty())
        assertEquals(5, server.requestCount)
    }
    @Test fun `removing a member returns team and explicit refresh and logout clear reads`() = runTest {
        respond(team()); assertEquals(7, repo.removeMember(5, 7, 2).ok().id)
        assertEquals("/api/teams/7/members/2", server.takeRequest().path)
        repeat(3) {
            respond("[${team()}]"); repo.teams(5).ok()
            if (it == 0) repo.refresh(5) else repo.clearCache()
        }
        assertEquals(4, server.requestCount)
    }
}
