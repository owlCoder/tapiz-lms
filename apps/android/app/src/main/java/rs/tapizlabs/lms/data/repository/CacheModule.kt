package rs.tapizlabs.lms.data.repository

import dagger.Binds
import dagger.Module
import dagger.multibindings.IntoSet
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent

/**
 * Collects every [ClearableCache] repository into a `Set<ClearableCache>` so
 * [SessionManager] can clear them all on logout without a hand-maintained list.
 *
 * Adding a new cached repository = implement [ClearableCache] and add one
 * `@Binds @IntoSet` line here — there is no central call-site to also remember to
 * update, so a forgotten registration becomes a missing one-liner instead of a
 * silent cross-session data leak.
 */
@Module
@InstallIn(SingletonComponent::class)
interface CacheModule {
    @Binds @IntoSet fun teamsRepo(impl: TeamsRepository): ClearableCache
    @Binds @IntoSet fun flashcardRepo(impl: FlashcardRepository): ClearableCache
    @Binds @IntoSet fun agendaRepo(impl: AgendaRepository): ClearableCache
    @Binds @IntoSet fun studentRepo(impl: StudentRepository): ClearableCache
    @Binds @IntoSet fun notificationRepo(impl: NotificationRepository): ClearableCache
    @Binds @IntoSet fun newsRepo(impl: NewsRepository): ClearableCache
    @Binds @IntoSet fun officeHoursRepo(impl: OfficeHoursRepository): ClearableCache
    @Binds @IntoSet fun quizRepo(impl: QuizRepository): ClearableCache
    @Binds @IntoSet fun postRepo(impl: PostRepository): ClearableCache
    @Binds @IntoSet fun documentRepo(impl: DocumentRepository): ClearableCache
    @Binds @IntoSet fun formRepo(impl: FormRepository): ClearableCache
    @Binds @IntoSet fun scoreRepo(impl: ScoreRepository): ClearableCache
    @Binds @IntoSet fun institutionRepo(impl: InstitutionRepository): ClearableCache
    @Binds @IntoSet fun entitlementsRepo(impl: EntitlementsRepository): ClearableCache
    @Binds @IntoSet fun assistantSubjectsRepo(impl: AssistantSubjectsRepository): ClearableCache
    @Binds @IntoSet fun assistantAttendanceRepo(impl: AssistantAttendanceRepository): ClearableCache
    @Binds @IntoSet fun assistantReadRepo(impl: AssistantReadRepository): ClearableCache
    @Binds @IntoSet fun assistantReportRepo(impl: AssistantReportRepository): ClearableCache
    @Binds @IntoSet fun activityLogRepo(impl: ActivityLogRepository): ClearableCache
}
