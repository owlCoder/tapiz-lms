package rs.tapizlabs.lms.data.local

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
import rs.tapizlabs.lms.ui.i18n.AppLanguage

private val Context.languageDataStore by preferencesDataStore(name = "tapiz_language_prefs")

/** Persists the user's UI language choice (Serbian default / English). */
@Singleton
class LanguageStore @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val key = stringPreferencesKey("app_language")

    val language: Flow<AppLanguage> = context.languageDataStore.data.map { prefs ->
        prefs[key].toLanguage()
    }

    /** Reads the saved choice synchronously, once, at startup — avoids a flash on launch. */
    fun languageBlocking(): AppLanguage = runBlocking {
        context.languageDataStore.data.first()[key].toLanguage()
    }

    private fun String?.toLanguage() = when (this) {
        "en" -> AppLanguage.EN
        else -> AppLanguage.SR
    }

    suspend fun set(language: AppLanguage) {
        context.languageDataStore.edit { it[key] = language.code }
    }
}
