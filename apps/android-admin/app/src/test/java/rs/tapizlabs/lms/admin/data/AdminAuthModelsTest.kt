package rs.tapizlabs.lms.admin.data

import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import rs.tapizlabs.lms.admin.data.model.AdminTotpConfirmRequest

class AdminAuthModelsTest {
    @Test
    fun `admin totp confirm uses backend wire field`() {
        val json = Json.encodeToString(AdminTotpConfirmRequest(totpCode = "123456"))

        assertTrue(json.contains("\"totpCode\""))
        assertFalse(json.contains("\"code\""))
    }
}
