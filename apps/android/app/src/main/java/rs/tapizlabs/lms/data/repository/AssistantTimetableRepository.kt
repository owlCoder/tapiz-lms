package rs.tapizlabs.lms.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.AssistantTimetableEntry
import rs.tapizlabs.lms.data.model.AssistantTimetableChangeInput
import rs.tapizlabs.lms.data.model.AssistantTimetableChangeRequest
import rs.tapizlms.sdk.generated.apis.TimetableApi
import rs.tapizlms.sdk.generated.models.TimetableMyTimetable200ResponseInner
import rs.tapizlms.sdk.generated.models.TimetableSubmitChangeRequest201Response
import rs.tapizlms.sdk.generated.models.TimetableSubmitChangeRequestRequest
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Personal timetable reads for the assistant/faculty role.
 *
 * The current API has two read shapes: an explicit study-program/semester
 * lookup and a zero-configuration academic-year lookup. Both return the same
 * enriched entry shape (subject/room/instructor display names), so mapping is
 * centralized here and the UI never depends on generated DTOs.
 */
@Singleton
class AssistantTimetableRepository @Inject constructor(
    private val timetableApi: TimetableApi,
) : ClearableCache {
    private val cache = TtlCache<String, List<AssistantTimetableEntry>>(ttlMillis = 60_000)
    private val requestCache = TtlCache<String, List<AssistantTimetableChangeRequest>>(ttlMillis = 30_000)

    suspend fun current(academicYear: String): Outcome<List<AssistantTimetableEntry>> {
        val year = academicYear.trim()
        return cache.getOrLoad("current:$year") {
            apiCall {
                val response = timetableApi.timetableMyTimetableForYear(year)
                if (!response.isSuccessful) throw HttpException(response)
                requireNotNull(response.body()) { "timetableMyTimetableForYear: successful response with null body" }
                    .map(::toAssistantTimetableEntry)
            }
        }
    }

    suspend fun refreshCurrent(academicYear: String): Outcome<List<AssistantTimetableEntry>> {
        cache.invalidate("current:${academicYear.trim()}")
        return current(academicYear)
    }

    suspend fun forProgram(
        studyProgramId: Int,
        semester: Int,
        academicYear: String,
    ): Outcome<List<AssistantTimetableEntry>> {
        val year = academicYear.trim()
        return cache.getOrLoad("program:$studyProgramId:$semester:$year") {
            apiCall {
                val response = timetableApi.timetableMyTimetable(studyProgramId, semester, year)
                if (!response.isSuccessful) throw HttpException(response)
                requireNotNull(response.body()) { "timetableMyTimetable: successful response with null body" }
                    .map(::toAssistantTimetableEntry)
            }
        }
    }

    suspend fun refreshForProgram(
        studyProgramId: Int,
        semester: Int,
        academicYear: String,
    ): Outcome<List<AssistantTimetableEntry>> {
        cache.invalidate("program:$studyProgramId:$semester:${academicYear.trim()}")
        return forProgram(studyProgramId, semester, academicYear)
    }

    suspend fun myChangeRequests(): Outcome<List<AssistantTimetableChangeRequest>> =
        requestCache.getOrLoad("mine") {
            apiCall {
                val response = timetableApi.timetableMyChangeRequests()
                if (!response.isSuccessful) throw HttpException(response)
                requireNotNull(response.body()) { "timetableMyChangeRequests: successful response with null body" }
                    .map(::toChangeRequest)
            }
        }

    suspend fun refreshChangeRequests(): Outcome<List<AssistantTimetableChangeRequest>> {
        requestCache.invalidate("mine")
        return myChangeRequests()
    }

    suspend fun submitChangeRequest(input: AssistantTimetableChangeInput): Outcome<AssistantTimetableChangeRequest> =
        apiCall {
            val type = TimetableSubmitChangeRequestRequest.ChangeType.entries
                .firstOrNull { it.value == input.changeType }
                ?: TimetableSubmitChangeRequestRequest.ChangeType.other
            val response = timetableApi.timetableSubmitChangeRequest(
                TimetableSubmitChangeRequestRequest(
                    entryId = input.entryId,
                    changeType = type,
                    reason = input.reason,
                    proposedRoomId = input.proposedRoomId,
                    proposedDayOfWeek = input.proposedDayOfWeek,
                    proposedStartTime = input.proposedStartTime,
                    proposedEndTime = input.proposedEndTime,
                ),
            )
            if (!response.isSuccessful) throw HttpException(response)
            toChangeRequest(requireNotNull(response.body()) { "timetableSubmitChangeRequest: successful response with null body" })
        }.also { if (it is Outcome.Success) requestCache.invalidate("mine") }

    override suspend fun clearCache() {
        cache.clear()
        requestCache.clear()
    }
}

private fun toAssistantTimetableEntry(
    row: TimetableMyTimetable200ResponseInner,
): AssistantTimetableEntry = AssistantTimetableEntry(
    id = row.id,
    versionId = row.versionId,
    subjectId = row.subjectId,
    roomId = row.roomId,
    dayOfWeek = row.dayOfWeek,
    startTime = row.startTime,
    endTime = row.endTime,
    sessionType = row.sessionType.value,
    groupLabel = row.groupLabel,
    parityWeek = row.parityWeek.value,
    note = row.note,
    instructorIds = row.instructorIds,
    isLocked = row.isLocked,
    lockedByUserId = row.lockedByUserId,
    lockedAt = row.lockedAt,
    occurrenceKey = row.occurrenceKey,
    studentGroupId = row.studentGroupId,
    createdAt = row.createdAt,
    updatedAt = row.updatedAt,
    subjectName = row.subjectName,
    roomName = row.roomName,
    instructorNames = row.instructorNames,
)

private fun toChangeRequest(row: TimetableSubmitChangeRequest201Response) = AssistantTimetableChangeRequest(
    id = row.id,
    entryId = row.entryId,
    requestedByUserId = row.requestedByUserId,
    requestedByRole = row.requestedByRole,
    changeType = row.changeType.value,
    proposedInstructorId = row.proposedInstructorId,
    proposedRoomId = row.proposedRoomId,
    proposedDayOfWeek = row.proposedDayOfWeek,
    proposedStartTime = row.proposedStartTime,
    proposedEndTime = row.proposedEndTime,
    reason = row.reason,
    status = row.status.value,
    decidedByUserId = row.decidedByUserId,
    decidedAt = row.decidedAt,
    decisionNote = row.decisionNote,
    createdAt = row.createdAt,
)
