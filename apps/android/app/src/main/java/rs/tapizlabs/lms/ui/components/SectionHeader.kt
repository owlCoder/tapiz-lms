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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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
 * Consistent page heading, Boards-style: a compact single-line title (22sp
 * SemiBold — Boards' `titleLarge`) with no subtitle, matching the 52dp top bars
 * used across the other Tapiz Android apps. An optional [trailing] slot (e.g. a
 * help "?" button) sits at the right, vertically centred. Always single-line
 * (ellipsized) — the sticky variant's scrim is only tall enough for one line,
 * so a wrapped second line would render over transparent canvas and collide
 * with the scrolling content underneath.
 */
@Composable
fun PageHeader(
    title: String,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(modifier = modifier, verticalAlignment = Alignment.CenterVertically) {
        Text(
            title,
            style = MaterialTheme.typography.titleLarge.copy(
                fontSize = 22.sp,
                lineHeight = 28.sp,
            ),
            color = AppColors.textPrimary,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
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
// Boards top bars are 52dp (`expandedHeight = 52.dp`); single-line title, no
// subtitle. The dashboard uses its own AppTopBar, so it's unaffected.
private val StickyPageHeaderBodyHeight = 52.dp

@Composable
internal fun stickyPageHeaderHeight() =
    WindowInsets.statusBars.asPaddingValues().calculateTopPadding() + StickyPageHeaderBodyHeight

// Must match TopBarScrim's own fadeTail: these tab pages don't tag their list
// with a hazeSource, so the fade band has no blur behind it — content has to
// start after the *whole* scrim (opaque + fade), not partway through the
// fade, or list rows scroll up showing through the not-yet-transparent tail.
private val StickyPageHeaderFadeTail = 32.dp

@Composable
internal fun stickyPageHeaderContentTopPadding() = stickyPageHeaderHeight() + StickyPageHeaderFadeTail

@Composable
fun StickyPageHeader(
    title: String,
    modifier: Modifier = Modifier,
    trailing: (@Composable () -> Unit)? = null,
    hazeState: dev.chrisbanes.haze.HazeState? = null,
) {
    val headerHeight = stickyPageHeaderHeight()
    Box(modifier = modifier.fillMaxWidth().height(headerHeight)) {
        // TopBarScrim appends its own fade-to-transparent tail after `height`,
        // so the opaque footprint here fully covers the header's own box.
        TopBarScrim(modifier = Modifier.fillMaxWidth(), height = headerHeight, hazeState = hazeState)
        PageHeader(
            title = title,
            trailing = trailing,
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .height(StickyPageHeaderBodyHeight)
                .padding(horizontal = 20.dp)
                .zIndex(2f),
        )
    }
}
