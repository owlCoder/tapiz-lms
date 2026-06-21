package site.tapiz.student.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.ui.graphics.vector.ImageVector

object Routes {
    const val LOGIN = "login"
    const val REGISTER = "register"
    // Optional token arg lets a reset deep link pre-fill the confirm step.
    const val FORGOT_PASSWORD = "forgot-password?token={token}"
    fun forgotPassword(token: String) = "forgot-password?token=$token"

    const val HOME = "home"
    const val SUBJECTS = "subjects"
    const val ATTENDANCE = "attendance"
    const val PROFILE = "profile"
    const val SETTINGS = "settings"
    const val CHANGELOG = "changelog"
    const val NOTIFICATIONS = "notifications"
    const val NEWS = "news"
    const val CHANGE_PASSWORD = "change-password"
    const val SECURITY = "security"
    const val SCORES = "scores"

    const val SUBJECT_DETAIL = "subject/{subjectId}/{subjectName}"
    fun subjectDetail(id: Int, name: String) = "subject/$id/$name"

    const val QUIZ_ATTEMPT = "quiz/{quizId}"
    fun quizAttempt(id: Int) = "quiz/$id"

    const val SCAN = "scan"
}

enum class TabItem(val route: String, val label: String, val icon: ImageVector) {
    Home(Routes.HOME, "Početna", Icons.Outlined.Home),
    Subjects(Routes.SUBJECTS, "Predmeti", Icons.AutoMirrored.Outlined.MenuBook),
    Attendance(Routes.ATTENDANCE, "Prisustvo", Icons.Outlined.CheckCircle),
    Settings(Routes.SETTINGS, "Postavke", Icons.Outlined.Settings),
}
