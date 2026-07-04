package rs.tapizlabs.lms.ui.news

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.NewsPost
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import rs.tapizlabs.lms.ui.theme.AppColors
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource

@Composable
fun NewsScreen(
    onBack: () -> Unit,
    vm: NewsViewModel = hiltViewModel(),
) {
    val strings = LocalStrings.current
    val state by vm.state.collectAsStateWithLifecycle()
    val headerHazeState = remember { HazeState() }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
    androidx.compose.material3.Scaffold(
        containerColor = androidx.compose.ui.graphics.Color.Transparent,
        contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
        topBar = {
            FrostedTopBar(headerHazeState) {
                AppTopBar(onBack = onBack, title = strings.newsTitle, insetTop = true, modifier = Modifier.padding(horizontal = 20.dp))
            }
        },
    ) { innerPadding ->
    LazyColumn(
        modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        state.error?.let { item { ErrorBanner(it) } }

        when {
            state.loading -> item { SkeletonList(count = 4) }
            state.items.isEmpty() && state.error == null -> item {
                EmptyState(strings.newsEmptyTitle, strings.newsEmptySubtitle)
            }
            else -> items(state.items, key = { it.id }) { post ->
                Box(Modifier.animateItem()) { NewsCard(post, expanded = true) }
            }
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
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Column {
            Row {
                StatusChip(post.type.newsLabel(strings), post.type.newsTone())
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

private fun String.newsLabel(strings: Strings): String = when (this) {
    "maintenance" -> strings.newsTypeMaintenance
    "info" -> strings.newsTypeInfo
    else -> strings.newsTypeGeneric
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
