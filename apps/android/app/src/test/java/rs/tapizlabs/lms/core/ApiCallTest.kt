package rs.tapizlabs.lms.core

import kotlinx.coroutines.test.runTest
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import retrofit2.HttpException
import retrofit2.Response
import java.io.IOException

/**
 * Covers the error mapping in [apiCall] — the layer that guarantees the UI never
 * sees a raw exception or an English server dev-hint. The happy path and the
 * unexpected-exception path (which touches Android `Log`) are exercised elsewhere
 * / on-device; these stay on pure JVM branches.
 */
class ApiCallTest {

    private val jsonMedia = "application/json".toMediaType()

    private fun <T> httpException(status: Int, body: String): HttpException =
        HttpException(Response.error<T>(status, body.toResponseBody(jsonMedia)))

    @Test
    fun `known error code maps to friendly serbian copy`() = runTest {
        val outcome = apiCall<Unit> {
            throw httpException<Unit>(401, """{"code":"INVALID_CREDENTIALS","message":"Invalid credentials"}""")
        }
        outcome as Outcome.Failure
        assertEquals("Pogrešan email ili lozinka.", outcome.message)
        assertEquals(401, outcome.code)
    }

    @Test
    fun `unknown code on 401 falls back to localized unauthorized message, never server prose`() = runTest {
        val outcome = apiCall<Unit>(unauthorizedMessage = "Sesija je istekla. Prijavi se ponovo.") {
            throw httpException<Unit>(401, """{"code":"SOME_NEW_CODE","message":"Invalid or expired token"}""")
        }
        outcome as Outcome.Failure
        assertEquals("Sesija je istekla. Prijavi se ponovo.", outcome.message)
    }

    @Test
    fun `legacy serbian error body is surfaced when there is no code`() = runTest {
        val outcome = apiCall<Unit> {
            throw httpException<Unit>(400, """{"error":"Broj indeksa je zauzet."}""")
        }
        outcome as Outcome.Failure
        assertEquals("Broj indeksa je zauzet.", outcome.message)
    }

    @Test
    fun `unparseable body falls back to a per-status message`() = runTest {
        val outcome = apiCall<Unit> { throw httpException<Unit>(404, "not json") }
        outcome as Outcome.Failure
        assertEquals("Traženi podatak ne postoji.", outcome.message)
        assertEquals(404, outcome.code)
    }

    @Test
    fun `server 5xx maps to a generic server-error message`() = runTest {
        val outcome = apiCall<Unit> { throw httpException<Unit>(503, "") }
        outcome as Outcome.Failure
        assertTrue(outcome.message.contains("server", ignoreCase = true))
        assertEquals(503, outcome.code)
    }

    @Test
    fun `io exception maps to the offline message with no code`() = runTest {
        val outcome = apiCall<Unit> { throw IOException("no route to host") }
        outcome as Outcome.Failure
        assertEquals("Nema veze sa serverom. Proveri internet konekciju.", outcome.message)
        assertEquals(null, outcome.code)
    }

    @Test
    fun `success passes the value through unchanged`() = runTest {
        val outcome = apiCall { 42 }
        assertEquals(Outcome.Success(42), outcome)
    }

    @Test
    fun `403 failure is flagged as a feature lock`() = runTest {
        val outcome = apiCall<Unit> { throw httpException<Unit>(403, "") }
        outcome as Outcome.Failure
        assertTrue(outcome.isFeatureLocked)
    }
}
