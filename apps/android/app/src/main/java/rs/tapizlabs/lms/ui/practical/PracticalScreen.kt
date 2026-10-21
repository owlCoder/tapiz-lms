package rs.tapizlabs.lms.ui.practical

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.uploadLimitMb
import rs.tapizlabs.lms.data.model.PracticalFile
import rs.tapizlabs.lms.data.model.PracticalSubmission
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun PracticalScreen(subjectId: Int, onBack: () -> Unit, vm: PracticalViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val copy = s.practical
    LaunchedEffect(subjectId) { vm.bind(subjectId) }
    var gradingId by rememberSaveable { mutableStateOf<Int?>(null) }
    val grading = state.submissions.firstOrNull { it.id == gradingId }
    var deleting by remember { mutableStateOf<PracticalFile?>(null) }
    var score by rememberSaveable { mutableStateOf("") }
    var comment by rememberSaveable { mutableStateOf("") }
    var seenMutation by rememberSaveable { mutableIntStateOf(state.changed) }
    LaunchedEffect(state.changed) { if (state.changed > seenMutation) { gradingId = null; deleting = null }; seenMutation = state.changed }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri -> uri?.let(vm::submit) }
    GradientBackground {
        Box(Modifier.fillMaxSize()) {
            LazyColumn(Modifier.fillMaxSize().systemBarsPadding(), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                item { StatusStylePageHeaderRow(title = copy.title, subtitle = copy.hint, onBack = onBack) }
                state.error?.let { item { ErrorBanner(it); GlassGhostButton(s.actionRetry, vm::load) } }
                if (state.loading) item { SkeletonList(3) }
                else {
                    if (state.activities.isEmpty()) item { EmptyState(copy.empty, copy.hint, Icons.Outlined.UploadFile) }
                    items(state.activities, key = { it.id }) { activity -> GlassCard(onClick = { vm.open(activity.id) }) {
                        Text(activity.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                        activity.uploadsCloseAt?.let { Text("${copy.closes}: ${DateFormat.dateTime(it)}", color = AppColors.textSecondary) }
                    } }
                }
            }
            SheetOverlay(state.activity != null || state.detailLoading, state.activity?.title ?: copy.title, vm::close) {
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).imePadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    state.error?.let { ErrorBanner(it) }
                    if (state.detailLoading) SkeletonList(2)
                    else state.activity?.let { activity ->
                        HtmlText(activity.description)
                        activity.uploadsOpenAt?.let { Text("${copy.opens}: ${DateFormat.dateTime(it)}", color = AppColors.textSecondary) }
                        activity.uploadsCloseAt?.let { Text("${copy.closes}: ${DateFormat.dateTime(it)}", color = AppColors.textSecondary) }
                        Text("${copy.fileLimit}: ${activity.uploadLimitMb} MB", color = AppColors.textMuted)
                        if (activity.allowedMimeTypes.isNotEmpty()) Text(activity.allowedMimeTypes.joinToString(), color = AppColors.textMuted)
                        activity.attachments.forEach { file -> GlassGhostButton(file.fileName, { vm.download(file, false) }, icon = Icons.Outlined.Download) }
                        if (state.manager) {
                            SectionHeader(copy.submissions, Icons.Outlined.Groups)
                            if (state.submissions.isEmpty()) EmptyState(copy.noSubmission, icon = Icons.Outlined.UploadFile)
                            state.submissions.forEach { submission -> GlassCard {
                                Text("${submission.studentName} · ${submission.indexNumber}", color = AppColors.textPrimary)
                                Text("${copy.score}: ${submission.score ?: "—"}", color = AppColors.textSecondary)
                                submission.comment?.let { Text(it, color = AppColors.textSecondary) }
                                submission.files.forEach { file -> GlassGhostButton(file.fileName, { vm.download(file, true) }, icon = Icons.Outlined.Download) }
                                GlassButton(s.actionEdit, { gradingId = submission.id; score = submission.score?.toString().orEmpty(); comment = submission.comment.orEmpty() }, enabled = !state.busy)
                            } }
                        } else {
                            val open = (activity.uploadsOpenAt?.let { !DateFormat.isFuture(it) } ?: true) && (activity.uploadsCloseAt?.let { DateFormat.isFuture(it) } ?: true)
                            if (!open) Text(copy.unavailable, color = AppColors.textMuted)
                            GlassButton(copy.upload, { picker.launch(activity.allowedMimeTypes.takeIf { it.isNotEmpty() }?.toTypedArray() ?: arrayOf("*/*")) }, enabled = open && !state.busy, loading = state.busy, icon = Icons.Outlined.UploadFile)
                            SectionHeader(copy.files, Icons.Outlined.Description)
                            val submission = state.mine
                            if (submission == null || submission.files.isEmpty()) EmptyState(copy.noSubmission, icon = Icons.Outlined.UploadFile)
                            submission?.let {
                                Text("${copy.score}: ${it.score ?: "—"}", color = AppColors.textPrimary)
                                it.comment?.let { text -> Text(text, color = AppColors.textSecondary) }
                                it.files.forEach { file -> GlassCard {
                                    GlassGhostButton(file.fileName, { vm.download(file, true) }, icon = Icons.Outlined.Download)
                                    GlassGhostButton(s.actionDelete, { deleting = file }, enabled = open && !state.busy, icon = Icons.Outlined.Delete)
                                } }
                            }
                        }
                    }
                }
            }
            SheetOverlay(grading != null, copy.score, { if (!state.busy) gradingId = null }) {
                Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).imePadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    state.error?.let { ErrorBanner(it) }
                    GlassTextField(score, { score = it }, copy.score, keyboardType = KeyboardType.Decimal)
                    GlassTextField(comment, { comment = it }, copy.comment)
                    val number = score.replace(',', '.').toDoubleOrNull()
                    GlassButton(s.actionSave, { grading?.let { vm.grade(it, number, comment) } }, enabled = (score.isBlank() || number?.let { it.isFinite() && it >= 0 } == true) && !state.busy, loading = state.busy)
                }
            }
            ConfirmActionOverlay(deleting != null, s.actionDelete, deleting?.fileName.orEmpty(), s.actionDelete, onConfirm = { deleting?.let(vm::delete) }, onDismiss = { if (!state.busy) deleting = null }, loading = state.busy)
        }
    }
}
