package rs.tapizlabs.lms.ui.quiz

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.*
import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.QuizHistoryReader

@OptIn(ExperimentalCoroutinesApi::class)
class QuizHistoryViewModelTest {
    @Test fun `switching quizzes cancels an old result and clears its details`() = runTest {
        Dispatchers.setMain(StandardTestDispatcher(testScheduler))
        try {
            val old = CompletableDeferred<Outcome<List<AttemptResult>>>()
            val fresh = CompletableDeferred<Outcome<List<AttemptResult>>>()
            val vm = QuizHistoryViewModel(QuizHistoryReader { if (it == 1) old.await() else fresh.await() })
            vm.open(QuizSummary(1, "Old")); runCurrent()
            vm.open(QuizSummary(2, "Current")); runCurrent()
            old.complete(Outcome.Success(listOf(AttemptResult(11)))); runCurrent()
            assertTrue(vm.state.value.loading)
            assertTrue(vm.state.value.attempts.isEmpty())
            fresh.complete(Outcome.Success(listOf(AttemptResult(22)))); runCurrent()
            assertEquals(2, vm.state.value.quiz?.id)
            assertEquals(22, vm.state.value.attempts.single().attemptId)
            vm.close()
        } finally { Dispatchers.resetMain() }
    }
    @Test fun `expanding results makes no request and refresh reads live visibility`() = runTest {
        Dispatchers.setMain(StandardTestDispatcher(testScheduler))
        try {
            var requests = 0
            val detail = AttemptResult(1, score = 1.5, maxScore = 1.5, percentage = 100.0,
                answers = listOf(AttemptAnswerResult(3, questionText = "Question", points = 1.5)))
            val vm = QuizHistoryViewModel(QuizHistoryReader {
                requests++; Outcome.Success(listOf(if (requests == 1) detail else detail.copy(answers = emptyList())))
            })
            vm.open(QuizSummary(1)); runCurrent()
            vm.toggle(1); assertEquals(1, vm.state.value.expandedId)
            vm.toggle(1); assertNull(vm.state.value.expandedId)
            vm.toggle(1); assertEquals(1, requests)
            vm.refresh(); runCurrent()
            assertEquals(2, requests)
            assertNull(vm.state.value.expandedId)
            vm.toggle(1); assertNull(vm.state.value.expandedId)
            vm.close(); assertEquals(QuizHistoryState(), vm.state.value)
        } finally { Dispatchers.resetMain() }
    }
    @Test fun `failure can be retried without opening or submitting an attempt`() = runTest {
        Dispatchers.setMain(StandardTestDispatcher(testScheduler))
        try {
            var requests = 0
            val vm = QuizHistoryViewModel(QuizHistoryReader {
                requests++; if (requests == 1) Outcome.Failure("Offline") else Outcome.Success(emptyList())
            })
            vm.open(QuizSummary(1)); runCurrent()
            assertEquals("Offline", vm.state.value.error)
            vm.refresh(); runCurrent()
            assertNull(vm.state.value.error)
            assertFalse(vm.state.value.loading)
            assertTrue(vm.state.value.attempts.isEmpty())
            assertEquals(2, requests)
            vm.close()
        } finally { Dispatchers.resetMain() }
    }
    @Test fun `best result compares server percentages without recomputing or summing scores`() {
        val first = AttemptResult(1, score = 1.5, maxScore = 2.0, percentage = 75.0)
        val second = AttemptResult(2, score = 6.0, maxScore = 10.0, percentage = 60.0)
        assertEquals(first, QuizHistoryState(attempts = listOf(first, second, first.copy(attemptId = 3))).best)
        assertNull(QuizHistoryState().best)
        assertEquals(-1.5, QuizHistoryState(attempts = listOf(first.copy(score = -1.5, percentage = -75.0))).best!!.score, 0.0)
    }
}
