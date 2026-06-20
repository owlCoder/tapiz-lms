package site.tapiz.student.ui.navigation

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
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
import site.tapiz.student.ui.components.clickableNoRipple

/**
 * Floating frosted nav bar (modeled on the reference): a rounded pill that blurs
 * whatever scrolls beneath it. The active tab expands into a solid black pill
 * with icon + label; inactive tabs are muted icons with a small label.
 */
@Composable
fun GlassBottomBar(
    current: String,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val c = AppColors
    val shape = RoundedCornerShape(30.dp)
    val glassFill = Brush.verticalGradient(
        if (c.isDark) {
            listOf(Color(0x8A343940), Color(0xB31A1D22), Color(0xA60C0E12))
        } else {
            listOf(Color(0xE6FFFFFF), Color(0xBFFFFFFF), Color(0xA6E7EDE9))
        }
    )
    val glassEdge = Brush.linearGradient(
        listOf(
            Color.White.copy(alpha = if (c.isDark) 0.38f else 0.95f),
            Color.White.copy(alpha = if (c.isDark) 0.10f else 0.42f),
            c.primary.copy(alpha = 0.18f),
        )
    )
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 22.dp)
            .shadow(elevation = 14.dp, shape = shape, spotColor = c.shadow, ambientColor = c.shadow)
            .clip(shape)
            .background(glassFill)
            .border(1.dp, glassEdge, shape)
            .padding(horizontal = 6.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        TabItem.entries.forEach { tab ->
            val selected = current == tab.route
            // Animate the pill's share of the row so it grows/shrinks smoothly.
            val weight by animateFloatAsState(
                targetValue = if (selected) 1.75f else 1f,
                animationSpec = spring(dampingRatio = 0.78f, stiffness = 420f),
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

@Composable
private fun TabPill(
    tab: TabItem,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val shape = RoundedCornerShape(20.dp)
    val activeSurface = if (AppColors.isDark) AppColors.primary.copy(alpha = 0.18f) else Color.White.copy(alpha = 0.64f)
    val bg by animateColorAsState(
        if (selected) activeSurface else Color.Transparent,
        animationSpec = tween(220),
        label = "tabBg",
    )
    val fg by animateColorAsState(
        if (selected) AppColors.primary else AppColors.textMuted,
        animationSpec = tween(180),
        label = "tabFg",
    )

    Row(
        modifier = modifier
            .height(44.dp)
            .clip(shape)
            .background(bg)
            .then(if (selected) Modifier.border(1.dp, AppColors.primary.copy(alpha = 0.28f), shape) else Modifier)
            .clickableNoRipple(onClick)
            .padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        Icon(imageVector = tab.icon, contentDescription = tab.label, tint = fg, modifier = Modifier.size(23.dp))
        AnimatedVisibility(visible = selected) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Spacer(Modifier.width(8.dp))
                Text(tab.label, color = fg, style = MaterialTheme.typography.labelLarge, maxLines = 1, softWrap = false)
            }
        }
    }
}
