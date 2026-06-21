package rs.tapizlms.app.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.ui.graphics.vector.ImageVector

object Routes {
    const val LOGIN = "login"
    const val REGISTER = "register"

    // ── Student ──────────────────────────────────────────────────────────────
    const val HOME = "home"
    const val SUBJECTS = "subjects"
    const val ATTENDANCE = "attendance"
    const val PROFILE = "profile"
    const val SETTINGS = "settings"
    const val ABOUT = "about"
    const val NEWS = "news"
    const val SECURITY = "security"
    const val SCORES = "scores"

    const val SUBJECT_DETAIL = "subject/{subjectId}/{subjectName}"
    fun subjectDetail(id: Int, name: String) = "subject/$id/$name"

    const val QUIZ_ATTEMPT = "quiz/{quizId}"
    fun quizAttempt(id: Int) = "quiz/$id"

    // ── Assistant ────────────────────────────────────────────────────────────
    const val A_DASHBOARD = "a/dashboard"
    const val A_SUBJECTS = "a/subjects"
    const val A_ATTENDANCE = "a/attendance"
    const val A_SETTINGS = "a/settings"

    const val A_SUBJECT_DETAIL = "a/subject/{subjectId}/{subjectName}"
    fun assistantSubjectDetail(id: Int, name: String) = "a/subject/$id/$name"

    const val A_SUBJECT_ATTENDANCE = "a/attendance/{subjectId}/{subjectName}"
    fun assistantSubjectAttendance(id: Int, name: String) = "a/attendance/$id/$name"
}

/**
 * A single bottom-bar tab. Both the student and assistant graphs build their bar
 * from a list of these, so [GlassBottomBar] stays role-agnostic.
 */
data class TabItem(val route: String, val label: String, val icon: ImageVector)

/** The bottom-bar tabs shown for a given [UserRole]. */
fun tabsFor(role: UserRole): List<TabItem> = when (role) {
    UserRole.Student -> StudentTabs
    UserRole.Assistant -> AssistantTabs
}

private val StudentTabs = listOf(
    TabItem(Routes.HOME, "Početna", Icons.Outlined.Home),
    TabItem(Routes.SUBJECTS, "Predmeti", Icons.AutoMirrored.Outlined.MenuBook),
    TabItem(Routes.ATTENDANCE, "Prisustvo", Icons.Outlined.CheckCircle),
    TabItem(Routes.SETTINGS, "Postavke", Icons.Outlined.Settings),
)

private val AssistantTabs = listOf(
    TabItem(Routes.A_DASHBOARD, "Pregled", Icons.Outlined.Home),
    TabItem(Routes.A_SUBJECTS, "Predmeti", Icons.AutoMirrored.Outlined.MenuBook),
    TabItem(Routes.A_ATTENDANCE, "Prisustvo", Icons.Outlined.QrCode2),
    TabItem(Routes.A_SETTINGS, "Postavke", Icons.Outlined.Settings),
)
