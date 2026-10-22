package rs.tapizlabs.lms.ui.i18n

/**
 * English dictionary — fully translated (see [LANGUAGE_SELECTION_ENABLED]).
 * Built by calling the `applyEnN` functions (split across
 * `StringsEn1.kt`/`StringsEn2.kt`/`StringsEn3.kt` to keep each file/invoke small
 * — see the DEX-register-limit note on [Strings]).
 */
val EnStrings: Strings = Strings().apply {
    applyEn1(this)
    applyEn2(this)
    applyEn3(this)
    applyEnExperience(this)
    quizHistory = EnQuizHistory
    teams = EnTeams
    accountAccess = EnAccountAccess
    settingsLayout = EnSettingsLayout
    learning = EnLearning
    posts = EnPosts
    webEditors = EnWebEditors
    materials = EnMaterials
    practical = EnPractical
    notificationPreferences = EnNotificationPreferences
}
