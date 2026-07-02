package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/**
 * Small KPI card used in dashboard grids: a label and a big formatted value, with an
 * optional oversized decorative line-art icon bleeding off the bottom-right corner —
 * clipped to the card bounds and set well behind the text (low alpha, large scale,
 * slight rotation), the "premium fintech doodle" look rather than a literal icon
 * badge. Purely decorative: [decorationIcon] is null-safe, no `contentDescription`.
 */
@Composable
fun StatTile(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    decorationIcon: ImageVector? = null,
) {
    Box(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp)),
    ) {
        if (decorationIcon != null) {
            Icon(
                decorationIcon,
                contentDescription = null,
                tint = AppColors.hero.copy(alpha = 0.10f),
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .offset(x = 14.dp, y = 14.dp)
                    .size(64.dp)
                    .rotate(-12f),
            )
        }
        Column(modifier = Modifier.padding(Spacing.lg)) {
            Text(
                label,
                style = MaterialTheme.typography.labelMedium,
                color = AppColors.textSecondary,
            )
            Text(
                value,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
                modifier = Modifier.padding(top = Spacing.xs),
            )
        }
    }
}
