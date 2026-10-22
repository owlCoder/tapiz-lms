package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import retrofit2.HttpException
import retrofit2.Response
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.AssistantTeam
import rs.tapizlabs.lms.data.model.TeamMembersResult
import rs.tapizlms.sdk.generated.apis.TeamsApi
import rs.tapizlms.sdk.generated.models.TeamCreateRequest
import rs.tapizlms.sdk.generated.models.TeamRenameRequest
import rs.tapizlms.sdk.generated.models.TeamAddMembersBulkRequest
import javax.inject.Inject
import javax.inject.Singleton

/** Short, session-scoped subject lists; mutations return the authoritative team for local UI updates. */
@Singleton
class TeamsRepository @Inject constructor(private val api: TeamsApi, private val json: Json) : ClearableCache {
    private val cache = TtlCache<Int, List<AssistantTeam>>(30_000)
    private fun <T> Response<T>.required(): T {
        if (!isSuccessful) throw HttpException(this)
        return requireNotNull(body())
    }
    private inline fun <reified W, reified M> W.model(): M = json.decodeFromString(json.encodeToString(this))
    suspend fun teams(subjectId: Int): Outcome<List<AssistantTeam>> = cache.getOrLoad(subjectId) {
        apiCall { api.teamList(subjectId).required().map { it.model() } }
    }
    suspend fun refresh(subjectId: Int) { cache.invalidate(subjectId) }
    suspend fun create(subjectId: Int, name: String): Outcome<AssistantTeam> = apiCall {
        api.teamCreate(subjectId, TeamCreateRequest(name.trim())).required().model<_, AssistantTeam>()
    }.onSuccess { cache.invalidate(subjectId) }
    suspend fun rename(subjectId: Int, teamId: Int, name: String): Outcome<AssistantTeam> = apiCall {
        // Omit scoreColumnId: renaming must preserve any web-linked score column.
        api.teamRename(teamId, TeamRenameRequest(name = name.trim())).required().model<_, AssistantTeam>()
    }.onSuccess { cache.invalidate(subjectId) }
    suspend fun delete(subjectId: Int, teamId: Int): Outcome<Unit> = apiCall {
        api.teamDelete(teamId).required(); Unit
    }.onSuccess { cache.invalidate(subjectId) }
    suspend fun addMembers(subjectId: Int, teamId: Int, ids: List<Int>): Outcome<TeamMembersResult> = apiCall {
        val unique = ids.distinct()
        require(unique.size in 1..200 && unique.all { it > 0 })
        api.teamAddMembersBulk(teamId, TeamAddMembersBulkRequest(unique)).required().model<_, TeamMembersResult>()
    }.onSuccess { cache.invalidate(subjectId) }
    suspend fun removeMember(subjectId: Int, teamId: Int, studentId: Int): Outcome<AssistantTeam> = apiCall {
        api.teamRemoveMember(teamId, studentId).required().model<_, AssistantTeam>()
    }.onSuccess { cache.invalidate(subjectId) }
    override suspend fun clearCache() = cache.clear()
}
