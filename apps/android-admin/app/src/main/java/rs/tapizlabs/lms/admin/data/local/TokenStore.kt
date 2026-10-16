package rs.tapizlabs.lms.admin.data.local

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

private val Context.dataStore by preferencesDataStore(name = "tapiz_admin_session")

/**
 * Persists the access JWT issued by `POST /auth/login` or
 * `POST /auth/verify-2fa`.
 *
 * Also holds the rotating refresh token the server issues to the Android admin
 * app, so [SessionRefresher] can renew an expired access token. Both tokens are
 * stored encrypted.
 */
@Singleton
class TokenStore @Inject constructor(
    @ApplicationContext private val context: Context,
    private val crypto: Crypto,
) {
    // Stored encrypted (Keystore-backed AES/GCM); display name/role are
    // low-sensitivity and kept plaintext. A stored value that fails to decrypt
    // (tampered, or pre-encryption legacy) reads as null → clean re-login.
    private val tokenKey = stringPreferencesKey("jwt")
    private val refreshKey = stringPreferencesKey("refresh")
    private val nameKey = stringPreferencesKey("display_name")
    private val roleKey = stringPreferencesKey("role")

    // `save`/`clear`/`current` share this mutex so a rapid logout→login can't
    // interleave their DataStore writes.
    private val loadMutex = Mutex()
    @Volatile private var loaded = false
    @Volatile private var cachedToken: String? = null
    @Volatile private var cachedRefresh: String? = null

    val token: Flow<String?> = context.dataStore.data.map { it[tokenKey]?.let(crypto::decrypt) }.distinctUntilChanged()
    val displayName: Flow<String?> = context.dataStore.data.map { it[nameKey] }.distinctUntilChanged()
    val role: Flow<String?> = context.dataStore.data.map { it[roleKey] }.distinctUntilChanged()

    /** Reads DataStore once, then serves interceptors from memory. */
    suspend fun current(): String? {
        if (loaded) return cachedToken
        return loadMutex.withLock {
            if (!loaded) {
                val prefs = context.dataStore.data.first()
                cachedToken = prefs[tokenKey]?.let(crypto::decrypt)
                cachedRefresh = prefs[refreshKey]?.let(crypto::decrypt)
                loaded = true
            }
            cachedToken
        }
    }

    /** The rotating refresh token, or null when this session cannot be renewed. */
    suspend fun currentRefresh(): String? {
        current()
        return cachedRefresh
    }

    suspend fun save(token: String, displayName: String?, role: String? = null, refreshToken: String? = null) = loadMutex.withLock {
        val encToken = crypto.encrypt(token)
        val encRefresh = refreshToken?.let(crypto::encrypt)
        context.dataStore.edit { prefs ->
            // Persist only ciphertext. If encryption somehow fails, drop the key
            // rather than fall back to plaintext — the in-memory cache still
            // serves this session.
            if (encToken != null) prefs[tokenKey] = encToken else prefs.remove(tokenKey)
            if (encRefresh != null) prefs[refreshKey] = encRefresh else prefs.remove(refreshKey)
            if (displayName != null) prefs[nameKey] = displayName
            if (role != null) prefs[roleKey] = role
        }
        cachedToken = token
        cachedRefresh = refreshToken
        loaded = true
    }

    /** Stores a rotated access/refresh pair after a successful refresh. */
    suspend fun updateTokens(token: String, refreshToken: String) = loadMutex.withLock {
        val encToken = crypto.encrypt(token)
        val encRefresh = crypto.encrypt(refreshToken)
        context.dataStore.edit { prefs ->
            if (encToken != null) prefs[tokenKey] = encToken else prefs.remove(tokenKey)
            if (encRefresh != null) prefs[refreshKey] = encRefresh else prefs.remove(refreshKey)
        }
        cachedToken = token
        cachedRefresh = refreshToken
        loaded = true
    }

    suspend fun clear() = loadMutex.withLock {
        context.dataStore.edit { it.clear() }
        cachedToken = null
        cachedRefresh = null
        loaded = true
    }
}
