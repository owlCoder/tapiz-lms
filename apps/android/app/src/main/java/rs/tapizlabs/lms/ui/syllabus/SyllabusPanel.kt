package rs.tapizlabs.lms.ui.syllabus

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.gating.*
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
fun SyllabusPanel(subjectId: Int?, onBack: (() -> Unit)?, vm: SyllabusViewModel = hiltViewModel(key = "syllabus:$subjectId")) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val copy = s.learning
    var upsell by remember { mutableStateOf(false) }
    LaunchedEffect(subjectId) { vm.bind(subjectId) }
    val modifier = if (onBack != null) Modifier.fillMaxSize().systemBarsPadding() else Modifier.fillMaxWidth().heightIn(max = 640.dp)
    Box(Modifier.fillMaxWidth()) {
        LazyColumn(modifier.testTag("syllabus-list"), contentPadding = PaddingValues(horizontal = if (onBack != null) 20.dp else 0.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            if (onBack != null) item("header") {
                StatusStylePageHeaderRow(title = copy.syllabus, subtitle = copy.syllabusHint, onBack = onBack, trailing = {
                    CircleIconButton(Icons.Outlined.Refresh, vm::refresh, contentDescription = copy.refresh)
                })
            }
            if (subjectId == null && state.subjects.isNotEmpty()) item("picker") {
                GlassDropdown(state.subjects, state.subjects.find { it.id == state.subjectId }, { vm.select(it.id) }, { it.name }, s.navSubjectsTitle, modifier = Modifier.testTag("syllabus-subject-picker"))
            }
            state.error?.let { item("error") { ErrorBanner(it); GlassGhostButton(s.actionRetry, vm::refresh, icon = Icons.Outlined.Refresh) } }
            if (state.loading) item("loading") { SkeletonList(3) }
            else {
                if (state.weeks.isEmpty() && state.error == null) item("empty") { EmptyState(copy.noSyllabus, copy.syllabusHint, Icons.AutoMirrored.Outlined.MenuBook) }
                if (state.materialsLoading) item("materials-loading") { MetadataRow(Icons.Outlined.Schedule, copy.loadingMaterials) }
                if (state.materialsLocked) item("materials-locked") {
                    LockedPanel(s.materialsLockedTitle, s.materialsLockedSubtitle, onUpsell = { upsell = true })
                }
                state.materialsError?.let { item("materials-error") {
                    ErrorBanner(it)
                    GlassGhostButton(copy.retryMaterials, vm::retryMaterials, icon = Icons.Outlined.Refresh, modifier = Modifier.testTag("syllabus-materials-retry"))
                } }
                items(state.weeks, key = { it.id }) { week ->
                    ContentCard(modifier = Modifier.testTag("syllabus-week:${week.id}")) {
                        MetadataRow(Icons.AutoMirrored.Outlined.MenuBook, copy.week(week.weekNumber))
                        Text(week.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                        if (week.description.isNotBlank()) HtmlText(week.description)
                        week.materialIds.distinct().mapNotNull(state.materials::get).forEach { material ->
                            GlassGhostButton(material.title, { vm.open(material.id) }, icon = Icons.Outlined.Description, modifier = Modifier.fillMaxWidth().testTag("syllabus-material:${week.id}:${material.id}"))
                        }
                    }
                }
            }
            item("bottom") { Spacer(Modifier.height(24.dp)) }
        }
        UpsellSheet(if (upsell) "materials" else null, onDismiss = { upsell = false })
        SheetOverlay(state.detail != null, state.detail?.title ?: s.subjectTabMaterials, vm::close, icon = Icons.Outlined.Description) {
            LazyColumn(Modifier.weight(1f).testTag("syllabus-material-detail"), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                state.attachmentError?.let { item("error") { ErrorBanner(it) } }
                state.detail?.let { material ->
                    if (material.folder.isNotBlank()) item("folder") { MetadataRow(Icons.Outlined.Folder, material.folder) }
                    if (!material.description.isNullOrBlank()) item("description") { HtmlText(material.description) }
                    if (material.attachments.isEmpty()) item("no-files") { Text(copy.noAttachments, color = AppColors.textMuted) }
                    items(material.attachments, key = { it.id }) { file ->
                        ContentCard {
                            Text(file.fileName, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary)
                            GlassGhostButton(copy.openAttachment, { vm.download(file.id) }, icon = Icons.Outlined.Download,
                                enabled = state.openingAttachment == null,
                                modifier = Modifier.testTag("syllabus-download:${file.id}"))
                        }
                    }
                }
            }
        }
    }
}
