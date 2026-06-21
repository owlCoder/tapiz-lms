package site.tapiz.student.data.repository

import site.tapiz.student.data.local.TokenStore
import site.tapiz.student.data.local.OfflineCache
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
) {
    suspend fun clear() {
        studentRepository.clearCache()
        notificationRepository.clearCache()
        newsRepository.clearCache()
        officeHoursRepository.clearCache()
        quizRepository.clearCache()
        scoreRepository.clearCache()
        institutionRepository.clearCache()
        offlineCache.clear()
        tokenStore.clear()
    }
}
