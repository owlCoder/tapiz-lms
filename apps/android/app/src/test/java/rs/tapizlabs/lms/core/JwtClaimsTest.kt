package rs.tapizlabs.lms.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Base64

/**
 * Covers [JwtClaims] decoding — the claims that drive role-aware navigation and paid
 * feature gating, parsed from a token the client does not control. Two properties matter:
 * the happy path reads the claims web's `usePlan()` reads, and *every* malformed input
 * fails closed to [JwtClaims.EMPTY] (starter plan, no institution binding) rather than
 * throwing into the UI or silently unlocking a feature.
 *
 * Goes through `decodeWith` with `java.util.Base64`, since `android.util.Base64` is an
 * unmocked stub in JVM unit tests — same parsing code, real base64.
 */
class JwtClaimsTest {

    private val urlDecoder: (String) -> ByteArray = { Base64.getUrlDecoder().decode(it) }

    private fun tokenOf(payloadJson: String): String {
        val encode = { s: String -> Base64.getUrlEncoder().withoutPadding().encodeToString(s.toByteArray()) }
        return "${encode("""{"alg":"HS256"}""")}.${encode(payloadJson)}.signature"
    }

    private fun decode(payloadJson: String) = JwtClaims.decodeWith(tokenOf(payloadJson), urlDecoder)

    @Test
    fun `decodes the gating claims from a well-formed token`() {
        val claims = decode(
            """{"plan":"pro","role":"student","facultyId":7,"universityId":3,
               "planExpiresAt":"2026-12-31T00:00:00.000Z",
               "universityName":"Univerzitet u Beogradu","facultyName":"FON"}""",
        )

        assertEquals("pro", claims.plan)
        assertEquals("student", claims.role)
        assertEquals(7, claims.facultyId)
        assertEquals(3, claims.universityId)
        assertEquals("2026-12-31T00:00:00.000Z", claims.planExpiresAt)
        assertEquals("Univerzitet u Beogradu", claims.universityName)
        assertEquals("FON", claims.facultyName)
    }

    @Test
    fun `absent claims are null rather than defaulted`() {
        val claims = decode("""{"role":"student"}""")

        assertEquals("student", claims.role)
        assertNull(claims.plan)
        assertNull(claims.facultyId)
        assertNull(claims.universityId)
        assertNull(claims.planExpiresAt)
    }

    @Test
    fun `blank strings and the literal null string are treated as absent`() {
        // The backend has emitted both shapes; neither should surface as a displayable value.
        val claims = decode("""{"plan":"","facultyName":"   ","universityName":null}""")

        assertNull(claims.plan)
        assertNull(claims.facultyName)
        assertNull(claims.universityName)
    }

    @Test
    fun `unknown claims do not break decoding`() {
        val claims = decode("""{"plan":"pro","somethingNewFromBackend":{"nested":true}}""")

        assertEquals("pro", claims.plan)
    }

    @Test
    fun `malformed tokens all fail closed to EMPTY`() {
        val malformed = listOf(
            null,
            "",
            "   ",
            "not-a-jwt",                       // no segments
            "onlyonesegment",                  // no payload segment
            "header.!!!not-base64!!!.sig",     // payload isn't base64
            tokenOf("not json at all"),        // payload isn't JSON
            tokenOf("""["array","not","object"]"""), // JSON, but not an object
        )

        for (token in malformed) {
            assertEquals("expected EMPTY for <$token>", JwtClaims.EMPTY, JwtClaims.decodeWith(token, urlDecoder))
        }
    }

    @Test
    fun `license resolves only for a bound non-super-admin user`() {
        assertTrue(decode("""{"role":"student","facultyId":7}""").canResolveLicense)
        assertTrue(decode("""{"role":"assistant","universityId":3}""").canResolveLicense)

        // Unbound user has nothing to resolve a snapshot against.
        assertFalse(decode("""{"role":"student"}""").canResolveLicense)
        // super_admin is excluded even when bound (web parity).
        assertFalse(decode("""{"role":"super_admin","facultyId":7,"universityId":3}""").canResolveLicense)
        // A token that failed to decode must never look license-eligible.
        assertFalse(JwtClaims.EMPTY.canResolveLicense)
    }
}
