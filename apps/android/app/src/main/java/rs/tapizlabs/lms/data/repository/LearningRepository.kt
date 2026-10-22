package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import retrofit2.HttpException
import retrofit2.Response
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.*
import rs.tapizlms.sdk.generated.apis.*
import rs.tapizlms.sdk.generated.models.*
import javax.inject.Inject
import javax.inject.Singleton

/** Small, live teaching reads/mutations. Generated wire DTOs are mapped to tolerant app models. */
@Singleton
class LearningRepository @Inject constructor(
    private val exams: ExamsApi,
    private val syllabus: SyllabusApi,
    private val raw: rs.tapizlabs.lms.data.remote.TapizApi,
    private val attendance: AttendanceApi,
    private val json: Json,
    private val calendar: AcademicCalendarApi,
    private val tokens: rs.tapizlabs.lms.data.local.TokenStore,
) {
    private fun <T> Response<T>.bodyOrThrow(): T {
        if (!isSuccessful) throw HttpException(this)
        return requireNotNull(body()) { "Successful API response without a body" }
    }
    private inline fun <reified W, reified M> W.model(): M = json.decodeFromString(json.encodeToString(this))

    suspend fun exams(): Outcome<List<ExamTerm>> = apiCall {
        exams.examMyTerms().bodyOrThrow().map { it.model() }
    }
    suspend fun registerExam(id: Int, confirmConflict: Boolean = false): Outcome<Unit> = apiCall {
        exams.examRegister(id, ExamRegisterRequest(confirmConflict)).bodyOrThrow(); Unit
    }
    suspend fun unregisterExam(id: Int): Outcome<Unit> = apiCall {
        exams.examUnregister(id).bodyOrThrow(); Unit
    }
    suspend fun syllabus(subjectId: Int): Outcome<List<SyllabusWeek>> = apiCall {
        syllabus.syllabusList(subjectId).bodyOrThrow().map { it.toSyllabusWeek() }
    }
    suspend fun team(subjectId: Int): Outcome<StudyTeam?> = apiCall {
        val response = raw.myTeamRaw(subjectId)
        if (!response.isSuccessful) throw HttpException(response)
        json.decodeFromString<StudyTeam?>(requireNotNull(response.body()).string())
    }
    suspend fun attendanceSummary(): Outcome<List<AttendanceSummary>> = apiCall {
        attendance.attendanceMyAll().bodyOrThrow().subjects.map { it.model() }
    }
    suspend fun academicCalendar(): Outcome<List<AcademicEvent>> = apiCall {
        val claims = rs.tapizlabs.lms.core.JwtClaims.decode(tokens.current())
        if (claims.facultyId == null && claims.universityId == null) return@apiCall emptyList()
        val body = calendar.academicCalendarList(
            facultyId = claims.facultyId,
            universityId = if (claims.facultyId == null) claims.universityId else null,
        ).bodyOrThrow()
        (body.periods.map { AcademicEvent(it.id, it.name, it.startsAt.toString(), it.endsAt.toString()) } +
            body.blackouts.map { AcademicEvent(it.id, it.name, it.startsAt.toString(), it.endsAt.toString(), blackout = true) })
            .sortedBy { it.startsAt }
    }

}
