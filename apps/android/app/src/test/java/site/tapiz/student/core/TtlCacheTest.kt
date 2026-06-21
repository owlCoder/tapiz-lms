package site.tapiz.student.core

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Test

class TtlCacheTest {
    @Test
    fun `concurrent callers share one load`() = runTest {
        val cache = TtlCache<String, Int>(ttlMillis = 1_000)
        val release = CompletableDeferred<Unit>()
        var loads = 0

        val results = List(8) {
            async {
                cache.getOrLoad("key") {
                    loads++
                    release.await()
                    Outcome.Success(42)
                }
            }
        }
        testScheduler.runCurrent()
        release.complete(Unit)

        assertEquals(List(8) { Outcome.Success(42) }, results.awaitAll())
        assertEquals(1, loads)
    }

    @Test
    fun `expired value is returned when refresh fails`() = runTest {
        var now = 0L
        val cache = TtlCache<String, Int>(ttlMillis = 10, now = { now })
        cache.getOrLoad("key") { Outcome.Success(7) }
        now = 11

        val result = cache.getOrLoad("key") { Outcome.Failure("offline") }

        assertEquals(Outcome.Success(7), result)
    }

    @Test
    fun `authorization failure never exposes stale data`() = runTest {
        var now = 0L
        val cache = TtlCache<String, Int>(ttlMillis = 10, now = { now })
        cache.getOrLoad("key") { Outcome.Success(7) }
        now = 11

        val result = cache.getOrLoad("key") { Outcome.Failure("forbidden", 403) }

        assertEquals(Outcome.Failure("forbidden", 403), result)
    }

    @Test
    fun `clear prevents an older request from repopulating cache`() = runTest {
        val cache = TtlCache<String, Int>(ttlMillis = 1_000)
        val release = CompletableDeferred<Unit>()
        var loads = 0

        val oldRequest = async {
            cache.getOrLoad("key") {
                loads++
                release.await()
                Outcome.Success(1)
            }
        }
        testScheduler.runCurrent()
        cache.clear()
        release.complete(Unit)
        oldRequest.await()

        val fresh = cache.getOrLoad("key") {
            loads++
            Outcome.Success(2)
        }
        assertEquals(Outcome.Success(2), fresh)
        assertEquals(2, loads)
    }

    @Test
    fun `invalidate forces a fresh load`() = runTest {
        val cache = TtlCache<String, Int>(ttlMillis = 1_000)
        var value = 1
        cache.getOrLoad("key") { Outcome.Success(value) }
        value = 2
        cache.invalidate("key")

        assertEquals(Outcome.Success(2), cache.getOrLoad("key") { Outcome.Success(value) })
    }
}
