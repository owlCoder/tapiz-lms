package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.theme.AppColors

data class DonutSlice(
    val label: String,
    val value: Long,
    val color: Color,
)

/** Canvas-drawn donut chart (arcs only, no library) plus a colour legend. */
@Composable
fun DonutChart(
    slices: List<DonutSlice>,
    modifier: Modifier = Modifier,
    size: androidx.compose.ui.unit.Dp = 120.dp,
    stroke: androidx.compose.ui.unit.Dp = 18.dp,
) {
    val total = slices.sumOf { it.value }.coerceAtLeast(0L)
    val trackColor = AppColors.mintTint

    var animationStarted by remember(slices) { mutableStateOf(false) }
    val progress by animateFloatAsState(
        targetValue = if (animationStarted) 1f else 0f,
        animationSpec = tween(durationMillis = 700),
        label = "donutProgress",
    )
    LaunchedEffect(slices) { animationStarted = true }

    Row(modifier = modifier, verticalAlignment = Alignment.CenterVertically) {
        Box(modifier = Modifier.size(size), contentAlignment = Alignment.Center) {
            Canvas(modifier = Modifier.size(size)) {
                val strokePx = stroke.toPx()
                val inset = strokePx / 2
                val arcSize = Size(this.size.width - strokePx, this.size.height - strokePx)
                val topLeft = Offset(inset, inset)

                drawArc(
                    color = trackColor,
                    startAngle = 0f,
                    sweepAngle = 360f,
                    useCenter = false,
                    topLeft = topLeft,
                    size = arcSize,
                    style = Stroke(width = strokePx, cap = androidx.compose.ui.graphics.StrokeCap.Round),
                )

                if (total > 0L) {
                    var startAngle = -90f
                    slices.forEach { slice ->
                        val sweep = 360f * (slice.value.toFloat() / total.toFloat()) * progress
                        if (sweep > 0f) {
                            drawArc(
                                color = slice.color,
                                startAngle = startAngle,
                                sweepAngle = sweep,
                                useCenter = false,
                                topLeft = topLeft,
                                size = arcSize,
                                style = Stroke(width = strokePx, cap = androidx.compose.ui.graphics.StrokeCap.Butt),
                            )
                            startAngle += sweep
                        }
                    }
                }
            }
        }

        Column(modifier = Modifier.padding(start = 16.dp)) {
            slices.forEach { slice ->
                val pct = if (total > 0L) (slice.value * 100f / total).roundToInt() else 0
                ChartLegendRow(color = slice.color, label = slice.label, percent = pct)
            }
        }
    }
}

@Composable
fun ChartLegendRow(color: Color, label: String, percent: Int, modifier: Modifier = Modifier) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier.padding(vertical = 3.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Box(
            modifier = Modifier
                .size(10.dp)
                .clip(CircleShape)
                .background(color),
        )
        Text(
            stringResource(R.string.chart_legend_row, label, percent),
            style = MaterialTheme.typography.bodySmall,
            color = AppColors.textPrimary,
        )
    }
}
