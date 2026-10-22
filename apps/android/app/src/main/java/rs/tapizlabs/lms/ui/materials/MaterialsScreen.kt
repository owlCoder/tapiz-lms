package rs.tapizlabs.lms.ui.materials

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.MaterialAttachment
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun MaterialsScreen(subjectId: Int, onBack: () -> Unit, vm: MaterialsViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    LaunchedEffect(subjectId) { vm.bind(subjectId) }
    var editor by rememberSaveable { mutableStateOf(false) }
    var id by rememberSaveable { mutableStateOf<Int?>(null) }
    var title by rememberSaveable { mutableStateOf("") }
    var description by rememberSaveable { mutableStateOf("") }
    var originalDescription by rememberSaveable { mutableStateOf("") }
    var folder by rememberSaveable { mutableStateOf("") }
    var delete by remember { mutableStateOf(false) }
    var deleteAttachment by remember { mutableStateOf<MaterialAttachment?>(null) }
    var seenMutation by rememberSaveable { mutableIntStateOf(state.changed) }
    LaunchedEffect(state.changed) { if (state.changed > seenMutation) { editor = false; delete = false; deleteAttachment = null }; seenMutation = state.changed }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { it?.let(vm::upload) }
    fun edit(new: Boolean) { val material = if (new) null else state.detail; id = material?.id; title = material?.title.orEmpty(); originalDescription = material?.description.orEmpty(); description = rs.tapizlabs.lms.ui.posts.plainPostContent(originalDescription); folder = material?.folder.orEmpty(); editor = true }
    GradientBackground { Box(Modifier.fillMaxSize()) {
        LazyColumn(Modifier.fillMaxSize().systemBarsPadding().testTag("materials-list"), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            item { StatusStylePageHeaderRow(title = s.subjectTabMaterials, onBack = onBack, trailing = { CircleIconButton(Icons.Outlined.Refresh, { vm.load() }, contentDescription = s.learning.refresh) }) }
            state.error?.let { item { ErrorBanner(it); GlassGhostButton(s.actionRetry, { vm.load() }) } }
            if (state.manager) item { GlassButton(s.materials.create, { vm.close(); edit(true) }, icon = Icons.Outlined.Add) }
            if (state.loading) item { SkeletonList(3) }
            else {
                if (state.materials.isEmpty()) item { EmptyState(s.subjectsEmptyMaterialsTitle, s.subjectsEmptyMaterialsSubtitle, Icons.Outlined.Description) }
                items(state.materials, key = { it.id }) { material ->
                    NavigationCard(material.title, listOf(material.folder, s.materials.fileCount(material.attachments.size)).filter { it.isNotBlank() }.joinToString(" · "), { vm.open(material.id) }, modifier = Modifier.testTag("material-row:${material.id}"))
                }
                if (state.page < state.totalPages) item { LoadMoreButton(state.loadingMore, { vm.load(true) }) }
            }
        }
        SheetOverlay(state.selectedId != null, state.detail?.title ?: s.subjectTabMaterials, vm::close, icon = Icons.Outlined.Description) {
            LazyColumn(Modifier.weight(1f).testTag("material-detail-list"), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                state.error?.let { item("error") { ErrorBanner(it) } }
                state.detailError?.let { item("detail-error") { ErrorBanner(it); GlassGhostButton(s.actionRetry, vm::refreshDetail, icon = Icons.Outlined.Refresh) } }
                if (state.detailLoading) item("loading") { SkeletonList(2) }
                else state.detail?.let { material ->
                    if (material.folder.isNotBlank()) item("folder") { MetadataRow(Icons.Outlined.Folder, material.folder) }
                    if (!material.description.isNullOrBlank()) item("description") { HtmlText(material.description) }
                    items(material.attachments, key = { "file:${it.id}" }) { file -> ContentCard {
                        GlassGhostButton(file.fileName, { vm.download(file) }, enabled = !state.busy && state.openingAttachment == null, icon = Icons.Outlined.Download, modifier = Modifier.testTag("material-download:${file.id}"))
                        if (state.manager) GlassDangerButton(s.actionDelete, { deleteAttachment = file }, enabled = !state.busy, icon = Icons.Outlined.Delete, modifier = Modifier.testTag("material-delete-attachment:${file.id}"))
                    } }
                    if (state.manager) item("actions") {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(s.materials.uploadHint, color = AppColors.textMuted)
                            GlassButton(s.materials.upload, { picker.launch(arrayOf("*/*")) }, enabled = !state.busy, loading = state.busy, icon = Icons.Outlined.UploadFile)
                            GlassGhostButton(s.actionEdit, { edit(false) }, enabled = !state.busy, icon = Icons.Outlined.Edit, modifier = Modifier.testTag("material-edit"))
                            GlassDangerButton(s.actionDelete, { delete = true }, enabled = !state.busy, icon = Icons.Outlined.Delete, modifier = Modifier.testTag("material-delete"))
                        }
                    }
                }
            }
        }
        SheetOverlay(editor, if (id == null) s.materials.create else s.actionEdit, { if (!state.busy) editor = false }) {
            Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).imePadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                state.error?.let { ErrorBanner(it) }
                GlassTextField(title, { title = it }, s.materials.title)
                GlassTextField(description, { description = it }, s.materials.description, singleLine = false)
                GlassTextField(folder, { folder = it }, s.materials.folder)
                GlassButton(s.actionSave, { vm.save(id, title, if (description == rs.tapizlabs.lms.ui.posts.plainPostContent(originalDescription)) originalDescription else plainTextAsHtml(description), folder) }, enabled = title.isNotBlank() && title.length <= 300 && !state.busy, loading = state.busy)
            }
        }
        DestructiveConfirmationOverlay(delete || deleteAttachment != null, s.actionDelete, deleteAttachment?.fileName ?: state.detail?.title.orEmpty(), s.actionDelete,
            loading = state.busy, onConfirm = { if (delete) vm.delete() else deleteAttachment?.let(vm::deleteAttachment) }, onDismiss = { if (!state.busy) { delete = false; deleteAttachment = null } })
    } }
}
