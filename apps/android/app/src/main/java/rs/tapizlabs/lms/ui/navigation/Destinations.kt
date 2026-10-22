package rs.tapizlabs.lms.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Home
import android.net.Uri
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.vector.ImageVector
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings

object Routes {
    const val LOGIN = "login"
    const val REGISTER = "register"

    // ── Student ──────────────────────────────────────────────────────────────
    const val HOME = "home"
    const val SUBJECTS = "subjects"
    const val ATTENDANCE = "attendance"
    const val PROFILE = "profile"
    const val SETTINGS = "settings"
    const val NOTIFICATION_PREFERENCES = "notification-preferences"
    const val NEWS = "news"
    const val ACCOUNT_ACCESS = "account-access"
    const val SECURITY = "security"
    const val SCORES = "scores"
    const val PRACTICAL = "practical/{subjectId}"
    fun practical(subjectId: Int) = "practical/$subjectId"
    const val MATERIALS = "materials/{subjectId}"
    fun materials(subjectId: Int) = "materials/$subjectId"
    const val POSTS = "posts/{subjectId}"
    fun posts(subjectId: Int) = "posts/$subjectId"
    const val CALENDAR = "calendar"
    const val WEEK = "week"
    const val LEARNING = "learning/{mode}?subjectId={subjectId}"
    fun learning(mode: String, subjectId: Int? = null): String {
        require(mode in setOf("exams", "flashcards", "syllabus", "team", "transcript", "academic-calendar"))
        return "learning/$mode" + (subjectId?.let { "?subjectId=$it" } ?: "")
    }

    const val SUBJECT_DETAIL = "subject/{subjectId}/{subjectName}?tab={tab}"
    fun subjectDetail(id: Int, name: String, tab: String = "Termini") = "subject/$id/${Uri.encode(name.ifBlank { "—" })}?tab=${Uri.encode(tab)}"

    const val QUIZ_ATTEMPT = "quiz/{quizId}"
    fun quizAttempt(id: Int) = "quiz/$id"

    // ── Assistant ────────────────────────────────────────────────────────────
    const val A_DASHBOARD = "a/dashboard"
    const val A_SUBJECTS = "a/subjects"
    const val A_ATTENDANCE = "a/attendance"
    const val A_SETTINGS = "a/settings"

    // Names are URL-encoded so a subject/form title containing "/" or spaces
    // doesn't create extra path segments and break route matching.
    const val A_SUBJECT_DETAIL = "a/subject/{subjectId}/{subjectName}"
    fun assistantSubjectDetail(id: Int, name: String) = "a/subject/$id/${Uri.encode(name)}"

    // The academic year rides along (URL-encoded; "-" placeholder when unknown) so
    // each sub-screen's header subtitle can show it without an extra fetch.
    const val A_SUBJECT_ATTENDANCE = "a/attendance/{subjectId}/{subjectName}/{year}"
    fun assistantSubjectAttendance(id: Int, name: String, year: String = "") =
        "a/attendance/$id/${Uri.encode(name)}/${Uri.encode(year.ifBlank { "-" })}"

    const val A_SUBJECT_STUDENTS = "a/students/{subjectId}/{subjectName}/{year}"
    fun assistantSubjectStudents(id: Int, name: String, year: String = "") =
        "a/students/$id/${Uri.encode(name)}/${Uri.encode(year.ifBlank { "-" })}"

    const val A_SUBJECT_ANALYTICS = "a/analytics/{subjectId}/{subjectName}"
    fun assistantSubjectAnalytics(id: Int, name: String) = "a/analytics/$id/${Uri.encode(name)}"

    const val A_FORMS = "a/forms"
    const val A_FORM_DETAIL = "a/forms/{formId}/{formTitle}"
    fun assistantFormDetail(id: Int, title: String) =
        "a/forms/$id/${Uri.encode(title.ifBlank { "Forma" })}"

    const val A_TEAMS = "a/teams?subjectId={subjectId}"
    fun assistantTeams(subjectId: Int = 0) = "a/teams?subjectId=$subjectId"

    const val A_TODOS = "a/todos"
    const val A_OFFICE_HOURS = "a/office-hours"
    const val A_REPORTS = "a/reports"
}

/**
 * A single bottom-bar tab. Both the student and assistant graphs build their bar
 * from a list of these, so [GlassBottomBar] stays role-agnostic.
 */
data class TabItem(val route: String, val label: String, val icon: ImageVector)

/** The bottom-bar tabs shown for a given [UserRole], labeled from the active dictionary. */
@Composable
fun tabsFor(role: UserRole): List<TabItem> {
    val strings = LocalStrings.current
    return when (role) {
        UserRole.Student -> studentTabs(strings)
        UserRole.Assistant -> assistantTabs(strings)
    }
}

private fun studentTabs(strings: Strings) = listOf(
    TabItem(Routes.HOME, strings.navHomeTab, Icons.Outlined.Home),
    TabItem(Routes.SCORES, strings.navScoresTab, Icons.Outlined.EmojiEvents),
    TabItem(Routes.ATTENDANCE, strings.navAttendanceTitle, Icons.Outlined.CheckCircle),
    TabItem(Routes.SETTINGS, strings.navSettingsTitle, Icons.Outlined.Settings),
)

private fun assistantTabs(strings: Strings) = listOf(
    TabItem(Routes.A_DASHBOARD, strings.assistantDashboardTab, Icons.Outlined.Home),
    TabItem(Routes.A_SUBJECTS, strings.navSubjectsTab, Icons.AutoMirrored.Outlined.MenuBook),
    TabItem(Routes.A_ATTENDANCE, strings.navAttendanceTitle, Icons.Outlined.QrCode2),
    TabItem(Routes.A_SETTINGS, strings.navSettingsTitle, Icons.Outlined.Settings),
)
