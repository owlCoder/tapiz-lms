package site.tapiz.student.ui.components

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

enum class ChipTone { Success, Info, Danger, Neutral, Muted }

/**
 * Selectable filter pill. Selected = filled brand accent; unselected = subtle
 * surface with a hairline border. Used for the Termini type/status filters.
 */
@Composable
fun FilterChip(
    label: String,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val c = AppColors
    val bg = if (selected) c.primary else c.cardSubtle
    val fg = when {
        selected && c.isDark -> Color.Black
        selected -> Color.White
        else -> c.textSecondary
    }
    Text(
        text = label,
        color = fg,
        style = MaterialTheme.typography.labelLarge,
        fontWeight = FontWeight.SemiBold,
        modifier = modifier
            .clip(RoundedCornerShape(50))
            .background(bg)
            .then(if (!selected) Modifier.border(1.dp, c.stroke, RoundedCornerShape(50)) else Modifier)
            .clickableNoRipple(onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp),
    )
}

/**
 * Small rounded status pill (e.g. "Prisutan" / "Izostao"). Coloured tones use a
 * soft tinted fill + the colour itself as text — higher, calmer contrast than
 * white-on-saturated, and consistent with the tinted icon-chips used elsewhere.
 */
@Composable
fun StatusChip(text: String, tone: ChipTone = ChipTone.Neutral, modifier: Modifier = Modifier) {
    val c = AppColors
    val (bg, fg) = when (tone) {
        ChipTone.Success -> c.mint.copy(alpha = 0.16f) to c.mint
        ChipTone.Info -> c.primary.copy(alpha = 0.16f) to c.primary
        ChipTone.Danger -> c.coral.copy(alpha = 0.16f) to c.coral
        // Muted = inactive: dim, low-contrast pill that recedes vs. a coloured one.
        ChipTone.Muted -> c.cardSubtle to c.textMuted
        ChipTone.Neutral -> c.cardSubtle to c.textMuted
    }
    Text(
        text = text,
        color = fg,
        style = MaterialTheme.typography.labelSmall,
        fontWeight = FontWeight.SemiBold,
        modifier = modifier
            .clip(RoundedCornerShape(50))
            .background(bg)
            .padding(horizontal = 12.dp, vertical = 6.dp),
    )
}
