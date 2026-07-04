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
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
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
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.HazeTint
import dev.chrisbanes.haze.hazeEffect
import rs.tapizlabs.lms.ui.i18n.LocalStrings

val LocalChromeHazeState = staticCompositionLocalOf<HazeState?> { null }

/**
 * Frosted container for a Scaffold `topBar` slot: blurs the content scrolling
 * beneath it (same haze recipe as [rs.tapizlabs.lms.ui.navigation.GlassBottomBar],
 * which is proven to render) with a canvas tint so the header is never see-through.
 * No mask/fade tail — the frost ends exactly at the topBar's measured bottom edge,
 * so it can't cast a band over the content below.
 */
@Composable
fun FrostedTopBar(
    hazeState: HazeState?,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val tintAlpha = if (c.isDark) 0.52f else 0.62f
    Box(
        modifier = modifier
            .fillMaxWidth()
            .then(
                if (hazeState != null) {
                    Modifier.hazeEffect(hazeState) {
                        backgroundColor = c.canvasTop
                        blurRadius = 20.dp
                        noiseFactor = 0.035f
                        tints = listOf(HazeTint(c.canvasTop.copy(alpha = tintAlpha)))
                        fallbackTint = HazeTint(c.canvasTop.copy(alpha = 0.96f))
                    }
                } else {
                    Modifier.background(c.canvasTop)
                },
            ),
    ) { content() }
}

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
    val frost = AppColors.canvasTop
    val fadeTail = 32.dp
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(height + fadeTail)
            .zIndex(1f)
            .background(
                Brush.verticalGradient(
                    0f to frost,
                    (height / (height + fadeTail)) to frost,
                    1f to frost.copy(alpha = 0f),
                ),
            ),
    )
}

/**
 * Plain back arrow without a chip background — the Boards-style top-bar back
 * button, shared by [AppTopBar] and the overlay headers so navigation reads the
 * same across the ecosystem's Android apps.
 */
@Composable
fun BackArrowButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    tint: Color = AppColors.textPrimary,
) {
    Box(
        modifier = modifier
            .size(42.dp)
            .pressScale()
            .clip(CircleShape)
            .clickableNoRipple(onClick),
        contentAlignment = Alignment.Center,
    ) {
        Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = LocalStrings.current.navBackDescription, tint = tint)
    }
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
                .background(AppColors.cardSubtle)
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
            BackArrowButton(onBack)
        }
        if (title != null) {
            Spacer(Modifier.size(12.dp))
            androidx.compose.foundation.layout.Column(Modifier.weight(1f)) {
                Text(
                    title,
                    // Boards top-bar title scale (titleLarge, 22sp SemiBold).
                    style = MaterialTheme.typography.titleLarge.copy(
                        fontSize = 22.sp,
                        lineHeight = 28.sp,
                        // Keep descenders (g, p, j) from being clipped on this
                        // single-line title: don't trim the last line's bottom.
                        lineHeightStyle = LineHeightStyle(
                            alignment = LineHeightStyle.Alignment.Center,
                            trim = LineHeightStyle.Trim.None,
                        ),
                    ),
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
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
            val strings = LocalStrings.current
            if (onSearch != null) {
                CircleIconButton(Icons.Outlined.Search, onSearch, contentDescription = strings.searchDescription)
                Spacer(Modifier.size(10.dp))
            }
            if (onNotifications != null) {
                CircleIconButton(
                    Icons.Outlined.Notifications,
                    onNotifications,
                    badgeCount = notificationCount,
                    contentDescription = strings.notificationsDescription,
                )
                Spacer(Modifier.size(10.dp))
            }
            InitialsAvatar(name = userName, onClick = onAvatar)
        }
    }
}
