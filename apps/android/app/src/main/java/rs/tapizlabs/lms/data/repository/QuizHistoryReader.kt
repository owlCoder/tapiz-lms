package rs.tapizlabs.lms.data.repository

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.AttemptResult

/** History always reads the server's current feedback policy; no persistent result cache. */
fun interface QuizHistoryReader {
    suspend fun myAttempts(quizId: Int): Outcome<List<AttemptResult>>
}

@Module
@InstallIn(SingletonComponent::class)
interface QuizHistoryModule {
    @Binds fun historyReader(repo: QuizRepository): QuizHistoryReader
}
