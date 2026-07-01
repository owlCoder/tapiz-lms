package rs.tapizlabs.lms.ui.i18n

import androidx.compose.runtime.staticCompositionLocalOf

/**
 * Supported UI languages. Serbian (Latin) is the shipped default; English is
 * scaffolded and translated incrementally. The in-app picker stays hidden
 * (see [LANGUAGE_SELECTION_ENABLED]) until [EnStrings] is complete.
 */
enum class AppLanguage(val code: String) {
    SR("sr"),
    EN("en"),
}

/**
 * i18n foundation for the app. Strings are resolved from the active
 * [AppLanguage] through [LocalStrings]. Only the first slice of the UI
 * (settings) is wired up so far — the rest of the app is still inline Serbian
 * and gets migrated into this dictionary key-by-key. Add a field here, then a
 * value in both [SrStrings] and [EnStrings], and read it via
 * `LocalStrings.current` in the composable.
 */
data class Strings(
    // Settings — appearance
    val settingsTitle: String,
    val sectionAppearance: String,
    val themeAuto: String,
    val themeLight: String,
    val themeDark: String,
    // Settings — language
    val sectionLanguage: String,
    val languageSerbian: String,
    val languageEnglish: String,
)

/**
 * Reveal the in-app language picker once [EnStrings] is fully translated.
 * Until then the mechanism is wired but the UI stays hidden (ships Serbian).
 */
const val LANGUAGE_SELECTION_ENABLED = false

val SrStrings = Strings(
    settingsTitle = "Podešavanja",
    sectionAppearance = "Izgled",
    themeAuto = "Auto",
    themeLight = "Svetla",
    themeDark = "Tamna",
    sectionLanguage = "Jezik",
    languageSerbian = "Srpski",
    languageEnglish = "Engleski",
)

val EnStrings = Strings(
    settingsTitle = "Settings",
    sectionAppearance = "Appearance",
    themeAuto = "Auto",
    themeLight = "Light",
    themeDark = "Dark",
    sectionLanguage = "Language",
    languageSerbian = "Serbian",
    languageEnglish = "English",
)

fun stringsFor(language: AppLanguage): Strings = when (language) {
    AppLanguage.SR -> SrStrings
    AppLanguage.EN -> EnStrings
}

/** The active dictionary. Defaults to Serbian; overridden at the app root. */
val LocalStrings = staticCompositionLocalOf { SrStrings }
