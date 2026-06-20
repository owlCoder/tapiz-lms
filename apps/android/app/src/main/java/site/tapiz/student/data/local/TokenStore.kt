package site.tapiz.student.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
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
) {
    private val tokenKey = stringPreferencesKey("jwt")
    private val nameKey = stringPreferencesKey("display_name")

    val token: Flow<String?> = context.dataStore.data.map { it[tokenKey] }
    val displayName: Flow<String?> = context.dataStore.data.map { it[nameKey] }

    suspend fun current(): String? = token.first()

    suspend fun save(token: String, displayName: String?) {
        context.dataStore.edit { prefs ->
            prefs[tokenKey] = token
            if (displayName != null) prefs[nameKey] = displayName
        }
    }

    suspend fun clear() {
        context.dataStore.edit { it.clear() }
    }
}
