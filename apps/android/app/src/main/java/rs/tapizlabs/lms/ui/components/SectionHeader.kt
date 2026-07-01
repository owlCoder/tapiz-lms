package rs.tapizlabs.lms.ui.components

import rs.tapizlabs.lms.ui.theme.AppColors
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex

/** Section title with a small tinted icon chip on the left, for visual rhythm. */
@Composable
fun SectionHeader(
    title: String,
    icon: ImageVector,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(modifier = modifier, verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier.size(30.dp).clip(RoundedCornerShape(9.dp)).background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
        }
        Spacer(Modifier.width(10.dp))
        Text(title, style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
        if (trailing != null) {
            Spacer(Modifier.width(10.dp))
            trailing()
        }
    }
}

/**
 * Consistent page heading with a restrained eyebrow-style subtitle. An optional
 * [trailing] slot (e.g. a help "?" button) sits at the top-right, vertically
 * centred against the title block.
 */
@Composable
fun PageHeader(
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(modifier = modifier, verticalAlignment = Alignment.CenterVertically) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                title,
                style = MaterialTheme.typography.headlineLarge,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
            )
            Text(
                subtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
        }
        if (trailing != null) {
            Spacer(Modifier.width(12.dp))
            trailing()
        }
    }
}

/**
 * Fixed blurred header for root tab pages. It intentionally has no back action.
 * Pass [hazeState] (the same one the page's scroll list is tagged with via
 * `hazeSource`) so the header frost-blurs the content scrolling underneath; when
 * null it falls back to `LocalChromeHazeState`, then to a solid gradient scrim.
 * The scrim is a little taller than the title block so the blur fades out with a
 * bottom gap rather than cutting hard at the first row of content.
 */
// +2dp over the old 68 so a two-line subtitle isn't clipped on denser screens
// (e.g. 392dpi). The dashboard uses its own AppTopBar, so it's unaffected.
private val StickyPageHeaderBodyHeight = 70.dp

@Composable
internal fun stickyPageHeaderHeight() =
    WindowInsets.statusBars.asPaddingValues().calculateTopPadding() + StickyPageHeaderBodyHeight

@Composable
internal fun stickyPageHeaderContentTopPadding() = stickyPageHeaderHeight() + 16.dp

@Composable
fun StickyPageHeader(
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null,
    hazeState: dev.chrisbanes.haze.HazeState? = null,
) {
    val headerHeight = stickyPageHeaderHeight()
    Box(modifier = modifier.fillMaxWidth().height(headerHeight)) {
        TopBarScrim(modifier = Modifier.fillMaxWidth(), height = headerHeight, hazeState = hazeState)
        PageHeader(
            title = title,
            subtitle = subtitle,
            trailing = trailing,
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 8.dp)
                .zIndex(2f),
        )
    }
}
