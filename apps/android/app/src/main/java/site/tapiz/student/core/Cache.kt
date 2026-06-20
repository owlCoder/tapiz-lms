package site.tapiz.student.core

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

    private val mutex = Mutex()
    private val store = HashMap<K, Entry<V>>()

    /** Returns the cached value if still fresh, otherwise runs [loader] and caches it. */
    suspend fun getOrLoad(key: K, loader: suspend () -> Outcome<V>): Outcome<V> {
        mutex.withLock {
            store[key]?.let { if (it.expiresAt > now()) return Outcome.Success(it.value) }
        }
        val result = loader()
        if (result is Outcome.Success) {
            mutex.withLock { store[key] = Entry(result.data, now() + ttlMillis) }
        }
        return result
    }

    /** Drops a single key (e.g. after a mutation invalidates it). */
    suspend fun invalidate(key: K) {
        mutex.withLock { store.remove(key) }
    }

    /** Clears everything (call on logout). */
    suspend fun clear() {
        mutex.withLock { store.clear() }
    }
}
