package rs.tapizlms.app.ui.assistant.subjects

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Description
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
import rs.tapizlms.app.data.model.DocumentFolderNode
import rs.tapizlms.app.data.model.DocumentNode
import rs.tapizlms.app.data.model.DocumentTreeSide
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.SectionHeader
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Read-only shared-documents browser for a subject. The backend returns a flat
 * folder/document list per side (`mine` / `shared`); this overlay assembles a
 * collapsible tree (folders → nested folders → document leaves). Documents are
 * Tiptap rich-text docs edited on the web, so there is no file to download here —
 * the mobile view is a structured listing only.
 */
@Composable
fun DocumentsOverlay(
    visible: Boolean,
    mine: DocumentTreeSide?,
    shared: DocumentTreeSide?,
    onDismiss: () -> Unit,
) {
    SheetOverlay(visible = visible, title = "Dokumenti", onDismiss = onDismiss) {
        val isEmpty = (mine == null || (mine.folders.isEmpty() && mine.documents.isEmpty())) &&
            (shared == null || (shared.folders.isEmpty() && shared.documents.isEmpty()))
        if (isEmpty) {
            EmptyState(
                "Nema dokumenata",
                "Za ovaj predmet još nema deljenih dokumenata.",
                icon = Icons.Outlined.Description,
            )
            return@SheetOverlay
        }
        LazyColumn(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = androidx.compose.foundation.layout.PaddingValues(bottom = 24.dp),
        ) {
            mine?.takeIf { it.folders.isNotEmpty() || it.documents.isNotEmpty() }?.let { side ->
                item { SectionHeader("Moji dokumenti", Icons.Outlined.Folder) }
                item { DocumentTreeView(side) }
            }
            shared?.takeIf { it.folders.isNotEmpty() || it.documents.isNotEmpty() }?.let { side ->
                item { SectionHeader("Deljeno sa mnom", Icons.Outlined.Folder) }
                item { DocumentTreeView(side) }
            }
        }
    }
}

/** Renders one side of the tree (folders + documents), nested by parentId/folderId. */
@Composable
private fun DocumentTreeView(side: DocumentTreeSide) {
    val foldersByParent = remember(side) { side.folders.sortedBy { it.sortOrder }.groupBy { it.parentId } }
    val docsByFolder = remember(side) { side.documents.sortedBy { it.sortOrder }.groupBy { it.folderId } }
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            // Root-level folders, then root-level (folderId == null) documents.
            foldersByParent[null].orEmpty().forEach { folder ->
                FolderBranch(folder, foldersByParent, docsByFolder, depth = 0)
            }
            docsByFolder[null].orEmpty().forEach { doc -> DocumentLeaf(doc, depth = 0) }
        }
    }
}

@Composable
private fun FolderBranch(
    folder: DocumentFolderNode,
    foldersByParent: Map<Int?, List<DocumentFolderNode>>,
    docsByFolder: Map<Int?, List<DocumentNode>>,
    depth: Int,
) {
    var expanded by rememberSaveable(folder.id) { mutableStateOf(depth == 0) }
    val children = foldersByParent[folder.id].orEmpty()
    val docs = docsByFolder[folder.id].orEmpty()
    Column {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(10.dp))
                .clickableNoRipple { expanded = !expanded }
                .padding(start = (depth * 16).dp, top = 8.dp, bottom = 8.dp, end = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier.size(30.dp).clip(RoundedCornerShape(9.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Folder, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(17.dp)) }
            Text(
                folder.name.ifBlank { "Folder" },
                style = MaterialTheme.typography.bodyLarge,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                modifier = Modifier.padding(start = 10.dp).weight(1f),
            )
            Icon(
                if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                contentDescription = if (expanded) "Skupi" else "Proširi",
                tint = AppColors.textMuted,
                modifier = Modifier.size(20.dp),
            )
        }
        AnimatedVisibility(visible = expanded) {
            Column {
                children.forEach { child -> FolderBranch(child, foldersByParent, docsByFolder, depth + 1) }
                docs.forEach { doc -> DocumentLeaf(doc, depth + 1) }
            }
        }
    }
}

@Composable
private fun DocumentLeaf(doc: DocumentNode, depth: Int) {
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
        Text(
            doc.title.ifBlank { "Dokument" },
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
            maxLines = 1,
            modifier = Modifier.padding(start = 10.dp).weight(1f),
        )
    }
}
