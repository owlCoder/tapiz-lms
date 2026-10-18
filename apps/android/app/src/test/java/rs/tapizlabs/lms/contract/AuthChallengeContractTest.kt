package rs.tapizlabs.lms.contract

import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.Assert.assertEquals
import org.junit.Test
import retrofit2.Retrofit
import rs.tapizlabs.lms.data.model.LoginRequest
import rs.tapizlabs.lms.data.model.Verify2faRequest
import rs.tapizlabs.lms.data.remote.TapizApi

class AuthChallengeContractTest {
    @Test
    fun `password challenge survives decoding and is sent with a recovery code`() = runTest {
        val server = MockWebServer()
        server.start()
        try {
            val token = "a".repeat(64)
            val json = Json { ignoreUnknownKeys = true }
            val api =
                Retrofit.Builder()
                    .baseUrl(server.url("api/"))
                    .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
                    .build()
                    .create(TapizApi::class.java)
            server.enqueue(
                MockResponse()
                    .setBody(
                        """{"twoFactorRequired":true,"twoFactorMethod":"totp","email":"ana@uns.ac.rs","challengeToken":"$token"}"""
                    )
            )
            val challenge = api.login(LoginRequest("ana@uns.ac.rs", "password"))
            assertEquals(token, challenge.challengeToken)
            assertEquals("/api/auth/login", server.takeRequest().path)
            server.enqueue(MockResponse().setBody("""{"token":"jwt","role":"student"}"""))
            val result =
                api.verify2fa(
                    Verify2faRequest(
                        challengeToken = challenge.challengeToken!!,
                        email = challenge.email!!,
                        code = "A3F2C1B4E7",
                    )
                )
            val request = server.takeRequest()
            assertEquals("/api/auth/verify-2fa", request.path)
            val body = json.parseToJsonElement(request.body.readUtf8()).jsonObject
            assertEquals(token, body["challengeToken"]!!.jsonPrimitive.content)
            assertEquals("A3F2C1B4E7", body["code"]!!.jsonPrimitive.content)
            assertEquals("jwt", result.token)
        } finally {
            server.shutdown()
        }
    }
}
