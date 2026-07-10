package rs.tapizlabs.lms.ui.assistant.subjects

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.DriveFileRenameOutline
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.DocumentFolderNode
import rs.tapizlabs.lms.data.model.DocumentNode
import rs.tapizlabs.lms.data.model.DocumentTreeSide
import rs.tapizlabs.lms.ui.components.DestructiveConfirmationOverlay
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** A pending rename target (document or folder) driving the rename sheet. */
private data class RenameTarget(val isFolder: Boolean, val id: Int, val current: String)
/** A pending delete target driving the confirmation overlay. */
private data class DeleteTarget(val isFolder: Boolean, val id: Int, val name: String)

/** True when the caller may edit (rename) this node — owner or shared-edit. */
private fun canEdit(permission: String?): Boolean = permission == "owner" || permission == "edit"
/** Only the owner may delete. */
private fun canDelete(permission: String?): Boolean = permission == "owner"

/**
 * Shared-documents browser for a subject. The backend returns a flat
 * folder/document list per side (`mine` / `shared`); this overlay assembles a
 * collapsible tree (folders → nested folders → document leaves). Documents are
 * Tiptap rich-text docs edited on the web, so there is no file to download here —
 * but owners/editors can rename, and owners can delete, straight from the phone
 * (each action confirms first).
 */
@Composable
fun DocumentsOverlay(
    visible: Boolean,
    mine: DocumentTreeSide?,
    shared: DocumentTreeSide?,
    onDismiss: () -> Unit,
    onRenameDocument: (Int, String) -> Unit = { _, _ -> },
    onDeleteDocument: (Int) -> Unit = {},
    onRenameFolder: (Int, String) -> Unit = { _, _ -> },
    onDeleteFolder: (Int) -> Unit = {},
) {
    var renameTarget by remember { mutableStateOf<RenameTarget?>(null) }
    var deleteTarget by remember { mutableStateOf<DeleteTarget?>(null) }
    val strings = LocalStrings.current

    SheetOverlay(visible = visible, title = strings.assistantDocumentsTitle, onDismiss = onDismiss, icon = Icons.Outlined.Folder) {
        val isEmpty = (mine == null || (mine.folders.isEmpty() && mine.documents.isEmpty())) &&
            (shared == null || (shared.folders.isEmpty() && shared.documents.isEmpty()))
        if (isEmpty) {
            EmptyState(
                strings.assistantNoDocumentsTitle,
                strings.assistantNoDocumentsSubtitle,
                icon = Icons.Outlined.Description,
            )
            return@SheetOverlay
        }
        LazyColumn(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(bottom = 24.dp),
        ) {
            mine?.takeIf { it.folders.isNotEmpty() || it.documents.isNotEmpty() }?.let { side ->
                item { SectionHeader(strings.assistantMyDocumentsHeader, Icons.Outlined.Folder) }
                item {
                    DocumentTreeView(
                        side = side,
                        onRename = { renameTarget = it },
                        onDelete = { deleteTarget = it },
                    )
                }
            }
            shared?.takeIf { it.folders.isNotEmpty() || it.documents.isNotEmpty() }?.let { side ->
                item { SectionHeader(strings.assistantSharedWithMeHeader, Icons.Outlined.Folder) }
                item {
                    DocumentTreeView(
                        side = side,
                        onRename = { renameTarget = it },
                        onDelete = { deleteTarget = it },
                    )
                }
            }
        }
    }

    // Rename sheet (overlay over the documents overlay).
    renameTarget?.let { target ->
        RenameDocumentSheet(
            visible = true,
            isFolder = target.isFolder,
            current = target.current,
            onDismiss = { renameTarget = null },
            onConfirm = { newName ->
                if (target.isFolder) onRenameFolder(target.id, newName) else onRenameDocument(target.id, newName)
                renameTarget = null
            },
        )
    }

    // Delete confirmation (canonical destructive overlay).
    deleteTarget?.let { target ->
        val strings = LocalStrings.current
        DestructiveConfirmationOverlay(
            visible = true,
            title = if (target.isFolder) strings.assistantDeleteFolderTitle else strings.assistantDeleteDocumentTitle,
            message = if (target.isFolder)
                strings.assistantDeleteFolderMessageFormat(target.name)
            else
                strings.assistantDeleteDocumentMessageFormat(target.name),
            confirmText = strings.actionDelete,
            onConfirm = {
                if (target.isFolder) onDeleteFolder(target.id) else onDeleteDocument(target.id)
                deleteTarget = null
            },
            onDismiss = { deleteTarget = null },
        )
    }
}

