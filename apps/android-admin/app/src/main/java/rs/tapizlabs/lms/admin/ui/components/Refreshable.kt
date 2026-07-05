package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.pulltorefresh.PullToRefreshDefaults
import androidx.compose.material3.pulltorefresh.rememberPullToRefreshState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import rs.tapizlabs.lms.admin.ui.theme.AppColors

/**
 * Wraps scrollable content with pull-to-refresh using the brand-coloured
 * indicator. Pass the screen's [refreshing] flag and an [onRefresh] callback.
 * Never pass the screen's `loading`/skeleton flag here — refreshing must never
 * show the skeleton, only this spinner over existing content. Mirrors Tapiz
 * LMS's `Refreshable`.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Refreshable(
    refreshing: Boolean,
    onRefresh: () -> Unit,
    modifier: Modifier = Modifier.fillMaxSize(),
    content: @Composable () -> Unit,
) {
    val pullState = rememberPullToRefreshState()
    PullToRefreshBox(
        isRefreshing = refreshing,
        onRefresh = onRefresh,
        state = pullState,
        modifier = modifier,
        indicator = {
            PullToRefreshDefaults.Indicator(
                state = pullState,
                isRefreshing = refreshing,
                containerColor = AppColors.card,
                color = AppColors.hero,
                modifier = Modifier.align(Alignment.TopCenter),
            )
        },
        content = { content() },
    )
}
