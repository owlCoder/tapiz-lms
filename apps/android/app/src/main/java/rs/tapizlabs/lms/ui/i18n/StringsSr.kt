package rs.tapizlabs.lms.ui.i18n

/**
 * Serbian (Latin) dictionary — the shipped default. Built by calling the
 * `applySrN` functions (split across `StringsSr1.kt`/`StringsSr2.kt`/`StringsSr3.kt`
 * to keep each file/invoke small — see the DEX-register-limit note on [Strings]).
 */
val SrStrings: Strings = Strings().apply {
    applySr1(this)
    applySr2(this)
    applySr3(this)
    applySrExperience(this)
    quizHistory = SrQuizHistory
    teams = SrTeams
    accountAccess = SrAccountAccess
    settingsLayout = SrSettingsLayout
    learning = SrLearning
    posts = SrPosts
    webEditors = SrWebEditors
    materials = SrMaterials
    practical = SrPractical
    notificationPreferences = SrNotificationPreferences
}
