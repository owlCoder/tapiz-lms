package rs.tapizlabs.lms.ui.i18n

data class NotificationPreferenceStrings(
    val unsaved: String, val active: String, val pausedUntil: String,
    val saved: String, val title: String, val hint: String, val general: String, val grades: String,
    val assignments: String, val officeHours: String, val exams: String,
    val inApp: String, val email: String, val snooze: String, val hour: String, val day: String, val resume: String,
)
val SrNotificationPreferences = NotificationPreferenceStrings(
    "Imaš nesačuvane izmene.", "Obaveštenja nisu pauzirana.", "Pauzirano do",
    "Sačuvano", "Podešavanja obaveštenja", "Izaberi kategorije i kanale obaveštenja.", "Opšta obaveštenja", "Poeni i ocene",
    "Zadaci", "Konsultacije", "Ispiti", "U aplikaciji", "E-pošta", "Pauziraj obaveštenja", "Jedan sat", "Jedan dan", "Nastavi obaveštenja",
)
val EnNotificationPreferences = NotificationPreferenceStrings(
    "You have unsaved changes.", "Notifications are not paused.", "Paused until",
    "Saved", "Notification preferences", "Choose notification categories and channels.", "General", "Scores and grades",
    "Assignments", "Office hours", "Exams", "In app", "Email", "Pause notifications", "One hour", "One day", "Resume notifications",
)
