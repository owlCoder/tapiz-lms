package rs.tapizlabs.lms.core

import org.junit.Assert.*
import org.junit.Test

class LocalTestNetworkGuardTest {
    @Test fun `local test hosts are an exact allow list`() {
        listOf("localhost", "127.0.0.1", "10.0.2.2").forEach { assertTrue(isLocalTestHost(it)) }
        listOf("tapiz-api-prod.vercel.app", "localhost.evil.invalid", "127.0.0.2", "example.invalid").forEach { assertFalse(isLocalTestHost(it)) }
    }
}
