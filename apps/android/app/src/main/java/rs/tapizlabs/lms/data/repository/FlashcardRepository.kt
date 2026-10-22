package rs.tapizlabs.lms.data.repository

import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import retrofit2.HttpException
import retrofit2.Response
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.*
import rs.tapizlms.sdk.generated.apis.*
import rs.tapizlms.sdk.generated.models.*
import javax.inject.Inject
import javax.inject.Singleton

/** Cache and mutations for personal/published flashcards; cleared with the session. */
@Singleton
class FlashcardRepository @Inject constructor(
    private val cards: FlashcardsApi,
    private val raw: rs.tapizlabs.lms.data.remote.TapizApi,
    private val json: Json,
) : ClearableCache {
    private val setsCache = TtlCache<Unit, List<StudySet>>(60_000)
    private val publishedCache = TtlCache<Int, List<StudySet>>(60_000)
    private val cardsCache = TtlCache<Pair<Int, Boolean>, List<StudyCard>>(30_000)
    private fun <T> Response<T>.bodyOrThrow(): T {
        if (!isSuccessful) throw HttpException(this)
        return requireNotNull(body()) { "Successful API response without a body" }
    }
    private inline fun <reified W, reified M> W.model(): M = json.decodeFromString(json.encodeToString(this))

    suspend fun sets(): Outcome<List<StudySet>> = setsCache.getOrLoad(Unit) {
        apiCall { cards.flashcardSetList().bodyOrThrow().map { it.model() } }
    }
    suspend fun publishedSets(subjectId: Int): Outcome<List<StudySet>> = publishedCache.getOrLoad(subjectId) {
        apiCall { cards.studentPublishedFlashcardSetList(subjectId).bodyOrThrow().map { it.model() } }
    }
    suspend fun cards(id: Int, published: Boolean): Outcome<List<StudyCard>> = cardsCache.getOrLoad(id to published) {
        apiCall {
            if (published) cards.studentPublishedFlashcardCards(id).bodyOrThrow().map { it.model() }
            else cards.flashcardList(id).bodyOrThrow().map { it.model() }
        }
    }
    /** Explicit retry/refresh bypasses the short read caches. */
    suspend fun refreshFlashcards() { setsCache.clear(); publishedCache.clear(); cardsCache.clear() }
    suspend fun createSet(subjectId: Int, name: String): Outcome<StudySet> = apiCall {
        cards.flashcardSetCreate(FlashcardSetCreateRequest(name.trim(), subjectId)).bodyOrThrow().model<FlashcardSetList200ResponseInner, StudySet>()
    }.onSuccess { setsCache.invalidate(Unit) }
    suspend fun renameSet(id: Int, name: String): Outcome<Unit> = apiCall {
        cards.flashcardSetUpdate(id, FlashcardSetUpdateRequest(name.trim())).bodyOrThrow(); Unit
    }.onSuccess { setsCache.invalidate(Unit) }
    suspend fun deleteSet(id: Int): Outcome<Unit> = apiCall { cards.flashcardSetDelete(id).bodyOrThrow(); Unit }
        .onSuccess { setsCache.invalidate(Unit); cardsCache.invalidate(id to false) }
    suspend fun saveCard(setId: Int, cardId: Int?, question: String, answer: String): Outcome<Unit> = apiCall {
        if (cardId == null) cards.flashcardCreate(setId, FlashcardCreateRequest(question.trim(), answer.trim())).bodyOrThrow()
        else cards.flashcardUpdate(setId, cardId, FlashcardUpdateRequest(question.trim(), answer.trim())).bodyOrThrow()
        Unit
    }.onSuccess { cardsCache.invalidate(setId to false); if (cardId == null) setsCache.invalidate(Unit) }
    suspend fun deleteCard(setId: Int, cardId: Int): Outcome<Unit> = apiCall {
        cards.flashcardDelete(setId, cardId).bodyOrThrow(); Unit
    }.onSuccess { cardsCache.invalidate(setId to false); setsCache.invalidate(Unit) }

    // Top-level JSON null needs a raw body (same Retrofit limitation as myTeamRaw).
    // Sharing state stays live: never serve a cached link after it was revoked elsewhere.
    suspend fun shareLink(setId: Int): Outcome<StudyShareLink?> = apiCall {
        val response = raw.flashcardShareRaw(setId)
        if (!response.isSuccessful) throw HttpException(response)
        json.decodeFromString<StudyShareLink?>(requireNotNull(response.body()).string())
    }
    suspend fun createShareLink(setId: Int, expiresAt: String? = null): Outcome<StudyShareLink> = apiCall {
        cards.flashcardShareLinkCreate(setId, FlashcardShareLinkCreateRequest(expiresAt)).bodyOrThrow().model()
    }
    suspend fun revokeShareLink(setId: Int): Outcome<Unit> = apiCall {
        cards.flashcardShareLinkRevoke(setId).bodyOrThrow(); Unit
    }
    override suspend fun clearCache() = refreshFlashcards()

}
