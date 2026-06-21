package site.tapiz.student.ui.news

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.data.model.NewsPost
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.Refreshable
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.theme.AppColors

@Composable
fun NewsScreen(
    onBack: () -> Unit,
    vm: NewsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = "Novosti") }

        state.error?.let { item { ErrorBanner(it) } }

        when {
            state.loading -> item { SkeletonList(count = 4) }
            state.items.isEmpty() && state.error == null -> item {
                EmptyState("Nema novosti", "Ovde će se pojaviti vesti i obaveštenja Tapiz platforme.")
            }
            else -> items(state.items, key = { it.id }) { post ->
                NewsCard(post, expanded = true)
            }
        }
    }
    }
}

/**
 * One news entry. When [expanded] the summary + content show in full; otherwise
 * just the title + summary (used in the Home preview).
 */
@Composable
fun NewsCard(post: NewsPost, expanded: Boolean = false, onClick: (() -> Unit)? = null) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Column {
            Row {
                StatusChip(post.type.newsLabel(), post.type.newsTone())
                Spacer(Modifier.weight(1f))
                newsDate(post)?.let {
                    Text(it, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
                }
            }
            Spacer(Modifier.height(8.dp))
            Text(
                post.title,
                style = MaterialTheme.typography.titleMedium,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
                maxLines = if (expanded) Int.MAX_VALUE else 2,
            )
            if (post.summary.isNotBlank()) {
                Spacer(Modifier.height(4.dp))
                Text(
                    post.summary,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                    maxLines = if (expanded) Int.MAX_VALUE else 2,
                )
            }
            if (expanded && post.contentMarkdown.isNotBlank() && post.contentMarkdown != post.summary) {
                Spacer(Modifier.height(8.dp))
                Text(
                    post.contentMarkdown,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                )
            }
        }
    }
}

private fun String.newsLabel(): String = when (this) {
    "maintenance" -> "Održavanje"
    "info" -> "Info"
    else -> "Vest"
}

private fun String.newsTone(): ChipTone = when (this) {
    "maintenance" -> ChipTone.Danger
    "info" -> ChipTone.Info
    else -> ChipTone.Success
}

/** Prefer publishedAt, fall back to createdAt; render as `dd.MM.yyyy.`. */
private fun newsDate(post: NewsPost): String? {
    val iso = post.publishedAt ?: post.createdAt ?: return null
    val parts = iso.take(10).split("-")
    return if (parts.size == 3) "${parts[2]}.${parts[1]}.${parts[0]}." else iso.take(10)
}
