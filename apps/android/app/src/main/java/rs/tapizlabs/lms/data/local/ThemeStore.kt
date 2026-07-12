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
import rs.tapizlabs.lms.ui.theme.TapizSkin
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
    private val skinKey = stringPreferencesKey("theme_skin")

    val theme: Flow<ThemePref> = context.themeDataStore.data.map { prefs ->
        prefs[key].toPref()
    }

    val skin: Flow<TapizSkin> = context.themeDataStore.data.map { prefs ->
        prefs[skinKey].toSkin()
    }

    /**
     * Reads the saved choice synchronously, once, at startup. Used to seed the
     * very first composition with the correct theme so the app never paints the
     * system theme for a frame and then flips (the "flash" on launch). DataStore
     * caches in memory after the first read, so this blocks only momentarily on
     * cold start and is effectively instant afterwards.
     */
    fun themeBlocking(): ThemePref = runBlocking {
        context.themeDataStore.data.first()[key].toPref()
    }

    /** Mirrors [themeBlocking]: reads the saved skin synchronously to seed startup. */
    fun skinBlocking(): TapizSkin = runBlocking {
        context.themeDataStore.data.first()[skinKey].toSkin()
    }

    private fun String?.toPref() = when (this) {
        "light" -> ThemePref.Light
        "dark" -> ThemePref.Dark
        else -> ThemePref.System
    }

    private fun String?.toSkin(): TapizSkin =
        this?.let { saved -> TapizSkin.entries.find { it.name == saved } } ?: TapizSkin.OCEAN

    suspend fun set(pref: ThemePref) {
        context.themeDataStore.edit { it[key] = pref.name.lowercase() }
    }

    suspend fun setSkin(skin: TapizSkin) {
        context.themeDataStore.edit { it[skinKey] = skin.name }
    }
}
