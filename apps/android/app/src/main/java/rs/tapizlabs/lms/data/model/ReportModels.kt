package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/** A student flagged as at-risk of exceeding [SubjectReport.absenceThreshold] for one subject. */
@Serializable
data class StudentAtRisk(
    val studentId: Int,
    val firstName: String,
    val lastName: String,
    val indexNumber: Int,
    val smer: String,
    val enrollmentYear: Int,
    val attended: Int,
    val totalSessions: Int,
    val attendancePct: Int,
    val remainingAllowed: Int,
)

/** One session's turnout within a [SubjectReport]'s period. */
@Serializable
data class SessionAttendanceEntry(
    val sessionNumber: Int,
    val sessionType: String,
    val count: Int,
    val pct: Int,
    val createdAt: String,
)

@Serializable
data class LowestSession(
    val sessionNumber: Int,
    val count: Int,
    val pct: Int,
)

/**
 * Per-subject attendance report for one period (week or month) — `GET /reports/weekly`
 * and `/reports/monthly`. [studentsAtRisk] is server-computed against [absenceThreshold],
 * not a client-side threshold.
 */
@Serializable
data class SubjectReport(
    val subjectId: Int,
    val subjectName: String,
    val subjectCode: String,
    val academicYear: String,
    val absenceThreshold: Int,
    val totalSessions: Int,
    val enrolledCount: Int,
    val avgAttendancePct: Int,
    val studentsAtRisk: List<StudentAtRisk> = emptyList(),
    val sessionAttendance: List<SessionAttendanceEntry> = emptyList(),
    val lowestSessions: List<LowestSession> = emptyList(),
    val periodStart: String,
    val periodEnd: String,
)

@Serializable
data class WeeklyReportResult(val reports: List<SubjectReport> = emptyList())

@Serializable
data class MonthlyReportResult(val reports: List<SubjectReport> = emptyList())
