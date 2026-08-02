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
 * The current backend does not issue a refresh token for `super_admin`, so
 * there is deliberately no refresh-token slot here. A rejected/expired access
 * token is handled by [SessionAuthenticator] with a clean sign-out.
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
    private val nameKey = stringPreferencesKey("display_name")
    private val roleKey = stringPreferencesKey("role")

    // `save`/`clear`/`current` share this mutex so a rapid logout→login can't
    // interleave their DataStore writes.
    private val loadMutex = Mutex()
    @Volatile private var loaded = false
    @Volatile private var cachedToken: String? = null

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
                loaded = true
            }
            cachedToken
        }
    }

    suspend fun save(token: String, displayName: String?, role: String? = null) = loadMutex.withLock {
        val encToken = crypto.encrypt(token)
        context.dataStore.edit { prefs ->
            // Persist only ciphertext. If encryption somehow fails, drop the key
            // rather than fall back to plaintext — the in-memory cache still
            // serves this session.
            if (encToken != null) prefs[tokenKey] = encToken else prefs.remove(tokenKey)
            if (displayName != null) prefs[nameKey] = displayName
            if (role != null) prefs[roleKey] = role
        }
        cachedToken = token
        loaded = true
    }

    suspend fun clear() = loadMutex.withLock {
        context.dataStore.edit { it.clear() }
        cachedToken = null
        loaded = true
    }
}
