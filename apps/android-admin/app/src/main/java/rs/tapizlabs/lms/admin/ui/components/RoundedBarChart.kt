package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.ui.theme.AppColors

private val monthNamesSr = listOf(
    "Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Avg", "Sep", "Okt", "Nov", "Dec",
)

/** Parses a "YYYY-MM" month key into a short Serbian month label. */
fun shortMonthLabel(monthKey: String): String {
    val month = monthKey.substringAfter('-').toIntOrNull() ?: return monthKey
    return monthNamesSr.getOrElse(month - 1) { monthKey }
}

data class BarChartEntry(
    val label: String,
    val primaryValue: Long,
    val secondaryValue: Long,
)

/**
 * Canvas-drawn grouped bar chart: a solid primary bar (paid) and a thinner
 * outlined secondary bar (issued) per entry, scaled to the max value in the
 * dataset. No chart library — plain `drawscope` calls.
 */
@Composable
fun RoundedBarChart(
    entries: List<BarChartEntry>,
    modifier: Modifier = Modifier,
    barHeight: androidx.compose.ui.unit.Dp = 140.dp,
) {
    val maxValue = (entries.maxOfOrNull { maxOf(it.primaryValue, it.secondaryValue) } ?: 0L).coerceAtLeast(1L)
    val primaryColor = AppColors.primary
    val secondaryColor = AppColors.hero

    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().height(barHeight),
            horizontalArrangement = Arrangement.SpaceEvenly,
        ) {
            entries.forEach { entry ->
                Row(
                    modifier = Modifier.weight(1f).fillMaxWidth(),
                    horizontalArrangement = Arrangement.Center,
                ) {
                    Canvas(modifier = Modifier.fillMaxWidth().height(barHeight)) {
                        val gap = 4.dp.toPx()
                        val barWidth = (size.width - gap) / 2f
                        val primaryRatio = (entry.primaryValue.toFloat() / maxValue).coerceIn(0f, 1f)
                        val secondaryRatio = (entry.secondaryValue.toFloat() / maxValue).coerceIn(0f, 1f)
                        val corner = CornerRadius(4.dp.toPx(), 4.dp.toPx())

                        val primaryHeight = size.height * primaryRatio
                        drawRoundRect(
                            color = primaryColor,
                            topLeft = Offset(0f, size.height - primaryHeight),
                            size = Size(barWidth, primaryHeight),
                            cornerRadius = corner,
                        )

                        val secondaryHeight = size.height * secondaryRatio
                        drawRoundRect(
                            color = secondaryColor,
                            topLeft = Offset(barWidth + gap, size.height - secondaryHeight),
                            size = Size(barWidth, secondaryHeight),
                            cornerRadius = corner,
                        )
                    }
                }
            }
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceEvenly,
        ) {
            entries.forEach { entry ->
                Text(
                    entry.label,
                    style = MaterialTheme.typography.labelSmall,
                    color = AppColors.textSecondary,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}
