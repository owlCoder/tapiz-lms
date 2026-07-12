package rs.tapizlabs.lms.ui.navigation

import rs.tapizlabs.lms.ui.theme.AppColors
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.HazeTint
import dev.chrisbanes.haze.hazeEffect
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.theme.Motion

/**
 * Floating pill tab bar in the Soft / iOS look: a translucent "glass" rounded
 * surface with a hairline edge and a soft drop shadow. The slight transparency
 * lets list content tint through so the bar reads as frosted glass rather than a
 * flat solid block. The active tab is a soft accent-tinted pill that expands to
 * show its label; inactive tabs are muted icons. Positioned by the caller.
 */
@Composable
fun GlassBottomBar(
    current: String,
    tabs: List<TabItem>,
    onSelect: (String) -> Unit,
    hazeState: HazeState,
    modifier: Modifier = Modifier,
) {
    val c = AppColors
    val chromeTintAlpha = if (c.isDark) 0.52f else 0.62f
    val barAlpha = if (c.isDark) 0.74f else 0.80f
    val shape = RoundedCornerShape(30.dp)
    Box(
        modifier = modifier.fillMaxWidth().height(106.dp),
        contentAlignment = Alignment.BottomCenter,
    ) {
        // Protective frost behind the floating pill. Content is still allowed
        // to scroll beneath the navigation area, but fades before it reaches
        // labels/icons instead of remaining legible through them.
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(106.dp)
                .hazeEffect(hazeState) {
                    backgroundColor = c.canvasBottom
                    blurRadius = 24.dp
                    noiseFactor = 0.035f
                    tints = listOf(HazeTint(c.canvasBottom.copy(alpha = chromeTintAlpha)))
                    fallbackTint = HazeTint(c.canvasBottom.copy(alpha = 0.96f))
                    mask = Brush.verticalGradient(
                        0f to Color.Transparent,
                        0.38f to Color.Black.copy(alpha = 0.78f),
                        1f to Color.Black,
                    )
                },
        )
        Row(
            modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 22.dp)
            .shadow(elevation = 14.dp, shape = shape, spotColor = c.shadow, ambientColor = c.shadow)
            .clip(shape)
            .background(c.card.copy(alpha = barAlpha))
            .border(1.dp, c.stroke, shape)
            .height(56.dp)
            .padding(horizontal = 5.dp, vertical = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            tabs.forEach { tab ->
                val selected = current == tab.route
                // Animate the pill's share of the row so it grows/shrinks smoothly.
                val weight by animateFloatAsState(
                    targetValue = if (selected) 1.75f else 1f,
                    animationSpec = Motion.tabPillSpring(),
                    label = "tabWeight",
                )
                TabPill(
                    tab = tab,
                    selected = selected,
                    onClick = { onSelect(tab.route) },
                    modifier = Modifier.weight(weight),
                )
            }
        }
    }
}

@Composable
private fun TabPill(
    tab: TabItem,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    // Same radius as the outer bar's pill shape — mismatched inner/outer radii
    // read as two different button families instead of one nested pill.
    val shape = RoundedCornerShape(30.dp)
    val activeAlpha by animateFloatAsState(
        targetValue = if (AppColors.isDark) 0.22f else 0.14f,
        animationSpec = Motion.enterTween(Motion.Slow),
        label = "tabActiveAlpha",
    )
    val activeSurface = AppColors.primary.copy(alpha = activeAlpha)
    val bg by animateColorAsState(
        if (selected) activeSurface else Color.Transparent,
        animationSpec = Motion.enterTween(Motion.Normal),
        label = "tabBg",
    )
    val fg by animateColorAsState(
        if (selected) AppColors.primary else AppColors.textSecondary,
        animationSpec = Motion.enterTween(180),
        label = "tabFg",
    )

    Row(
        modifier = modifier
            .fillMaxHeight()
            .clip(shape)
            .background(bg)
            .then(if (selected) Modifier.border(1.dp, AppColors.primary.copy(alpha = 0.24f), shape) else Modifier)
            .clickableNoRipple(onClick)
            .padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        Icon(imageVector = tab.icon, contentDescription = tab.label, tint = fg, modifier = Modifier.size(22.dp))
        AnimatedVisibility(visible = selected) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Spacer(Modifier.width(8.dp))
                Text(tab.label, color = fg, style = MaterialTheme.typography.labelMedium, maxLines = 1, softWrap = false)
            }
        }
    }
}
