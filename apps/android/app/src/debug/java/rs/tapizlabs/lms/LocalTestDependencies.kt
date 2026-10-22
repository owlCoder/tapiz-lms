package rs.tapizlabs.lms

import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import rs.tapizlabs.lms.data.local.OnboardingStore
import rs.tapizlabs.lms.data.repository.*

@EntryPoint
@InstallIn(SingletonComponent::class)
interface LocalTestDependencies {
    fun experience(): rs.tapizlabs.lms.data.local.ExperienceStore
    fun accountAccess(): AccountAccessRepository
    fun teams(): TeamsRepository
    fun materials(): MaterialRepository
    fun practical(): PracticalRepository
    fun notifications(): NotificationRepository
    fun theme(): rs.tapizlabs.lms.data.local.ThemeStore
    fun tokens(): rs.tapizlabs.lms.data.local.TokenStore
    fun flashcards(): FlashcardRepository
    fun syllabus(): SyllabusRepository
    fun learning(): LearningRepository
    fun auth(): AuthRepository
    fun student(): StudentRepository
    fun scores(): ScoreRepository
    fun agenda(): AgendaRepository
    fun subjects(): AssistantSubjectsRepository
    fun attendance(): AssistantAttendanceRepository
    fun reads(): AssistantReadRepository
    fun reports(): AssistantReportRepository
    fun todos(): TodoRepository
    fun forms(): FormRepository
    fun officeHours(): OfficeHoursRepository
    fun posts(): PostRepository
    fun quizzes(): QuizRepository
    fun onboarding(): OnboardingStore
}
