package rs.tapizlms.app.data.repository

import rs.tapizlms.app.data.local.TokenStore
import rs.tapizlms.app.data.local.OfflineCache
import javax.inject.Inject
import javax.inject.Singleton

/** Owns cross-feature cleanup when the authenticated student session ends. */
@Singleton
class SessionManager @Inject constructor(
    private val tokenStore: TokenStore,
    private val offlineCache: OfflineCache,
    private val studentRepository: StudentRepository,
    private val notificationRepository: NotificationRepository,
    private val newsRepository: NewsRepository,
    private val officeHoursRepository: OfficeHoursRepository,
    private val quizRepository: QuizRepository,
    private val scoreRepository: ScoreRepository,
    private val institutionRepository: InstitutionRepository,
    private val entitlementsRepository: EntitlementsRepository,
    private val assistantSubjectsRepository: AssistantSubjectsRepository,
    private val assistantAttendanceRepository: AssistantAttendanceRepository,
    private val assistantReadRepository: AssistantReadRepository,
) {
    suspend fun clear() {
        studentRepository.clearCache()
        notificationRepository.clearCache()
        newsRepository.clearCache()
        officeHoursRepository.clearCache()
        quizRepository.clearCache()
        scoreRepository.clearCache()
        institutionRepository.clearCache()
        entitlementsRepository.clearCache()
        assistantSubjectsRepository.clearCache()
        assistantAttendanceRepository.clearCache()
        assistantReadRepository.clearCache()
        offlineCache.clear()
        tokenStore.clear()
    }
}
