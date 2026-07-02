package rs.tapizlabs.lms.admin.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import rs.tapizlabs.lms.admin.core.Outcome
import javax.inject.Inject
import javax.inject.Singleton

private val Context.offlineDataStore by preferencesDataStore(name = "tapiz_admin_offline_cache")

/** Small persistent stale-if-offline cache for read-only API models. */
@Singleton
class OfflineCache @Inject constructor(
    @ApplicationContext private val context: Context,
    private val json: Json,
    private val crypto: Crypto,
) {
    private val mutex = Mutex()
    private var generation = 0L
    private val maxStaleMillis = 7L * 24 * 60 * 60 * 1_000

    suspend fun <T> getOrFetch(
        key: String,
        serializer: KSerializer<T>,
        fetch: suspend () -> Outcome<T>,
    ): Outcome<T> {
        val startedAtGeneration = mutex.withLock { generation }
        val result = fetch()
        if (result is Outcome.Success) {
            // Encrypt the serialized payload at rest; skip persisting if
            // encryption fails rather than write plaintext (the live Outcome is
            // still returned).
            val encrypted = crypto.encrypt(json.encodeToString(serializer, result.data))
            if (encrypted != null) {
                mutex.withLock {
                    if (generation == startedAtGeneration) {
                        context.offlineDataStore.edit { prefs ->
                            prefs[payloadKey(key)] = encrypted
                            prefs[updatedKey(key)] = System.currentTimeMillis()
                        }
                    }
                }
            }
            return result
        }

        val failure = result as Outcome.Failure
        if (failure.code != null && failure.code < 500) return failure
        return read(key, serializer)?.let(Outcome<T>::Success) ?: result
    }

    suspend fun invalidate(prefix: String) {
        mutex.withLock {
            generation++
            context.offlineDataStore.edit { prefs ->
                prefs.asMap().keys
                    .filter { it.name.startsWith("payload:$prefix") || it.name.startsWith("updated:$prefix") }
                    .forEach { key ->
                        @Suppress("UNCHECKED_CAST")
                        prefs.remove(key as Preferences.Key<Any?>)
                    }
            }
        }
    }

    suspend fun clear() {
        mutex.withLock {
            generation++
            context.offlineDataStore.edit { it.clear() }
        }
    }

    private suspend fun <T> read(key: String, serializer: KSerializer<T>): T? {
        val prefs = context.offlineDataStore.data.first()
        val updatedAt = prefs[updatedKey(key)] ?: return null
        if (System.currentTimeMillis() - updatedAt > maxStaleMillis) return null
        // Decrypt before deserializing; a null here (tampered / legacy plaintext)
        // just misses the offline fallback, which is safe — the caller surfaces
        // the failure.
        val payload = prefs[payloadKey(key)]?.let(crypto::decrypt) ?: return null
        return runCatching { json.decodeFromString(serializer, payload) }.getOrNull()
    }

    private fun payloadKey(key: String) = stringPreferencesKey("payload:$key")
    private fun updatedKey(key: String) = longPreferencesKey("updated:$key")
}
