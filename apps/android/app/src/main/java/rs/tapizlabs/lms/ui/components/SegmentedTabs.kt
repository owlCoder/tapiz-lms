package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors

/** One tab in a [SegmentedTabs] control. */
data class SegmentTab(val label: String, val icon: ImageVector, val count: Int? = null)

/**
 * Reusable segmented control in the Soft / iOS look: a hairline-bordered card
 * holding equal-weight tabs; the active tab fills with the soft accent + a thin
 * primary ring and an optional count badge. Matches the student subjects/detail
 * tab style so the two roles feel consistent.
 */
@Composable
fun SegmentedTabs(
    tabs: List<SegmentTab>,
    selectedIndex: Int,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(16.dp))
            .padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        tabs.forEachIndexed { index, tab ->
            Segment(
                tab = tab,
                selected = index == selectedIndex,
                modifier = Modifier.weight(1f),
                onClick = { onSelect(index) },
            )
        }
    }
}

@Composable
private fun Segment(
    tab: SegmentTab,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val content = if (selected) AppColors.primary else AppColors.textSecondary
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) AppColors.accentSoft else Color.Transparent)
            .border(
                width = if (selected) 1.dp else 0.dp,
                color = if (selected) AppColors.primary.copy(alpha = 0.25f) else Color.Transparent,
                shape = RoundedCornerShape(12.dp),
            )
            .clickableNoRipple(onClick)
            .padding(vertical = 10.dp, horizontal = 12.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(tab.icon, contentDescription = tab.label, tint = content, modifier = Modifier.size(18.dp))
        Spacer(Modifier.size(8.dp))
        Text(
            tab.label,
            style = MaterialTheme.typography.labelLarge,
            color = content,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
            maxLines = 1,
        )
        if (tab.count != null) {
            Spacer(Modifier.size(8.dp))
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(if (selected) AppColors.primary else AppColors.stroke)
                    .padding(horizontal = 8.dp, vertical = 1.dp),
            ) {
                Text(
                    tab.count.toString(),
                    style = MaterialTheme.typography.labelMedium,
                    color = if (selected) AppColors.onPrimary else AppColors.textMuted,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    softWrap = false,
                )
            }
        }
    }
}
