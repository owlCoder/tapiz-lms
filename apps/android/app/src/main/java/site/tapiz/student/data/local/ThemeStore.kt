package site.tapiz.student.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

enum class ThemePref { System, Light, Dark }

private val Context.themeDataStore by preferencesDataStore(name = "tapiz_prefs")

/** Persists the user's theme choice (auto / light / dark). */
@Singleton
class ThemeStore @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val key = stringPreferencesKey("theme_mode")

    val theme: Flow<ThemePref> = context.themeDataStore.data.map { prefs ->
        when (prefs[key]) {
            "light" -> ThemePref.Light
            "dark" -> ThemePref.Dark
            else -> ThemePref.System
        }
    }

    suspend fun set(pref: ThemePref) {
        context.themeDataStore.edit { it[key] = pref.name.lowercase() }
    }
}
