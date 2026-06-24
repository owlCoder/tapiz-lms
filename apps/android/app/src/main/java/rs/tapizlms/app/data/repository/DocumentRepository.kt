package rs.tapizlms.app.data.repository

import rs.tapizlms.app.core.Outcome
import rs.tapizlms.app.core.TtlCache
import rs.tapizlms.app.core.apiCall
import rs.tapizlms.app.data.local.OfflineCache
import rs.tapizlms.app.data.model.DocumentTree
import rs.tapizlms.app.data.model.RenameDocumentRequest
import rs.tapizlms.app.data.model.RenameFolderRequest
import rs.tapizlms.app.data.remote.TapizApi
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Shared subject documents (`GET /documents/subject/:subjectId/tree`). This is an
 * assistant feature: the backend gates it with `requireFeature("documents")` and
 * `authorize("assistant")`, and the tree is scoped to the caller's own + shared
 * items. Documents are rich-text (Tiptap) docs edited on the web, so on mobile
 * the tree is read-only (titles only).
 */
@Singleton
class DocumentRepository @Inject constructor(
    private val api: TapizApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val treeCache = TtlCache<Int, DocumentTree>(ttlMillis = 60_000)

    suspend fun tree(subjectId: Int): Outcome<DocumentTree> =
        treeCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("documents:tree:$subjectId", DocumentTree.serializer()) {
                apiCall { api.documentTree(subjectId) }
            }
        }

    /** Count of documents shared with the assistant they haven't seen yet (badge). */
    suspend fun unseenCount(): Outcome<Int> =
        when (val r = apiCall { api.unseenSharedDocuments() }) {
            is Outcome.Success -> Outcome.Success(r.data.count)
            is Outcome.Failure -> r
        }

    /** Marks all shared documents as seen (clears the badge). */
    suspend fun markSeen(): Outcome<Unit> =
        apiCall { api.markSharedDocumentsSeen() }.toUnit()

    /** Rename a document (only owner/edit permission); invalidates the subject tree. */
    suspend fun renameDocument(subjectId: Int, documentId: Int, title: String): Outcome<Unit> =
        apiCall { api.renameDocument(documentId, RenameDocumentRequest(title)) }.toUnit().alsoInvalidate(subjectId)

    /** Delete a document (only owner); invalidates the subject tree. */
    suspend fun deleteDocument(subjectId: Int, documentId: Int): Outcome<Unit> =
        apiCall { api.deleteDocument(documentId) }.toUnit().alsoInvalidate(subjectId)

    /** Rename a folder (only owner/edit permission); invalidates the subject tree. */
    suspend fun renameFolder(subjectId: Int, folderId: Int, name: String): Outcome<Unit> =
        apiCall { api.renameDocumentFolder(folderId, RenameFolderRequest(name)) }.toUnit().alsoInvalidate(subjectId)

    /** Delete a folder and its contents (only owner); invalidates the subject tree. */
    suspend fun deleteFolder(subjectId: Int, folderId: Int): Outcome<Unit> =
        apiCall { api.deleteDocumentFolder(folderId) }.toUnit().alsoInvalidate(subjectId)

    /** Drop the cached tree for a subject after a mutation so the next read refetches. */
    private suspend fun <T> Outcome<T>.alsoInvalidate(subjectId: Int): Outcome<T> {
        if (this is Outcome.Success) {
            treeCache.invalidate(subjectId)
            offlineCache.invalidate("documents:tree:$subjectId")
        }
        return this
    }

    override suspend fun clearCache() = treeCache.clear()
}
