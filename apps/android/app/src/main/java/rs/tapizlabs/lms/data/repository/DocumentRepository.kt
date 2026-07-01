package rs.tapizlabs.lms.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.TtlCache
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.local.OfflineCache
import rs.tapizlabs.lms.data.model.DocumentFolderNode
import rs.tapizlabs.lms.data.model.DocumentNode
import rs.tapizlabs.lms.data.model.DocumentTree
import rs.tapizlabs.lms.data.model.DocumentTreeSide
import rs.tapizlabs.lms.data.model.RenameDocumentRequest
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlms.sdk.generated.apis.DocumentsApi
import rs.tapizlms.sdk.generated.models.DocumentFolderUpdateRequest
import rs.tapizlms.sdk.generated.models.DocumentTree200Response
import rs.tapizlms.sdk.generated.models.DocumentTree200ResponseMine
import rs.tapizlms.sdk.generated.models.DocumentTree200ResponseMineDocumentsInner
import rs.tapizlms.sdk.generated.models.DocumentTree200ResponseMineFoldersInner
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Shared subject documents (`GET /documents/subject/:subjectId/tree`). This is an
 * assistant feature: the backend gates it with `requireFeature("documents")` and
 * `authorize("assistant")`, and the tree is scoped to the caller's own + shared
 * items. Documents are rich-text (Tiptap) docs edited on the web, so on mobile
 * the tree is read-only (titles only).
 *
 * Uses the generated `DocumentsApi` for everything except renameDocument: `documentUpdate`
 * is Android-excluded (loose+nested-enum codegen limitation on the Tiptap `content` body, see
 * documentsContracts.ts), so renaming a document stays on the hand-written `TapizApi`.
 */
@Singleton
class DocumentRepository @Inject constructor(
    private val api: TapizApi,
    private val documentsApi: DocumentsApi,
    private val offlineCache: OfflineCache,
) : ClearableCache {
    private val treeCache = TtlCache<Int, DocumentTree>(ttlMillis = 60_000)

    suspend fun tree(subjectId: Int): Outcome<DocumentTree> =
        treeCache.getOrLoad(subjectId) {
            offlineCache.getOrFetch("documents:tree:$subjectId", DocumentTree.serializer()) {
                apiCall {
                    val response = documentsApi.documentTree(subjectId)
                    if (!response.isSuccessful) throw HttpException(response)
                    toDocumentTree(requireNotNull(response.body()) { "documentTree: successful response with null body" })
                }
            }
        }

    /** Count of documents shared with the assistant they haven't seen yet (badge). */
    suspend fun unseenCount(): Outcome<Int> =
        apiCall {
            val response = documentsApi.documentUnseenCount()
            if (!response.isSuccessful) throw HttpException(response)
            requireNotNull(response.body()) { "documentUnseenCount: successful response with null body" }.count
        }

    /** Marks all shared documents as seen (clears the badge). */
    suspend fun markSeen(): Outcome<Unit> =
        apiCall {
            val response = documentsApi.documentMarkSharesSeen()
            if (!response.isSuccessful) throw HttpException(response)
        }

    /** Rename a document (only owner/edit permission); invalidates the subject tree. */
    suspend fun renameDocument(subjectId: Int, documentId: Int, title: String): Outcome<Unit> =
        apiCall { api.renameDocument(documentId, RenameDocumentRequest(title)) }.toUnit().alsoInvalidate(subjectId)

    /** Delete a document (only owner); invalidates the subject tree. */
    suspend fun deleteDocument(subjectId: Int, documentId: Int): Outcome<Unit> =
        apiCall {
            val response = documentsApi.documentDelete(documentId)
            if (!response.isSuccessful) throw HttpException(response)
        }.alsoInvalidate(subjectId)

    /** Rename a folder (only owner/edit permission); invalidates the subject tree. */
    suspend fun renameFolder(subjectId: Int, folderId: Int, name: String): Outcome<Unit> =
        apiCall {
            val response = documentsApi.documentFolderUpdate(folderId, DocumentFolderUpdateRequest(name = name))
            if (!response.isSuccessful) throw HttpException(response)
        }.alsoInvalidate(subjectId)

    /** Delete a folder and its contents (only owner); invalidates the subject tree. */
    suspend fun deleteFolder(subjectId: Int, folderId: Int): Outcome<Unit> =
        apiCall {
            val response = documentsApi.documentFolderDelete(folderId)
            if (!response.isSuccessful) throw HttpException(response)
        }.alsoInvalidate(subjectId)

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

private fun toDocumentTree(row: DocumentTree200Response): DocumentTree = DocumentTree(
    subjectId = row.subjectId,
    mine = toDocumentTreeSide(row.mine),
    shared = toDocumentTreeSide(row.shared),
)

private fun toDocumentTreeSide(row: DocumentTree200ResponseMine): DocumentTreeSide = DocumentTreeSide(
    folders = row.folders.map(::toDocumentFolderNode),
    documents = row.documents.map(::toDocumentNode),
)

private fun toDocumentFolderNode(row: DocumentTree200ResponseMineFoldersInner): DocumentFolderNode = DocumentFolderNode(
    id = row.id,
    name = row.name,
    parentId = row.parentId,
    assistantId = row.assistantId,
    sortOrder = row.sortOrder,
    permission = row.permission.value,
    sharedByAssistantId = row.sharedByAssistantId,
)

private fun toDocumentNode(row: DocumentTree200ResponseMineDocumentsInner): DocumentNode = DocumentNode(
    id = row.id,
    title = row.title,
    folderId = row.folderId,
    ownerAssistantId = row.ownerAssistantId,
    sortOrder = row.sortOrder,
    permission = row.permission.value,
    sharedByAssistantId = row.sharedByAssistantId,
    updatedAt = row.updatedAt,
)
