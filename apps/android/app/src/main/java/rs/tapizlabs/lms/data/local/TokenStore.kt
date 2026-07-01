package rs.tapizlabs.lms.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import javax.inject.Inject
import javax.inject.Singleton

private val Context.dataStore by preferencesDataStore(name = "tapiz_session")

/**
 * Persists the JWT issued by `POST /auth/login`. The Tapiz API uses a single
 * bearer token (refreshed in place via `POST /auth/refresh`), so we store one
 * value plus a little cached profile info for instant UI on launch.
 */
@Singleton
class TokenStore @Inject constructor(
    @ApplicationContext private val context: Context,
    private val crypto: Crypto,
) {
    // The two access credentials are stored encrypted (Keystore-backed AES/GCM); the
    // display name and role are low-sensitivity and kept plaintext. A stored value that
    // fails to decrypt (tampered, or pre-encryption legacy) reads as null → clean re-login.
    private val tokenKey = stringPreferencesKey("jwt")
    private val refreshTokenKey = stringPreferencesKey("refresh_jwt")
    private val nameKey = stringPreferencesKey("display_name")
    private val roleKey = stringPreferencesKey("role")

    // `save`/`clear`/`current` share this mutex so a rapid logout→login can't
    // interleave their DataStore writes (which would otherwise let a logout's
    // async `clear()` land after a re-login's `save()` and wipe the fresh token,
    // leaving the app showing a session whose token was erased — "invalid token").
    private val loadMutex = Mutex()
    @Volatile private var loaded = false
    @Volatile private var cachedToken: String? = null
    @Volatile private var cachedRefreshToken: String? = null

    // DataStore-backed flows hydrate themselves on first collection and re-emit
    // on every `edit`, so observers (RootViewModel) and these stay in sync with
    // disk; the mutex below keeps the writes that feed them from interleaving.
    val token: Flow<String?> = context.dataStore.data.map { it[tokenKey]?.let(crypto::decrypt) }.distinctUntilChanged()
    val displayName: Flow<String?> = context.dataStore.data.map { it[nameKey] }.distinctUntilChanged()
    /** The logged-in user's role (`student` / `assistant` / …). Drives role-aware navigation. */
    val role: Flow<String?> = context.dataStore.data.map { it[roleKey] }.distinctUntilChanged()

    /** Reads DataStore once, then serves interceptors from memory. */
    suspend fun current(): String? {
        if (loaded) return cachedToken
        return loadMutex.withLock {
            if (!loaded) {
                val prefs = context.dataStore.data.first()
                cachedToken = prefs[tokenKey]?.let(crypto::decrypt)
                cachedRefreshToken = prefs[refreshTokenKey]?.let(crypto::decrypt)
                loaded = true
            }
            cachedToken
        }
    }

    suspend fun currentRefreshToken(): String? {
        current() // initializes both cached credentials once
        return cachedRefreshToken
    }

    suspend fun save(token: String, refreshToken: String?, displayName: String?, role: String? = null) = loadMutex.withLock {
        val encToken = crypto.encrypt(token)
        val encRefresh = refreshToken?.let(crypto::encrypt)
        context.dataStore.edit { prefs ->
            // Persist only ciphertext. If encryption somehow fails, drop the key rather
            // than fall back to plaintext — the in-memory cache still serves this session.
            if (encToken != null) prefs[tokenKey] = encToken else prefs.remove(tokenKey)
            if (encRefresh != null) prefs[refreshTokenKey] = encRefresh else prefs.remove(refreshTokenKey)
            if (displayName != null) prefs[nameKey] = displayName
            if (role != null) prefs[roleKey] = role
        }
        cachedToken = token
        cachedRefreshToken = refreshToken
        loaded = true
    }

    suspend fun clear() = loadMutex.withLock {
        context.dataStore.edit { it.clear() }
        cachedToken = null
        cachedRefreshToken = null
        loaded = true
    }
}
