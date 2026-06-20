package site.tapiz.student.ui.navigation

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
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
    // Solid frosted fill — real background blur (haze/RenderEffect) proved
    // unreliable on-device, so we use a clean opaque glass bar instead.
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 14.dp)
            .shadow(elevation = 20.dp, shape = shape, spotColor = c.shadow, ambientColor = c.shadow)
            .clip(shape)
            .background(c.navGlass)
            .border(1.dp, c.stroke, shape)
            .padding(horizontal = 8.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        TabItem.entries.forEach { tab ->
            val selected = current == tab.route
            // Animate the pill's share of the row so it grows/shrinks smoothly.
            val weight by animateFloatAsState(
                targetValue = if (selected) 2.0f else 1f,
                animationSpec = spring(dampingRatio = 0.7f, stiffness = 380f),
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
    val shape = RoundedCornerShape(22.dp)
    val onPrimary = if (AppColors.isDark) Color.Black else Color.White
    val bg by animateColorAsState(if (selected) AppColors.primary else Color.Transparent, label = "tabBg")
    val fg by animateColorAsState(if (selected) onPrimary else AppColors.textMuted, label = "tabFg")

    Row(
        modifier = modifier
            .height(48.dp)
            .clip(shape)
            .background(bg)
            .clickableNoRipple(onClick)
            .padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        Icon(imageVector = tab.icon, contentDescription = tab.label, tint = fg)
        AnimatedVisibility(visible = selected) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Spacer(Modifier.width(8.dp))
                Text(tab.label, color = fg, style = MaterialTheme.typography.labelLarge, maxLines = 1, softWrap = false)
            }
        }
    }
}
