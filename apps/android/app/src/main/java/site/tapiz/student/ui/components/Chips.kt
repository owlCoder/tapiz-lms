package site.tapiz.student.ui.components

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.foundation.background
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

/** Small rounded status pill (e.g. "Active" / "Pending"), like the reference. */
@Composable
fun StatusChip(text: String, tone: ChipTone = ChipTone.Neutral, modifier: Modifier = Modifier) {
    val c = AppColors
    val (bg, fg) = when (tone) {
        ChipTone.Success -> c.mint to Color.White
        ChipTone.Info -> c.primary to if (c.isDark) Color.Black else Color.White
        ChipTone.Danger -> c.coral to Color.White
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
