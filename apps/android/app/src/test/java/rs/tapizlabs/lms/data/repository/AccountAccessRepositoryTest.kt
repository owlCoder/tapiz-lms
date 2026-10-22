package rs.tapizlabs.lms.data.repository

import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.modules.SerializersModule
import kotlinx.serialization.modules.contextual
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import retrofit2.Retrofit
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.DeviceSession
import rs.tapizlabs.lms.data.remote.AndroidClientIdentity
import rs.tapizlabs.lms.data.remote.ApiUuidSerializer
import rs.tapizlms.sdk.generated.apis.AuthApi
import java.util.UUID
import java.util.concurrent.TimeUnit

class AccountAccessRepositoryTest {
    private lateinit var server: MockWebServer
    private lateinit var repo: AccountAccessRepository
    private var cleared = 0
    private val id = "f34e78bc-a65b-42db-8fa5-9f8744d71764"
    private fun session(current: Boolean = true) = """{"id":"$id","clientName":null,"createdAt":"2026-10-22T12:00:00Z","lastSeenAt":"2026-10-22T13:00:00Z","expiresAt":"2026-11-22T12:00:00Z","isCurrent":$current}"""
    private fun respond(body: String, code: Int = 200) = server.enqueue(MockResponse().setResponseCode(code).setHeader("Content-Type", "application/json").setBody(body))
    private fun <T> Outcome<T>.ok(): T = (this as Outcome.Success).data
    @Before fun setup() {
        server = MockWebServer().also { it.start() }
        val json = Json { ignoreUnknownKeys = true; explicitNulls = true; serializersModule = SerializersModule { contextual(UUID::class, ApiUuidSerializer) } }
        val retrofit = Retrofit.Builder().baseUrl(server.url("api/"))
            .client(OkHttpClient.Builder().addInterceptor(AndroidClientIdentity).callTimeout(3, TimeUnit.SECONDS).build())
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType())).build()
        repo = AccountAccessRepository(retrofit.create(AuthApi::class.java), SessionCleaner { cleared++ })
    }
    @After fun stop() { server.shutdown() }
    @Test fun `explicit QR client header survives the default Android identity`() {
        respond("{}")
        val client = OkHttpClient.Builder().addInterceptor(AndroidClientIdentity).build()
        client.newCall(okhttp3.Request.Builder().url(server.url("api/auth/qr/confirm"))
            .header("x-tapiz-client", "qr-confirm").post(ByteArray(0).toRequestBody()).build()).execute().use { assertTrue(it.isSuccessful) }
        val request = server.takeRequest()
        assertEquals("qr-confirm", request.getHeader("x-tapiz-client"))
        assertTrue(request.getHeader("User-Agent")!!.startsWith("TapizLMS/"))
    }
    @Test fun `session reads decode contextual UUID and stay live without preloading history`() = runTest {
        respond("[${session()}]"); val row = repo.sessions().ok().single()
        assertEquals(id, row.id); assertTrue(row.isCurrent); assertNull(row.clientName)
        respond("[]"); assertTrue(repo.sessions().ok().isEmpty())
        assertEquals(2, server.requestCount)
        val request = server.takeRequest()
        assertEquals("/api/auth/sessions", request.path)
        assertEquals("android", request.getHeader("x-tapiz-client"))
        assertTrue(request.getHeader("User-Agent")!!.startsWith("TapizLMS/"))
    }
    @Test fun `history retains nullable device network and server new device flag`() = runTest {
        respond("""[{"id":7,"device":null,"ipPrefix":null,"method":"password","isNewDevice":true,"createdAt":"2026-10-22T12:00:00Z"}]""")
        val row = repo.history().ok().single()
        assertNull(row.device); assertNull(row.ipPrefix); assertTrue(row.isNewDevice)
        assertEquals("password", row.method); assertEquals("/api/auth/sign-ins", server.takeRequest().path)
        assertEquals(1, server.requestCount)
    }
    @Test fun `revoking current session clears local credentials only after API success and makes no logout request`() = runTest {
        respond("""{"code":"SESSION_REVOKED","message":"Done"}""")
        repo.revoke(DeviceSession(id, isCurrent = true)).ok()
        assertEquals(1, cleared); assertEquals(1, server.requestCount)
        val request = server.takeRequest()
        assertEquals("DELETE", request.method); assertEquals("/api/auth/sessions/$id", request.path)
    }
    @Test fun `failed current revoke leaves local session intact and foreign revoke never clears it`() = runTest {
        respond("""{"code":"INVALID_REQUEST","message":"Done"}""", 400)
        assertTrue(repo.revoke(DeviceSession(id, isCurrent = true)) is Outcome.Failure)
        assertEquals(0, cleared)
        respond("""{"code":"SESSION_REVOKED","message":"Done"}"""); repo.revoke(DeviceSession(id)).ok()
        respond("""{"code":"SESSION_REVOKED","message":"Done"}"""); repo.revokeOthers().ok()
        assertEquals(0, cleared); assertEquals(3, server.requestCount)
        repeat(2) { server.takeRequest() }
        val request = server.takeRequest()
        assertEquals("POST", request.method); assertEquals("/api/auth/sessions/revoke-others", request.path)
        assertEquals(0, request.bodySize)
    }
    @Test fun `rejected reads and invalid UUID never return a cached security snapshot`() = runTest {
        respond("[${session()}]"); repo.sessions().ok()
        respond("""{"code":"SESSION_REVOKED","message":"Done"}""", 401)
        assertEquals(401, (repo.sessions() as Outcome.Failure).code)
        assertTrue(repo.revoke(DeviceSession("invalid", isCurrent = true)) is Outcome.Failure)
        assertEquals(0, cleared); assertEquals(2, server.requestCount)
    }
}
