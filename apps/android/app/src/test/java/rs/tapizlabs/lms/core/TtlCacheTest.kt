package rs.tapizlabs.lms.core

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
    @Test fun `cancelled loader does not strand the next screen`() = runTest {
        val cache = TtlCache<String, Int>(1_000)
        val request = async { cache.getOrLoad("key") { kotlinx.coroutines.awaitCancellation() } }
        testScheduler.runCurrent()
        request.cancel()
        request.join()
        val result = kotlinx.coroutines.withTimeout(1_000) { cache.getOrLoad("key") { Outcome.Success(9) } }
        assertEquals(Outcome.Success(9), result)
    }
    @Test fun `screen cancellation is never converted into a network error`() = runTest {
        val cancellation = kotlinx.coroutines.CancellationException("leaving screen")
        try {
            apiCall<Unit> { throw cancellation }
            org.junit.Assert.fail("Cancellation must propagate")
        } catch (actual: kotlinx.coroutines.CancellationException) { org.junit.Assert.assertSame(cancellation, actual) }
    }

    @Test fun `invalidating one key preserves another key's shared in-flight load`() = runTest {
        val cache = TtlCache<String, Int>(1_000)
        val release = CompletableDeferred<Unit>()
        var loads = 0
        val first = async { cache.getOrLoad("B") { loads++; release.await(); Outcome.Success(2) } }
        testScheduler.runCurrent()
        cache.invalidate("A")
        val second = async { cache.getOrLoad("B") { loads++; Outcome.Success(99) } }
        testScheduler.runCurrent()
        release.complete(Unit)
        assertEquals(Outcome.Success(2), first.await())
        assertEquals(Outcome.Success(2), second.await())
        assertEquals(Outcome.Success(2), cache.getOrLoad("B") { loads++; Outcome.Success(99) })
        assertEquals(1, loads)
    }
    @Test fun `an invalidated request cannot overwrite a newer value for that key`() = runTest {
        val cache = TtlCache<String, Int>(1_000)
        val release = CompletableDeferred<Unit>()
        val old = async { cache.getOrLoad("A") { release.await(); Outcome.Success(1) } }
        testScheduler.runCurrent()
        cache.invalidate("A")
        assertEquals(Outcome.Success(2), cache.getOrLoad("A") { Outcome.Success(2) })
        release.complete(Unit); old.await()
        assertEquals(Outcome.Success(2), cache.getOrLoad("A") { Outcome.Success(99) })
    }
    @Test fun `clearing cache separates new session requests from old in-flight loads`() = runTest {
        val cache = TtlCache<String, Int>(1_000)
        val oldRelease = CompletableDeferred<Unit>()
        val newRelease = CompletableDeferred<Unit>()
        val old = async { cache.getOrLoad("A") { oldRelease.await(); Outcome.Success(1) } }
        testScheduler.runCurrent(); cache.clear()
        val fresh = async { cache.getOrLoad("A") { newRelease.await(); Outcome.Success(2) } }
        testScheduler.runCurrent()
        oldRelease.complete(Unit); old.await()
        val follower = async { cache.getOrLoad("A") { Outcome.Success(99) } }
        testScheduler.runCurrent(); newRelease.complete(Unit)
        assertEquals(Outcome.Success(2), fresh.await())
        assertEquals(Outcome.Success(2), follower.await())
    }
}
