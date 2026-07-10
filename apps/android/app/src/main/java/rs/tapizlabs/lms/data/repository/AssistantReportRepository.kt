package rs.tapizlabs.lms.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.LowestSession
import rs.tapizlabs.lms.data.model.SessionAttendanceEntry
import rs.tapizlabs.lms.data.model.StudentAtRisk
import rs.tapizlabs.lms.data.model.SubjectReport
import rs.tapizlabs.lms.data.model.WeeklyReportResult
import rs.tapizlabs.lms.data.model.MonthlyReportResult
import rs.tapizlms.sdk.generated.apis.ReportsApi
import rs.tapizlms.sdk.generated.models.ReportWeekly200Response
import rs.tapizlms.sdk.generated.models.ReportWeekly200ResponseReportsInner
import rs.tapizlms.sdk.generated.models.ReportWeekly200ResponseReportsInnerLowestSessionsInner
import rs.tapizlms.sdk.generated.models.ReportWeekly200ResponseReportsInnerSessionAttendanceInner
import rs.tapizlms.sdk.generated.models.ReportWeekly200ResponseReportsInnerStudentsAtRiskInner
import rs.tapizlms.sdk.generated.models.ReportMonthly200Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Faculty-wide weekly/monthly attendance reports — `GET /reports/weekly` and
 * `/reports/monthly`. Not per-subject (unlike [AssistantAttendanceRepository.stats]),
 * so kept as its own repo. Cached briefly (5 min, matches web's React Query
 * staleTime) since these are read-heavy aggregates that don't change moment to moment.
 */
@Singleton
class AssistantReportRepository @Inject constructor(
    private val reportsApi: ReportsApi,
) : ClearableCache {
    private val weeklyCache = TtlCache<Unit, WeeklyReportResult>(ttlMillis = 300_000)
    private val monthlyCache = TtlCache<Unit, MonthlyReportResult>(ttlMillis = 300_000)

    suspend fun weekly(): Outcome<WeeklyReportResult> =
        weeklyCache.getOrLoad(Unit) {
            apiCall {
                val response = reportsApi.reportWeekly()
                if (!response.isSuccessful) throw HttpException(response)
                toWeeklyReportResult(requireNotNull(response.body()) { "reportWeekly: successful response with null body" })
            }
        }

    suspend fun monthly(): Outcome<MonthlyReportResult> =
        monthlyCache.getOrLoad(Unit) {
            apiCall {
                val response = reportsApi.reportMonthly()
                if (!response.isSuccessful) throw HttpException(response)
                toMonthlyReportResult(requireNotNull(response.body()) { "reportMonthly: successful response with null body" })
            }
        }

    override suspend fun clearCache() {
        weeklyCache.clear()
        monthlyCache.clear()
    }
}

private fun toWeeklyReportResult(row: ReportWeekly200Response): WeeklyReportResult =
    WeeklyReportResult(reports = row.reports.map(::toSubjectReport))

private fun toMonthlyReportResult(row: ReportMonthly200Response): MonthlyReportResult =
    MonthlyReportResult(reports = row.reports.map(::toSubjectReport))

private fun toSubjectReport(row: ReportWeekly200ResponseReportsInner): SubjectReport = SubjectReport(
    subjectId = row.subjectId,
    subjectName = row.subjectName,
    subjectCode = row.subjectCode,
    academicYear = row.academicYear,
    absenceThreshold = row.absenceThreshold,
    totalSessions = row.totalSessions,
    enrolledCount = row.enrolledCount,
    avgAttendancePct = row.avgAttendancePct,
    studentsAtRisk = row.studentsAtRisk.map(::toStudentAtRisk),
    sessionAttendance = row.sessionAttendance.map(::toSessionAttendanceEntry),
    lowestSessions = row.lowestSessions.map(::toLowestSession),
    periodStart = row.periodStart,
    periodEnd = row.periodEnd,
)

private fun toStudentAtRisk(row: ReportWeekly200ResponseReportsInnerStudentsAtRiskInner): StudentAtRisk = StudentAtRisk(
    studentId = row.studentId,
    firstName = row.firstName,
    lastName = row.lastName,
    indexNumber = row.indexNumber,
    smer = row.smer,
    enrollmentYear = row.enrollmentYear,
    attended = row.attended,
    totalSessions = row.totalSessions,
    attendancePct = row.attendancePct,
    remainingAllowed = row.remainingAllowed,
)

private fun toSessionAttendanceEntry(row: ReportWeekly200ResponseReportsInnerSessionAttendanceInner): SessionAttendanceEntry = SessionAttendanceEntry(
    sessionNumber = row.sessionNumber,
    sessionType = row.sessionType,
    count = row.count,
    pct = row.pct,
    createdAt = row.createdAt,
)

private fun toLowestSession(row: ReportWeekly200ResponseReportsInnerLowestSessionsInner): LowestSession = LowestSession(
    sessionNumber = row.sessionNumber,
    count = row.count,
    pct = row.pct,
)
