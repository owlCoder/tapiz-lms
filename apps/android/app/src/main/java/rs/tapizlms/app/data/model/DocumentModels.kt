package rs.tapizlms.app.data.model

import kotlinx.serialization.Serializable

/**
 * Subject document tree (`GET /documents/subject/:subjectId/tree`). The backend
 * splits items into the caller's own (`mine`) and items shared with them
 * (`shared`); each side is a flat list of folders + documents linked by
 * `parentId` / `folderId`, which the UI assembles into a collapsible tree.
 *
 * Documents are rich-text (Tiptap) docs edited on the web; on mobile they're a
 * read-only listing (title only — there is no file payload to download here).
 * All fields are tolerant so backend additions don't break parsing.
 */
@Serializable
data class DocumentTree(
    val subjectId: Int = 0,
    val mine: DocumentTreeSide = DocumentTreeSide(),
    val shared: DocumentTreeSide = DocumentTreeSide(),
)

@Serializable
data class DocumentTreeSide(
    val folders: List<DocumentFolderNode> = emptyList(),
    val documents: List<DocumentNode> = emptyList(),
)

@Serializable
data class DocumentFolderNode(
    val id: Int,
    val name: String = "",
    val parentId: Int? = null,
    val assistantId: Int = 0,
    val sortOrder: Int = 0,
    val permission: String? = null,
    val sharedByAssistantId: Int? = null,
)

@Serializable
data class DocumentNode(
    val id: Int,
    val title: String = "",
    val folderId: Int? = null,
    val ownerAssistantId: Int = 0,
    val sortOrder: Int = 0,
    val permission: String? = null,
    val sharedByAssistantId: Int? = null,
    val updatedAt: String? = null,
)

/** `GET /documents/shared/unseen-count` → `{ "count": N }`. */
@Serializable
data class SharedUnseenCount(
    val count: Int = 0,
)

/** Body for `PATCH /documents/:id` — rename a document. */
@Serializable
data class RenameDocumentRequest(val title: String)

/** Body for `PATCH /document-folders/:id` — rename a folder. */
@Serializable
data class RenameFolderRequest(val name: String)
