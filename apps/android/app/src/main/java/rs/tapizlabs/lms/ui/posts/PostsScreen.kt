package rs.tapizlabs.lms.ui.posts

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.testTag
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.personalization.ExperienceToggle
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

internal fun plainPostContent(content: String): String =
    if (Regex("<[a-zA-Z!/][^>]*>").containsMatchIn(content))
        android.text.Html.fromHtml(content, android.text.Html.FROM_HTML_MODE_LEGACY).toString().trim()
    else content

@Composable
fun PostsScreen(subjectId: Int, onBack: () -> Unit, vm: PostsViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val s = LocalStrings.current
    val copy = s.posts
    LaunchedEffect(subjectId) { vm.bind(subjectId) }
    var editor by rememberSaveable { mutableStateOf(false) }
    var editingId by rememberSaveable { mutableStateOf<Int?>(null) }
    var title by rememberSaveable { mutableStateOf("") }
    var content by rememberSaveable { mutableStateOf("") }
    var original by rememberSaveable { mutableStateOf("") }
    var published by rememberSaveable { mutableStateOf(true) }
    var deleting by remember { mutableStateOf(false) }
    var seenMutation by rememberSaveable { mutableIntStateOf(state.changed) }
    LaunchedEffect(state.changed) { if (state.changed > seenMutation) { editor = false; deleting = false }; seenMutation = state.changed }
    fun edit() {
        val detail = state.detail
        editingId = detail?.id
        title = detail?.title.orEmpty()
        original = detail?.content.orEmpty()
        content = plainPostContent(original)
        published = detail?.isPublished ?: true
        editor = true
    }
    Box(Modifier.fillMaxSize().systemBarsPadding()) {
        LazyColumn(modifier = Modifier.testTag("posts-list"), contentPadding = PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            item("header") { StatusStylePageHeaderRow(title = s.subjectTabPosts, onBack = onBack) }
            if (state.manager) item("new") { GlassButton(copy.create, { vm.close(); edit() }, icon = Icons.Outlined.Add) }
            state.error?.let { message -> item("error") { ErrorBanner(message); GlassGhostButton(s.actionRetry, { vm.load() }, icon = Icons.Outlined.Refresh) } }
            if (state.loading) item { SkeletonList(3) }
            else if (state.posts.isEmpty()) item { EmptyState(s.subjectsEmptyPostsTitle, s.subjectsEmptyPostsSubtitle, Icons.Outlined.Campaign) }
            items(state.posts, key = { it.id }) { post ->
                GlassCard(Modifier.fillMaxWidth(), onClick = { vm.open(post.id) }) {
                    Column(verticalArrangement = Arrangement.spacedBy(9.dp)) {
                        Text(post.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                        Text(post.contentPreview, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        Text(DateFormat.dateTime(post.publishAt ?: post.createdAt), style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
                        if (state.manager) Text(if (post.isPublished) copy.published else copy.draft, color = AppColors.textSecondary)
                        Text(copy.open, style = MaterialTheme.typography.labelLarge, color = AppColors.link)
                    }
                }
            }
            if (state.page < state.totalPages) item { LoadMoreButton(loading = state.loadingMore, onClick = { vm.load(true) }) }
        }
        SheetOverlay(state.detail != null || state.detailLoading, state.detail?.title.orEmpty().ifBlank { s.subjectTabPosts }, onDismiss = vm::close, icon = Icons.Outlined.Campaign) {
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                state.error?.let { ErrorBanner(it) }
                if (state.detailLoading) SkeletonList(2)
                state.detail?.let { detail ->
                    HtmlText(detail.content)
                    detail.poll?.let { poll ->
                        val closed = poll.closesAt?.let { !DateFormat.isFuture(it) } == true
                        poll.options.forEach { option ->
                            GlassGhostButton("${if (option.id == poll.myVote) "✓ " else ""}${option.label} · ${option.voteCount}", { vm.vote(option.id) },
                                enabled = !state.manager && !state.busy && !closed, icon = Icons.Outlined.Poll)
                        }
                    }
                    detail.attachments.forEach { attachment ->
                        GlassGhostButton(attachment.fileName, { vm.attachment(attachment.id) }, icon = Icons.Outlined.AttachFile)
                    }
                    if (state.manager) {
                        GlassButton(s.actionEdit, { edit() }, icon = Icons.Outlined.Edit, enabled = !state.busy)
                        GlassGhostButton(if (detail.isPublished) copy.unpublish else copy.publish, { vm.publish(detail) }, enabled = !state.busy, icon = Icons.Outlined.Campaign)
                        GlassGhostButton(if (detail.pinnedAt == null) copy.pin else copy.unpin, { vm.pin(detail) }, enabled = !state.busy, icon = Icons.Outlined.PushPin)
                        GlassDangerButton(s.actionDelete, { deleting = true }, enabled = !state.busy, icon = Icons.Outlined.Delete)
                    }
                }
            }
        }
        SheetOverlay(editor, if (editingId == null) copy.create else s.actionEdit, onDismiss = { if (!state.busy) editor = false }, icon = Icons.Outlined.Edit) {
            Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).imePadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                GlassTextField(title, { title = it }, copy.title)
                GlassTextField(content, { content = it }, copy.content, singleLine = false)
                ExperienceToggle(copy.publish, "", published, { published = it })
                state.error?.let { ErrorBanner(it) }
                GlassButton(s.actionSave, {
                    // Preserve existing rich content when only changing the title or visibility.
                    val body = if (content == plainPostContent(original)) original else plainTextAsHtml(content)
                    vm.save(editingId, title, body, published)
                }, enabled = title.isNotBlank() && title.length <= 300 && content.isNotBlank() && !state.busy, loading = state.busy)
            }
        }
        DestructiveConfirmationOverlay(deleting, s.actionDelete, state.detail?.title.orEmpty(), s.actionDelete,
            onConfirm = { state.detail?.let(vm::delete) }, onDismiss = { if (!state.busy) deleting = false })
    }
}
