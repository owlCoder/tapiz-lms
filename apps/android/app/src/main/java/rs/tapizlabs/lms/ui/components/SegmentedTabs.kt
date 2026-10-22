package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.width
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
import androidx.compose.runtime.remember
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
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
    role: Role = Role.Tab,
) {
    val scroll = tabs.size > 3
    Row(
        modifier = modifier
            .fillMaxWidth()
            .height(IntrinsicSize.Min)
            .selectableGroup()
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(12.dp))
            .then(if (scroll) Modifier.horizontalScroll(rememberScrollState()) else Modifier)
            .padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        tabs.forEachIndexed { index, tab ->
            Segment(
                tab = tab,
                selected = index == selectedIndex,
                modifier = (if (scroll) Modifier.widthIn(min = 120.dp, max = 240.dp).width(IntrinsicSize.Max) else Modifier.weight(1f)).fillMaxHeight(),
                role = role,
                compact = tabs.size >= 3,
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
    role: Role,
    compact: Boolean,
    onClick: () -> Unit,
) {
    val content = if (selected) AppColors.textPrimary else AppColors.textMuted
    Row(
        modifier = modifier
            .heightIn(min = 48.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) AppColors.selectedSoft else Color.Transparent)
            .border(
                width = if (selected) 1.dp else 0.dp,
                color = if (selected) AppColors.strokeStrong else Color.Transparent,
                shape = RoundedCornerShape(12.dp),
            )
            .selectable(selected, interactionSource = remember { MutableInteractionSource() }, indication = null, role = role, onClick = onClick)
            .padding(vertical = 10.dp, horizontal = if (compact) 8.dp else 12.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(tab.icon, contentDescription = null, tint = content, modifier = Modifier.size(18.dp))
        Spacer(Modifier.size(if (compact) 6.dp else 8.dp))
        Text(
            tab.label,
            style = MaterialTheme.typography.labelLarge,
            color = content,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
            textAlign = TextAlign.Center,
            modifier = Modifier.weight(1f, fill = false),
        )
        if (tab.count != null) {
            Spacer(Modifier.size(if (compact) 6.dp else 8.dp))
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(if (selected) AppColors.surfaceInverse else AppColors.stroke)
                    .padding(horizontal = 6.dp, vertical = 2.dp),
            ) {
                Text(
                    tab.count.toString(),
                    style = MaterialTheme.typography.labelMedium.let { it.copy(lineHeight = it.fontSize) },
                    color = if (selected) AppColors.textInverse else AppColors.textMuted,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    softWrap = false,
                )
            }
        }
    }
}
