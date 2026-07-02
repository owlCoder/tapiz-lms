package rs.tapizlabs.lms.admin.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.runBlocking
import javax.inject.Inject
import javax.inject.Singleton

/** App UI language. [System] follows the device locale; the rest force a language. */
enum class AppLanguage(val tag: String?) {
    System(null),
    Serbian("sr"),
    English("en"),
}

private val Context.localeDataStore by preferencesDataStore(name = "tapiz_admin_locale_prefs")

/**
 * Persists the admin's in-app language choice. Applied by wrapping the base
 * context in [rs.tapizlabs.lms.admin.MainActivity.attachBaseContext] (works on
 * API 26+ without appcompat); the activity is recreated when the choice changes
 * so all string resources reload.
 */
@Singleton
class LocaleStore @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val key = stringPreferencesKey("app_language")

    val language: Flow<AppLanguage> = context.localeDataStore.data.map { prefs ->
        prefs[key].toLanguage()
    }

    /** Reads the saved choice synchronously, once, at startup / in attachBaseContext. */
    fun languageBlocking(): AppLanguage = runBlocking {
        context.localeDataStore.data.first()[key].toLanguage()
    }

    private fun String?.toLanguage() = when (this) {
        "sr" -> AppLanguage.Serbian
        "en" -> AppLanguage.English
        else -> AppLanguage.System
    }

    suspend fun set(language: AppLanguage) {
        context.localeDataStore.edit { prefs ->
            val tag = language.tag
            if (tag == null) prefs.remove(key) else prefs[key] = tag
        }
    }
}
