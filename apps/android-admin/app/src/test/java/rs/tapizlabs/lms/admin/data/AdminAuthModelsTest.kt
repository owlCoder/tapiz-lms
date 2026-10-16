package rs.tapizlabs.lms.admin.data

import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import rs.tapizlabs.lms.admin.data.model.AdminLoginResult
import rs.tapizlabs.lms.admin.data.model.AdminRefreshRequest
import rs.tapizlabs.lms.admin.data.model.AdminTotpConfirmRequest

class AdminAuthModelsTest {
    @Test
    fun `admin totp confirm uses backend wire field`() {
        val json = Json.encodeToString(AdminTotpConfirmRequest(totpCode = "123456"))

        assertTrue(json.contains("\"totpCode\""))
        assertFalse(json.contains("\"code\""))
    }

    private val lenient = Json { ignoreUnknownKeys = true; explicitNulls = false }

    @Test
    fun `verify-2fa result carries the admin app refresh token`() {
        val result = lenient.decodeFromString<AdminLoginResult>(
            """{"token":"a.b.c","role":"super_admin","firstName":"A","lastName":"B","refreshToken":"r.s.t"}""",
        )
        assertEquals("r.s.t", result.refreshToken)
    }

    @Test
    fun `web-style result without a refresh token still parses`() {
        val result = lenient.decodeFromString<AdminLoginResult>("""{"token":"a.b.c","role":"super_admin"}""")
        assertNull(result.refreshToken)
    }

    @Test
    fun `refresh request uses backend wire field`() {
        val json = Json.encodeToString(AdminRefreshRequest(refreshToken = "r.s.t"))
        assertEquals("""{"refreshToken":"r.s.t"}""", json)
    }
}
