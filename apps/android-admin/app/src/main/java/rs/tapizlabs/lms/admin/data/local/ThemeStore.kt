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
import rs.tapizlabs.lms.admin.ui.theme.AdminSkin
import javax.inject.Inject
import javax.inject.Singleton

enum class ThemePref { System, Light, Dark }

private val Context.themeDataStore by preferencesDataStore(name = "tapiz_admin_prefs")

/** Persists the admin's appearance choices: theme mode (auto / light / dark) and [AdminSkin]. */
@Singleton
class ThemeStore @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val key = stringPreferencesKey("theme_mode")
    private val skinKey = stringPreferencesKey("skin_id")

    val theme: Flow<ThemePref> = context.themeDataStore.data.map { prefs ->
        prefs[key].toPref()
    }

    val skin: Flow<AdminSkin> = context.themeDataStore.data.map { prefs ->
        prefs[skinKey].toSkin()
    }

    /**
     * Reads the saved choice synchronously, once, at startup. Used to seed the
     * very first composition with the correct theme so the app never paints
     * the system theme for a frame and then flips (the "flash" on launch).
     */
    fun themeBlocking(): ThemePref = runBlocking {
        context.themeDataStore.data.first()[key].toPref()
    }

    /** Synchronous seed for the selected skin — same anti-flash rationale as [themeBlocking]. */
    fun skinBlocking(): AdminSkin = runBlocking {
        context.themeDataStore.data.first()[skinKey].toSkin()
    }

    private fun String?.toPref() = when (this) {
        "light" -> ThemePref.Light
        "dark" -> ThemePref.Dark
        else -> ThemePref.System
    }

    private fun String?.toSkin() =
        AdminSkin.entries.firstOrNull { it.name.equals(this, ignoreCase = true) } ?: AdminSkin.Forest

    suspend fun set(pref: ThemePref) {
        context.themeDataStore.edit { it[key] = pref.name.lowercase() }
    }

    suspend fun setSkin(skin: AdminSkin) {
        context.themeDataStore.edit { it[skinKey] = skin.name.lowercase() }
    }
}
