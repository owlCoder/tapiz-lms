package rs.tapizlabs.lms.ui.accountaccess

import androidx.lifecycle.SavedStateHandle
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.*
import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.AccountAccess

@OptIn(ExperimentalCoroutinesApi::class)
class AccountAccessViewModelTest {
    private val current = DeviceSession("current", isCurrent = true)
    private val other = DeviceSession("other", clientName = "Browser")
    private class Fake : AccountAccess {
        var sessionReads = 0; var historyReads = 0; var writes = 0
        var load: suspend () -> Outcome<List<DeviceSession>> = { Outcome.Success(emptyList()) }
        var historyLoad: suspend () -> Outcome<List<SignInEvent>> = { Outcome.Success(emptyList()) }
        var write: suspend () -> Outcome<Unit> = { Outcome.Success(Unit) }
        var revoked: DeviceSession? = null
        override suspend fun sessions(): Outcome<List<DeviceSession>> { sessionReads++; return load() }
        override suspend fun history(): Outcome<List<SignInEvent>> { historyReads++; return historyLoad() }
        override suspend fun revoke(session: DeviceSession): Outcome<Unit> { writes++; revoked = session; return write() }
        override suspend fun revokeOthers(): Outcome<Unit> { writes++; return write() }
    }
    private fun checkVm(block: suspend TestScope.() -> Unit) = runTest {
        Dispatchers.setMain(StandardTestDispatcher(testScheduler))
        try { block() } finally { Dispatchers.resetMain() }
    }
    @Test fun `entry and rapid refresh share one active load and hidden history stays lazy`() = checkVm {
        val deferred = CompletableDeferred<Outcome<List<DeviceSession>>>()
        val repo = Fake().apply { load = { deferred.await() } }
        val vm = AccountAccessViewModel(repo, SavedStateHandle())
        vm.resume(); runCurrent(); repeat(4) { vm.refresh() }; runCurrent()
        assertEquals(1, repo.sessionReads); assertEquals(0, repo.historyReads)
        deferred.complete(Outcome.Success(listOf(other, current))); runCurrent()
        assertEquals(current, vm.state.value.sessions.first())
        vm.selectTab(true); runCurrent(); vm.selectTab(false); runCurrent(); vm.selectTab(true); runCurrent()
        assertEquals(1, repo.historyReads); assertEquals(1, repo.sessionReads)
        vm.resume(); runCurrent(); assertEquals(2, repo.historyReads); assertEquals(1, repo.sessionReads)
        vm.selectTab(false); runCurrent(); assertEquals(2, repo.sessionReads)
    }
    @Test fun `cancel sends no request and double confirmation sends one mutation and one reconciliation`() = checkVm {
        val deferred = CompletableDeferred<Outcome<Unit>>()
        val repo = Fake().apply { load = { Outcome.Success(listOf(current, other)) }; write = { deferred.await() } }
        val vm = AccountAccessViewModel(repo, SavedStateHandle())
        vm.resume(); runCurrent(); vm.ask(other); vm.dismiss(); assertEquals(0, repo.writes)
        vm.ask(other); vm.confirm(); vm.confirm(); runCurrent()
        assertEquals(1, repo.writes); vm.dismiss(); assertNotNull(vm.state.value.pending)
        deferred.complete(Outcome.Success(Unit)); runCurrent()
        assertEquals(2, repo.sessionReads); assertNull(vm.state.value.pending); assertFalse(vm.state.value.busy)
    }
    @Test fun `failed revoke retains confirmation and current sign out never reloads a revoked identity`() = checkVm {
        val repo = Fake().apply { load = { Outcome.Success(listOf(current, other)) }; write = { Outcome.Failure("Offline") } }
        val vm = AccountAccessViewModel(repo, SavedStateHandle())
        vm.resume(); runCurrent(); vm.ask(current); vm.confirm(); runCurrent()
        assertEquals("Offline", vm.state.value.mutationError); assertEquals(current.id, vm.state.value.pending)
        assertEquals(1, repo.sessionReads)
        repo.write = { Outcome.Success(Unit) }; vm.confirm(); runCurrent()
        assertEquals(current, repo.revoked); assertNull(vm.state.value.pending)
        assertEquals(1, repo.sessionReads)
    }
    @Test fun `bulk action requires API current marker and disappearance on resume dismisses stale target`() = checkVm {
        val repo = Fake().apply { load = { Outcome.Success(listOf(other)) } }
        val saved = SavedStateHandle()
        val vm = AccountAccessViewModel(repo, saved)
        vm.resume(); runCurrent(); vm.askOthers(); assertNull(vm.state.value.pending)
        vm.ask(other); assertEquals(other.id, saved.get<String>("pending"))
        repo.load = { Outcome.Success(listOf(current)) }; vm.resume(); runCurrent()
        assertNull(vm.state.value.pending); assertNull(saved.get<String>("pending"))
        vm.ask(DeviceSession("foreign")); vm.confirm(); runCurrent(); assertEquals(0, repo.writes)
    }
    @Test fun `history selection query and target restore without eager session history requests`() = checkVm {
        val saved = SavedStateHandle(mapOf("history" to true, "query" to "Android"))
        val repo = Fake()
        val vm = AccountAccessViewModel(repo, saved)
        vm.resume(); runCurrent()
        assertTrue(vm.state.value.historyTab); assertEquals("Android", vm.state.value.query)
        assertEquals(0, repo.sessionReads); assertEquals(1, repo.historyReads)
        vm.query("Browser"); assertEquals("Browser", saved.get<String>("query")); assertEquals(1, repo.historyReads)
        repo.historyLoad = { Outcome.Failure("Offline") }; vm.refresh(); runCurrent()
        assertEquals("Offline", vm.state.value.historyError)
        repo.historyLoad = { Outcome.Success(emptyList()) }; vm.refresh(); runCurrent()
        assertNull(vm.state.value.historyError)
    }
}
