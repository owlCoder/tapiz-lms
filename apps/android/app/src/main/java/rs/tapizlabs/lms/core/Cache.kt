package rs.tapizlabs.lms.core

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/**
 * Tiny in-memory TTL cache. Keeps recently fetched API responses around for a
 * short window so navigating between screens (Home → Subjects → back, switching
 * calendar days, etc.) doesn't re-hit the REST API — and therefore doesn't tie
 * up database connections — on every recomposition or revisit.
 *
 * It is a process-lifetime memory cache only (cleared on logout / app kill); it
 * is not persisted to disk.
 */
class TtlCache<K : Any, V>(
    private val ttlMillis: Long,
    private val now: () -> Long = { System.currentTimeMillis() },
) {
    private data class Entry<V>(val value: V, val expiresAt: Long)
    private data class Load<V>(
        val generation: Long,
        val result: CompletableDeferred<Outcome<V>>,
    )

    private val mutex = Mutex()
    private val store = HashMap<K, Entry<V>>()
    private val inFlight = HashMap<K, Load<V>>()
    private var generation = 0L

    /**
     * Returns a fresh value, sharing one loader between concurrent callers.
     * An expired value is retained as an offline fallback when refresh fails.
     */
    suspend fun getOrLoad(key: K, loader: suspend () -> Outcome<V>): Outcome<V> {
        var leader = false
        var stale: Entry<V>? = null
        val load = mutex.withLock {
            store[key]?.let { entry ->
                if (entry.expiresAt > now()) return Outcome.Success(entry.value)
                stale = entry
            }
            inFlight[key]?.takeIf { it.generation == generation } ?: Load<V>(
                generation = generation,
                result = CompletableDeferred(),
            ).also {
                inFlight[key] = it
                leader = true
            }
        }

        if (!leader) return load.result.await()

        return try {
            val refreshed = loader()
            val canUseStale = refreshed is Outcome.Failure &&
                (refreshed.code == null || refreshed.code >= 500)
            val delivered = if (canUseStale && stale != null) {
                Outcome.Success(stale.value)
            } else {
                refreshed
            }
            mutex.withLock {
                if (load.generation == generation && refreshed is Outcome.Success) {
                    store[key] = Entry(refreshed.data, now() + ttlMillis)
                }
                if (inFlight[key] === load) inFlight.remove(key)
            }
            load.result.complete(delivered)
            delivered
        } catch (error: Throwable) {
            // A cancelled screen must still release followers of its shared request.
            withContext(NonCancellable) {
                mutex.withLock { if (inFlight[key] === load) inFlight.remove(key) }
                load.result.completeExceptionally(error)
            }
            throw error
        }
    }

    /** Drops a single key (e.g. after a mutation invalidates it). */
    suspend fun invalidate(key: K) {
        mutex.withLock {
            generation++
            store.remove(key)
            inFlight.remove(key)
        }
    }

    /** Clears everything (call on logout). */
    suspend fun clear() {
        mutex.withLock {
            generation++
            store.clear()
            inFlight.clear()
        }
    }
}
