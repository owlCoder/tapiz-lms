package rs.tapizlabs.lms.ui.navigation

/**
 * The role of the logged-in user, resolved from the backend `role` string at
 * login. Drives which navigation graph + bottom bar the authenticated area
 * shows. Anything that isn't a recognised assistant role falls back to
 * [Student] so the app degrades safely.
 */
enum class UserRole {
    Student,
    Assistant;

    val isAssistant: Boolean get() = this == Assistant

    companion object {
        fun from(role: String?): UserRole = when (role?.lowercase()) {
            "assistant" -> Assistant
            else -> Student
        }
    }
}
