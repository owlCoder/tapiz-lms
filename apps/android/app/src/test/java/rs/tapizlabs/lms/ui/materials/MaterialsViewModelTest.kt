package rs.tapizlabs.lms.ui.materials

import android.net.Uri
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.*
import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.data.repository.MaterialAccess

@OptIn(ExperimentalCoroutinesApi::class)
class MaterialsViewModelTest {
    private val file = MaterialAttachment(91, "notes.pdf")
    private val material get() = Material(7, "Notes", folder = "Class", attachments = listOf(file))
    private class Fake : MaterialAccess, MaterialsEnvironment {
        val pages = mutableListOf<Pair<Int, Int>>(); val details = mutableListOf<Int>()
        var writes = 0; var urlReads = 0; var launches = 0; var roleReads = 0
        var pageRead: suspend (Int, Int) -> Outcome<MaterialPage> = { _, page -> Outcome.Success(MaterialPage(listOf(Material(7, "Notes", folder = "Class")), page, 3)) }
        var detailRead: suspend (Int) -> Outcome<Material> = { Outcome.Success(Material(it, "Notes", folder = "Class", attachments = listOf(MaterialAttachment(91, "notes.pdf")))) }
        var write: suspend () -> Outcome<Unit> = { Outcome.Success(Unit) }
        var urlRead: suspend () -> Outcome<String> = { Outcome.Success("https://example.test/file") }
        override suspend fun page(subject: Int, page: Int): Outcome<MaterialPage> { pages += subject to page; return pageRead(subject, page) }
        override suspend fun detail(id: Int): Outcome<Material> { details += id; return detailRead(id) }
        override suspend fun save(subject: Int, id: Int?, title: String, description: String, folder: String): Outcome<Int> {
            writes++; return when (val result = write()) { is Outcome.Success -> Outcome.Success(id ?: 8); is Outcome.Failure -> result }
        }
        override suspend fun delete(subject: Int, id: Int): Outcome<Unit> { writes++; return write() }
        override suspend fun deleteAttachment(subject: Int, id: Int, attachment: Int): Outcome<Unit> { writes++; return write() }
        override suspend fun upload(subject: Int, id: Int, uri: Uri): Outcome<Unit> { writes++; return write() }
        override suspend fun download(id: Int): Outcome<String> { urlReads++; return urlRead() }
        override suspend fun isManager(): Boolean { roleReads++; return true }
        override fun openUrl(url: String): Boolean { launches++; return true }
    }
    private fun checkVm(block: suspend TestScope.() -> Unit) = runTest {
        Dispatchers.setMain(StandardTestDispatcher(testScheduler))
        try { block() } finally { Dispatchers.resetMain() }
    }
    @Test fun `bind recreation and refresh taps coalesce while role reads once`() = checkVm {
        val pending = CompletableDeferred<Outcome<MaterialPage>>()
        val repo = Fake().apply { pageRead = { _, _ -> pending.await() } }; val vm = MaterialsViewModel(repo, repo)
        vm.bind(5); repeat(5) { vm.bind(5); vm.load(); vm.load(true) }; runCurrent()
        assertEquals(listOf(5 to 1), repo.pages)
        pending.complete(Outcome.Success(MaterialPage(listOf(material), 1, 3))); runCurrent()
        vm.bind(5); runCurrent(); assertEquals(1, repo.pages.size)
        repo.pageRead = { _, page -> Outcome.Success(MaterialPage(emptyList(), page, 3)) }; vm.load(true); runCurrent()
        assertEquals(listOf(5 to 1, 5 to 2), repo.pages); assertEquals(1, repo.roleReads)
    }
    @Test fun `same-folder edit fetches its actual id once patches loaded pages and never reloads list`() = checkVm {
        val repo = Fake(); val vm = MaterialsViewModel(repo, repo); vm.bind(5); runCurrent(); vm.load(true); runCurrent(); vm.open(7); runCurrent()
        repo.detailRead = { Outcome.Success(material.copy(title = "Updated")) }
        vm.save(7, "Updated", "", "Class"); runCurrent()
        assertEquals(listOf(7, 7), repo.details); assertEquals(2, repo.pages.size)
        assertEquals(2, vm.state.value.page); assertEquals("Updated", vm.state.value.materials.single().title)
        assertEquals(1, vm.state.value.changed); assertFalse(vm.state.value.busy)
    }
    @Test fun `create replacing an open detail reads new id not old id and reconciles membership once`() = checkVm {
        val repo = Fake(); val vm = MaterialsViewModel(repo, repo); vm.bind(5); runCurrent(); vm.open(7); runCurrent()
        vm.save(null, "New", "", "Class"); runCurrent()
        assertEquals(listOf(7, 8), repo.details); assertEquals(8, vm.state.value.detail?.id)
        assertEquals(listOf(5 to 1, 5 to 1), repo.pages)
    }
    @Test fun `folder changes reconcile API ordering and deletion backfills once without reloading deleted detail`() = checkVm {
        val repo = Fake(); val vm = MaterialsViewModel(repo, repo); vm.bind(5); runCurrent(); vm.open(7); runCurrent()
        vm.save(7, "Notes", "", "Other"); runCurrent(); assertEquals(2, repo.pages.size)
        vm.delete(); runCurrent(); assertEquals(3, repo.pages.size); assertEquals(listOf(7, 7), repo.details)
        assertNull(vm.state.value.selectedId); assertNull(vm.state.value.detail)
    }
    @Test fun `attachment removal reads detail once and patches file count without list read`() = checkVm {
        val repo = Fake(); val vm = MaterialsViewModel(repo, repo); vm.bind(5); runCurrent(); vm.open(7); runCurrent()
        repo.detailRead = { Outcome.Success(material.copy(attachments = emptyList())) }
        vm.deleteAttachment(file); vm.deleteAttachment(file); runCurrent()
        assertEquals(1, repo.writes); assertEquals(listOf(7, 7), repo.details); assertEquals(1, repo.pages.size)
        assertTrue(vm.state.value.detail!!.attachments.isEmpty()); assertTrue(vm.state.value.materials.single().attachments.isEmpty())
        vm.deleteAttachment(file); runCurrent(); assertEquals(1, repo.writes)
    }
    @Test fun `write failure preserves draft target and retries without premature success`() = checkVm {
        val repo = Fake().apply { write = { Outcome.Failure("Offline") } }; val vm = MaterialsViewModel(repo, repo)
        vm.bind(5); runCurrent(); vm.open(7); runCurrent(); vm.save(7, "Changed", "", "Class"); runCurrent()
        assertEquals(0, vm.state.value.changed); assertEquals("Offline", vm.state.value.error); assertEquals(1, repo.details.size)
        repo.write = { Outcome.Success(Unit) }; vm.save(7, "Changed", "", "Class"); runCurrent()
        assertEquals(1, vm.state.value.changed); assertEquals(2, repo.details.size)
    }
    @Test fun `successful write with failed reconciliation retries read without repeating write`() = checkVm {
        val repo = Fake(); val vm = MaterialsViewModel(repo, repo); vm.bind(5); runCurrent(); vm.open(7); runCurrent()
        repo.detailRead = { Outcome.Failure("Read failed") }; vm.save(7, "Changed", "", "Class"); runCurrent()
        assertEquals(1, vm.state.value.changed); assertEquals("Read failed", vm.state.value.detailError); assertEquals(1, repo.writes)
        repo.detailRead = { Outcome.Success(material.copy(title = "Changed")) }; vm.refreshDetail(); runCurrent()
        assertEquals(1, repo.writes); assertNull(vm.state.value.detailError); assertEquals("Changed", vm.state.value.detail?.title)
    }
    @Test fun `new detail subject and close cancel old responses and duplicate opens coalesce`() = checkVm {
        val pending = CompletableDeferred<Outcome<Material>>()
        val repo = Fake().apply { detailRead = { if (it == 7) pending.await() else Outcome.Success(Material(it)) } }
        val vm = MaterialsViewModel(repo, repo); vm.bind(5); runCurrent(); vm.open(7); vm.open(7); runCurrent()
        assertEquals(listOf(7), repo.details)
        vm.open(8); runCurrent(); pending.complete(Outcome.Success(material)); runCurrent(); assertEquals(8, vm.state.value.detail?.id)
        vm.close(); assertNull(vm.state.value.selectedId)
        vm.open(8); runCurrent(); vm.bind(6); runCurrent(); assertNull(vm.state.value.detail); assertEquals(6 to 1, repo.pages.last())
    }
    @Test fun `downloads coalesce validate attachment and close prevents stale viewer launch`() = checkVm {
        val pending = CompletableDeferred<Outcome<String>>()
        val repo = Fake().apply { urlRead = { pending.await() } }; val vm = MaterialsViewModel(repo, repo)
        vm.bind(5); runCurrent(); vm.open(7); runCurrent()
        vm.download(file.copy(id = 999)); runCurrent(); assertEquals(0, repo.urlReads)
        vm.download(file); vm.download(file); runCurrent(); assertEquals(1, repo.urlReads)
        vm.close(); pending.complete(Outcome.Success("https://example.test/stale")); runCurrent(); assertEquals(0, repo.launches)
        vm.open(7); runCurrent(); repo.urlRead = { Outcome.Success("https://example.test/fresh") }; vm.download(file); runCurrent()
        assertEquals(1, repo.launches); assertNull(vm.state.value.openingAttachment)
    }
    @Test fun `mutation cancels pending pagination so old rows cannot overwrite patched detail`() = checkVm {
        val pending = CompletableDeferred<Outcome<MaterialPage>>()
        val repo = Fake().apply { pageRead = { _, page -> if (page == 2) pending.await() else Outcome.Success(MaterialPage(listOf(material), 1, 3)) } }
        val vm = MaterialsViewModel(repo, repo); vm.bind(5); runCurrent(); vm.open(7); runCurrent(); vm.load(true); runCurrent()
        repo.detailRead = { Outcome.Success(material.copy(title = "Updated")) }
        vm.save(7, "Updated", "", "Class"); runCurrent()
        pending.complete(Outcome.Success(MaterialPage(listOf(material.copy(title = "Stale")), 2, 3))); runCurrent()
        assertEquals("Updated", vm.state.value.materials.single().title); assertEquals(1, vm.state.value.page)
        assertFalse(vm.state.value.loadingMore); assertEquals(2, repo.pages.size)
    }
    @Test fun `subject switch cancels pending mutation reconciliation and resets its UI success`() = checkVm {
        val pending = CompletableDeferred<Outcome<Unit>>()
        val repo = Fake().apply { write = { pending.await() }; pageRead = { subject, page -> Outcome.Success(MaterialPage(listOf(Material(subject, "Subject $subject")), page, 1)) } }
        val vm = MaterialsViewModel(repo, repo); vm.bind(5); runCurrent(); vm.open(7); runCurrent(); vm.save(7, "Updated", "", "Class"); runCurrent()
        vm.bind(6); runCurrent(); pending.complete(Outcome.Success(Unit)); runCurrent()
        assertEquals("Subject 6", vm.state.value.materials.single().title)
        assertEquals(0, vm.state.value.changed); assertNull(vm.state.value.selectedId); assertFalse(vm.state.value.busy)
        assertEquals(listOf(7), repo.details)
    }

}
