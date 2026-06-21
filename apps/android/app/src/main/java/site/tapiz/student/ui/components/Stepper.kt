package site.tapiz.student.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import site.tapiz.student.ui.theme.AppColors

/**
 * A compact step indicator: an animated progress track with "korak X/N" and the
 * current step's label. Pills fill in as the student advances, so progress reads
 * at a glance without a heavy numbered-circle row.
 *
 * @param current zero-based index of the active step.
 * @param total   total number of steps.
 * @param label   the current step's title.
 * @param desc    optional one-line description of the current step.
 */
@Composable
fun Stepper(
    current: Int,
    total: Int,
    label: String,
    modifier: Modifier = Modifier,
    desc: String? = null,
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Box(
            modifier = Modifier
                .size(40.dp)
                .clip(CircleShape)
                .background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                "${current + 1}/$total",
                style = MaterialTheme.typography.labelMedium,
                color = AppColors.primary,
                fontWeight = FontWeight.Bold,
            )
        }
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                label,
                style = MaterialTheme.typography.titleMedium,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.SemiBold,
            )
            // Segmented track — each segment fills once its step is reached.
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                repeat(total) { i ->
                    val reached = i <= current
                    val color by animateColorAsState(
                        if (reached) AppColors.primary else AppColors.stroke,
                        label = "stepSeg",
                    )
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(4.dp)
                            .clip(RoundedCornerShape(2.dp))
                            .background(color),
                    )
                }
            }
            if (desc != null) {
                Text(
                    desc,
                    style = MaterialTheme.typography.bodySmall,
                    color = AppColors.textMuted,
                )
            }
        }
    }
}