/** Renders one side of the tree (folders + documents), nested by parentId/folderId. */
@Composable
private fun DocumentTreeView(
    side: DocumentTreeSide,
    onRename: (RenameTarget) -> Unit,
    onDelete: (DeleteTarget) -> Unit,
) {
    val foldersByParent = remember(side) { side.folders.sortedBy { it.sortOrder }.groupBy { it.parentId } }
    val docsByFolder = remember(side) { side.documents.sortedBy { it.sortOrder }.groupBy { it.folderId } }
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            // Root-level folders, then root-level (folderId == null) documents.
            foldersByParent[null].orEmpty().forEach { folder ->
                FolderBranch(folder, foldersByParent, docsByFolder, depth = 0, onRename, onDelete)
            }
            docsByFolder[null].orEmpty().forEach { doc -> DocumentLeaf(doc, depth = 0, onRename, onDelete) }
        }
    }
}

@Composable
private fun FolderBranch(
    folder: DocumentFolderNode,
    foldersByParent: Map<Int?, List<DocumentFolderNode>>,
    docsByFolder: Map<Int?, List<DocumentNode>>,
    depth: Int,
    onRename: (RenameTarget) -> Unit,
    onDelete: (DeleteTarget) -> Unit,
) {
    var expanded by rememberSaveable(folder.id) { mutableStateOf(depth == 0) }
    val children = foldersByParent[folder.id].orEmpty()
    val docs = docsByFolder[folder.id].orEmpty()
    val strings = LocalStrings.current
    Column {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .clickableNoRipple { expanded = !expanded }
                .padding(start = (depth * 16).dp, top = 8.dp, bottom = 8.dp, end = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier.size(30.dp).clip(RoundedCornerShape(9.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Folder, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(17.dp)) }
            Text(
                folder.name.ifBlank { strings.assistantFolderFallbackName },
                style = MaterialTheme.typography.bodyLarge,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                modifier = Modifier.padding(start = 10.dp).weight(1f),
            )
            NodeActions(
                canEdit = canEdit(folder.permission),
                canDelete = canDelete(folder.permission),
                onRename = { onRename(RenameTarget(isFolder = true, id = folder.id, current = folder.name)) },
                onDelete = { onDelete(DeleteTarget(isFolder = true, id = folder.id, name = folder.name.ifBlank { strings.assistantFolderFallbackName })) },
            )
            Icon(
                if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                contentDescription = if (expanded) strings.assistantCollapseDescription else strings.assistantExpandDescription,
                tint = AppColors.textMuted,
                modifier = Modifier.size(20.dp),
            )
        }
        AnimatedVisibility(visible = expanded) {
            Column {
                children.forEach { child -> FolderBranch(child, foldersByParent, docsByFolder, depth + 1, onRename, onDelete) }
                docs.forEach { doc -> DocumentLeaf(doc, depth + 1, onRename, onDelete) }
            }
        }
    }
}

@Composable
private fun DocumentLeaf(
    doc: DocumentNode,
    depth: Int,
    onRename: (RenameTarget) -> Unit,
    onDelete: (DeleteTarget) -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(start = (depth * 16).dp, top = 8.dp, bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier.size(30.dp).clip(RoundedCornerShape(9.dp)).background(AppColors.cardSubtle),
            contentAlignment = Alignment.Center,
        ) { Icon(Icons.Outlined.Description, contentDescription = null, tint = AppColors.textSecondary, modifier = Modifier.size(17.dp)) }
        val strings = LocalStrings.current
        Text(
            doc.title.ifBlank { strings.assistantDocumentFallbackName },
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
            maxLines = 1,
            modifier = Modifier.padding(start = 10.dp).weight(1f),
        )
        NodeActions(
            canEdit = canEdit(doc.permission),
            canDelete = canDelete(doc.permission),
            onRename = { onRename(RenameTarget(isFolder = false, id = doc.id, current = doc.title)) },
            onDelete = { onDelete(DeleteTarget(isFolder = false, id = doc.id, name = doc.title.ifBlank { strings.assistantDocumentFallbackName })) },
        )
    }
}

/** Trailing rename/delete icon buttons, shown only for permitted nodes. */
@Composable
private fun NodeActions(
    canEdit: Boolean,
    canDelete: Boolean,
    onRename: () -> Unit,
    onDelete: () -> Unit,
) {
    if (!canEdit && !canDelete) return
    val strings = LocalStrings.current
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(2.dp)) {
        if (canEdit) {
            Box(
                modifier = Modifier.size(34.dp).clip(RoundedCornerShape(9.dp)).clickableNoRipple(onRename),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.DriveFileRenameOutline, contentDescription = strings.assistantRenameDescription, tint = AppColors.textMuted, modifier = Modifier.size(18.dp)) }
        }
        if (canDelete) {
            Box(
                modifier = Modifier.size(34.dp).clip(RoundedCornerShape(9.dp)).clickableNoRipple(onDelete),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.DeleteOutline, contentDescription = strings.actionDelete, tint = AppColors.coral, modifier = Modifier.size(18.dp)) }
        }
    }
}
