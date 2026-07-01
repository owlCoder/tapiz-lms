package rs.tapizlabs.lms.ui.components

import rs.tapizlabs.lms.ui.theme.AppColors
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.HazeTint
import dev.chrisbanes.haze.hazeEffect

val LocalChromeHazeState = staticCompositionLocalOf<HazeState?> { null }

/**
 * A soft top scrim that sits behind an overlaid [AppTopBar]: a solid canvas band
 * covering the status bar + header row, fading to transparent below it so list
 * content scrolling up reads as sliding *under* a frosted header rather than
 * bleeding through it. The top ~70% stays opaque (the header footprint) so titles
 * and the back arrow never collide with scrolled content. Cheap and device-safe
 * (no RenderEffect/haze — `Modifier.blur` does not render on this device).
 */
@Composable
fun TopBarScrim(
    modifier: Modifier = Modifier,
    height: androidx.compose.ui.unit.Dp = 100.dp,
    hazeState: HazeState? = null,
) {
    val isDark = AppColors.isDark
    val frost = AppColors.surfaceSolid
    val frostTintAlpha = if (isDark) 0.24f else 0.30f
    val frostBaseAlpha = if (isDark) 0.80f else 0.84f
    val resolvedHazeState = hazeState ?: LocalChromeHazeState.current
    val chrome = if (resolvedHazeState != null) {
        Modifier.hazeEffect(resolvedHazeState) {
            blurEnabled = true
            backgroundColor = frost.copy(alpha = frostBaseAlpha)
            // Strong enough that text/cards passing underneath lose all readable
            // detail, while the low tint preserves the existing header look.
            blurRadius = if (isDark) 56.dp else 40.dp
            noiseFactor = 0.02f
            tints = listOf(HazeTint(frost.copy(alpha = frostTintAlpha)))
            fallbackTint = HazeTint(frost.copy(alpha = 0.88f))
        }
    } else {
        Modifier.background(
            Brush.verticalGradient(
                0f to frost,
                0.72f to frost,
                0.86f to frost.copy(alpha = 0.96f),
                1f to frost.copy(alpha = 0f),
            ),
        )
    }
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(height)
            // Haze only samples sources below the effect's render layer.
            .zIndex(1f)
            .then(chrome),
    )
}

/** Round glass icon button with a soft edge highlight (back / notifications / delete). */
@Composable
fun CircleIconButton(
    icon: ImageVector,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    tint: Color = AppColors.textPrimary,
    badgeCount: Int? = null,
    contentDescription: String? = null,
) {
    Box(modifier = modifier.size(42.dp), contentAlignment = Alignment.Center) {
        Box(
            modifier = Modifier
                .size(42.dp)
                .pressScale()
                .shadow(elevation = 2.dp, shape = CircleShape, spotColor = AppColors.shadow, ambientColor = AppColors.shadow)
                .clip(CircleShape)
                .background(AppColors.surfaceSolid)
                .border(1.dp, AppColors.stroke, CircleShape)
                .clickableNoRipple(onClick),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = contentDescription, tint = tint)
        }
        if (badgeCount != null && badgeCount > 0) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .offset(x = 4.dp, y = (-4).dp)
                    .size(17.dp)
                    .clip(CircleShape)
                    .background(AppColors.coral),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    if (badgeCount > 9) "9+" else badgeCount.toString(),
                    color = Color.White,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                )
            }
        }
    }
}

/** Circular avatar showing the user's initials over the brand colour. */
@Composable
fun InitialsAvatar(
    name: String,
    onClick: (() -> Unit)? = null,
    size: androidx.compose.ui.unit.Dp = 42.dp,
    modifier: Modifier = Modifier,
) {
    val initials = name.split(" ", ".", "@")
        .filter { it.isNotBlank() }
        .mapNotNull { it.firstOrNull()?.uppercaseChar() }
        .take(2)
        .joinToString("")
        .ifBlank { "?" }

    Box(
        modifier = modifier
            .size(size)
            .pressScale()
            .clip(CircleShape)
            .background(
                androidx.compose.ui.graphics.Brush.linearGradient(
                    listOf(AppColors.primaryBright, AppColors.primary)
                )
            )
            .border(1.dp, Color.White.copy(alpha = 0.22f), CircleShape)
            .then(if (onClick != null) Modifier.clickableNoRipple(onClick) else Modifier),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            initials,
            color = AppColors.onPrimary,
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
        )
    }
}

/**
 * Standard top bar. Optional circular back button on the left, optional title in
 * the middle, and (when [userName] is given) a notifications bell + initials
 * avatar on the right.
 *
 * [insetTop] applies status-bar padding so an *overlaid* bar (drawn in a Box over
 * the content, not as a `LazyColumn` item) clears the system clock. In-list bars
 * leave it off because their list `contentPadding` already reserves that space.
 */
@Composable
fun AppTopBar(
    modifier: Modifier = Modifier,
    onBack: (() -> Unit)? = null,
    title: String? = null,
    subtitle: String? = null,
    userName: String? = null,
    notificationCount: Int = 0,
    insetTop: Boolean = false,
    onSearch: (() -> Unit)? = null,
    onNotifications: (() -> Unit)? = null,
    onAvatar: (() -> Unit)? = null,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .then(if (insetTop) Modifier.statusBarsPadding() else Modifier)
            .zIndex(2f)
            .heightIn(min = 48.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (onBack != null) {
            CircleIconButton(Icons.Outlined.ChevronLeft, onBack, contentDescription = "Nazad")
        }
        if (title != null) {
            Spacer(Modifier.size(12.dp))
            androidx.compose.foundation.layout.Column(Modifier.weight(1f)) {
                Text(
                    title,
                    style = MaterialTheme.typography.titleLarge.copy(
                        // Keep descenders (g, p, j) from being clipped on this
                        // single-line title: don't trim the last line's bottom.
                        lineHeightStyle = LineHeightStyle(
                            alignment = LineHeightStyle.Alignment.Center,
                            trim = LineHeightStyle.Trim.None,
                        ),
                    ),
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.Bold,
                    // Single line; ellipsize long subject names instead of clipping.
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (!subtitle.isNullOrBlank()) {
                    Text(
                        subtitle,
                        style = MaterialTheme.typography.labelMedium,
                        color = AppColors.textMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        } else {
            Spacer(Modifier.weight(1f))
        }
        if (userName != null) {
            if (onSearch != null) {
                CircleIconButton(Icons.Outlined.Search, onSearch, contentDescription = "Pretraga")
                Spacer(Modifier.size(10.dp))
            }
            if (onNotifications != null) {
                CircleIconButton(
                    Icons.Outlined.Notifications,
                    onNotifications,
                    badgeCount = notificationCount,
                    contentDescription = "Obaveštenja",
                )
                Spacer(Modifier.size(10.dp))
            }
            InitialsAvatar(name = userName, onClick = onAvatar)
        }
    }
}
