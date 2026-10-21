package rs.tapizlabs.lms.contract

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import rs.tapizlabs.lms.ui.attendance.ScanViewModel

class WebLoginQrTest {
    @Test fun `production web QR extracts token`() {
        assertEquals("login-token", ScanViewModel.parseLoginToken("https://tapizlms.vercel.app/qr-confirm?token=login-token"))
        assertEquals("login-token", ScanViewModel.parseLoginToken(" https://TAPIZLMS.vercel.app/qr-confirm?source=web&token=login-token "))
    }

    @Test fun `other hosts cannot prompt web login approval`() {
        listOf(
            "vercel.app", "other.vercel.app", "preview.tapizlms.vercel.app",
            "tapizlms.vercel.app.evil.invalid", "evil-tapizlms.vercel.app", "example.invalid",
        ).forEach { host ->
            assertNull(host, ScanViewModel.parseLoginToken("https://$host/qr-confirm?token=login-token"))
        }
        assertNull(ScanViewModel.parseLoginToken("https://tapizlms.vercel.app@evil.invalid/qr-confirm?token=login-token"))
    }

    @Test fun `invalid scheme path and missing tokens are rejected`() {
        listOf(
            "http://tapizlms.vercel.app/qr-confirm?token=login-token",
            "https://tapizlms.vercel.app:8443/qr-confirm?token=login-token",
            "https://tapizlms.vercel.app/not-qr-confirm?token=login-token",
            "https://tapizlms.vercel.app/qr-confirm",
            "https://tapizlms.vercel.app/qr-confirm?token=",
            "{ sessionId: 7 }", "7:attendance-token", "not a URL",
        ).forEach { assertNull(it, ScanViewModel.parseLoginToken(it)) }
    }
}
