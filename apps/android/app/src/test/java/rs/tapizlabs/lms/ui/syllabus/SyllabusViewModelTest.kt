package rs.tapizlabs.lms.ui.syllabus

import androidx.lifecycle.SavedStateHandle
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.*
import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.SyllabusAccess

@OptIn(ExperimentalCoroutinesApi::class)
class SyllabusViewModelTest {
    private class Fake : SyllabusAccess {
        var subjectReads = 0; var weekReads = 0; var materialReads = 0; var opens = 0
        val refreshes = mutableListOf<Boolean>()
        var subjectsLoad: suspend () -> Outcome<List<Subject>> = { Outcome.Success(listOf(Subject(5), Subject(6))) }
        var weeksLoad: suspend (Int) -> Outcome<List<SyllabusWeek>> = { Outcome.Success(listOf(SyllabusWeek(it, 2, "Week", materialIds = listOf(7, 8, 99)))) }
        var materialLoad: suspend (Int) -> Outcome<List<Material>> = { Outcome.Success(listOf(Material(7, "Notes", attachments = listOf(MaterialAttachment(11, "notes.pdf"))), Material(8, "Text"), Material(90, "Unlinked"))) }
        var open: suspend (Int) -> Outcome<Unit> = { Outcome.Success(Unit) }
        override suspend fun subjects(): Outcome<List<Subject>> { subjectReads++; return subjectsLoad() }
        override suspend fun weeks(subjectId: Int): Outcome<List<SyllabusWeek>> { weekReads++; return weeksLoad(subjectId) }
        override suspend fun materials(subjectId: Int, refresh: Boolean): Outcome<List<Material>> { materialReads++; refreshes += refresh; return materialLoad(subjectId) }
        override suspend fun openAttachment(id: Int): Outcome<Unit> { opens++; return open(id) }
    }
    private fun checkVm(block: suspend TestScope.() -> Unit) = runTest {
        Dispatchers.setMain(StandardTestDispatcher(testScheduler))
        try { block() } finally { Dispatchers.resetMain() }
    }
    @Test fun `weeks without links never load materials and empty enrollment never fetches subject content`() = checkVm {
        val repo = Fake().apply { weeksLoad = { Outcome.Success(listOf(SyllabusWeek(1, 1, "Intro"))) } }
        val vm = SyllabusViewModel(repo, SavedStateHandle()); vm.bind(null); runCurrent()
        assertEquals(0, repo.materialReads); assertEquals(5, vm.state.value.subjectId)
        repo.subjectsLoad = { Outcome.Success(emptyList()) }
        val empty = SyllabusViewModel(repo, SavedStateHandle()); empty.bind(99); runCurrent()
        assertNull(empty.state.value.subjectId); assertFalse(empty.state.value.loading); assertEquals(1, repo.weekReads)
    }
    @Test fun `all linked weeks resolve through one indexed read and unknown links cannot open`() = checkVm {
        val repo = Fake().apply { weeksLoad = { Outcome.Success(listOf(SyllabusWeek(2, 2, "Two", materialIds = listOf(7)), SyllabusWeek(1, 1, "One", materialIds = listOf(7, 8, 99)))) } }
        val vm = SyllabusViewModel(repo, SavedStateHandle()); vm.bind(5); runCurrent(); vm.bind(5); runCurrent()
        assertEquals(listOf(1, 2), vm.state.value.weeks.map { it.weekNumber })
        assertEquals(setOf(7, 8), vm.state.value.materials.keys); assertEquals(1, repo.materialReads)
        vm.open(99); assertNull(vm.state.value.detail); vm.open(8); assertEquals("Text", vm.state.value.detail?.title)
        vm.download(11); runCurrent(); assertEquals(0, repo.opens)
    }
    @Test fun `partial failure keeps weeks and retry only reloads materials with fresh cache`() = checkVm {
        val repo = Fake().apply { materialLoad = { Outcome.Failure("Offline") } }
        val vm = SyllabusViewModel(repo, SavedStateHandle()); vm.bind(5); runCurrent()
        assertEquals(1, vm.state.value.weeks.size); assertEquals("Offline", vm.state.value.materialsError)
        repo.materialLoad = { Outcome.Success(listOf(Material(7))) }; vm.retryMaterials(); runCurrent()
        assertNull(vm.state.value.materialsError); assertEquals(1, repo.weekReads); assertEquals(listOf(false, true), repo.refreshes)
        repo.materialLoad = { Outcome.Failure("Locked", 403) }; vm.retryMaterials(); runCurrent()
        assertTrue(vm.state.value.materialsLocked); assertNull(vm.state.value.materialsError); assertTrue(vm.state.value.materials.isEmpty())
    }
    @Test fun `rapid refresh coalesces and switching subject cancels old material response`() = checkVm {
        val old = CompletableDeferred<Outcome<List<Material>>>()
        val repo = Fake().apply { materialLoad = { if (it == 5) old.await() else Outcome.Success(listOf(Material(8, "Subject six"))) } }
        val vm = SyllabusViewModel(repo, SavedStateHandle()); vm.bind(5); runCurrent()
        vm.select(6); runCurrent(); old.complete(Outcome.Success(listOf(Material(7, "Stale")))); runCurrent()
        assertEquals(6, vm.state.value.subjectId); assertEquals(setOf(8), vm.state.value.materials.keys)
        val fresh = CompletableDeferred<Outcome<List<SyllabusWeek>>>()
        repo.weeksLoad = { fresh.await() }; repeat(5) { vm.refresh() }; runCurrent()
        assertEquals(3, repo.weekReads); assertEquals(2, repo.subjectReads)
        fresh.complete(Outcome.Success(emptyList())); runCurrent(); assertTrue(vm.state.value.materials.isEmpty())
    }
    @Test fun `restored selection opens after read and fresh removal dismisses detail`() = checkVm {
        val saved = SavedStateHandle(mapOf("subject" to 6, "material" to 7))
        val repo = Fake(); val vm = SyllabusViewModel(repo, saved); vm.bind(null); runCurrent()
        assertEquals(6, vm.state.value.subjectId); assertEquals(7, vm.state.value.detail?.id)
        repo.materialLoad = { Outcome.Success(emptyList()) }; vm.refresh(); runCurrent()
        assertNull(vm.state.value.detail); assertNull(saved.get<Int>("material"))
    }
    @Test fun `download is scoped to selected attachment double tap coalesces and close cancels stale error`() = checkVm {
        val pending = CompletableDeferred<Outcome<Unit>>()
        val repo = Fake().apply { open = { pending.await() } }
        val vm = SyllabusViewModel(repo, SavedStateHandle()); vm.bind(5); runCurrent(); vm.open(7)
        vm.download(99); runCurrent(); assertEquals(0, repo.opens)
        vm.download(11); vm.download(11); runCurrent(); assertEquals(1, repo.opens)
        assertEquals(11, vm.state.value.openingAttachment)
        vm.close(); pending.complete(Outcome.Failure("Old error")); runCurrent()
        assertNull(vm.state.value.openingAttachment); assertNull(vm.state.value.attachmentError)
        vm.open(7); repo.open = { Outcome.Failure("Retry") }; vm.download(11); runCurrent()
        assertEquals("Retry", vm.state.value.attachmentError)
        repo.open = { Outcome.Success(Unit) }; vm.download(11); runCurrent(); assertNull(vm.state.value.attachmentError)
    }
}
