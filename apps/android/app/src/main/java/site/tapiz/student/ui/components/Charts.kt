package site.tapiz.student.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import site.tapiz.student.ui.theme.AppColors

/**
 * Animated two-segment attendance donut: a mint "present" arc and a coral
 * "absent" arc over a subtle track, with rounded caps for the Soft look. The
 * centre shows the present percentage. Both arcs animate from zero on first
 * composition so the chart "draws" itself.
 *
 * Generalises the single-arc ring that lived inline in HomeScreen.OverviewCard.
 */
@Composable
fun AttendanceDonut(
    attended: Int,
    missed: Int,
    modifier: Modifier = Modifier,
    size: Dp = 108.dp,
    stroke: Dp = 12.dp,
    caption: String = "prisustvo",
) {
    val c = AppColors
    val total = (attended + missed).coerceAtLeast(0)
    val presentRatio = if (total <= 0) 0f else (attended.toFloat() / total).coerceIn(0f, 1f)
    val pct = (presentRatio * 100).toInt()

    val animatedPresent by animateFloatAsState(
        targetValue = presentRatio,
        animationSpec = tween(900),
        label = "donutPresent",
    )

    Box(modifier = modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val s = stroke.toPx()
            val inset = s / 2
            val arcSize = Size(this.size.width - s, this.size.height - s)
            val topLeft = Offset(inset, inset)

            // Track
            drawArc(
                color = c.cardSubtle,
                startAngle = -90f, sweepAngle = 360f, useCenter = false,
                topLeft = topLeft, size = arcSize,
                style = Stroke(width = s, cap = StrokeCap.Round),
            )
            if (total > 0) {
                // Absent fills the remainder (coral), drawn first/underneath.
                drawArc(
                    color = c.coral,
                    startAngle = -90f, sweepAngle = 360f, useCenter = false,
                    topLeft = topLeft, size = arcSize,
                    style = Stroke(width = s, cap = StrokeCap.Round),
                )
                // Present (mint) on top, animating its sweep.
                drawArc(
                    color = c.mint,
                    startAngle = -90f, sweepAngle = 360f * animatedPresent, useCenter = false,
                    topLeft = topLeft, size = arcSize,
                    style = Stroke(width = s, cap = StrokeCap.Round),
                )
            }
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$pct%", style = MaterialTheme.typography.headlineSmall, color = c.textPrimary, fontWeight = FontWeight.Bold)
            Text(caption, style = MaterialTheme.typography.labelSmall, color = c.textMuted)
        }
    }
}

/** A legend row for the donut: a coloured dot, a label and a count. */
@Composable
fun ChartLegendRow(color: Color, label: String, value: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(modifier = Modifier.size(10.dp).clip(RoundedCornerShape(50)).background(color))
        Spacer(Modifier.size(8.dp))
        Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, modifier = Modifier.weight(1f))
        Text(value, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
    }
}

/**
 * Single horizontal stacked bar: an animated mint "present" segment followed by a
 * coral "absent" segment, over a subtle track. Compact per-subject comparison.
 */
@Composable
fun StackedAttendanceBar(
    attended: Int,
    missed: Int,
    modifier: Modifier = Modifier,
    height: Dp = 8.dp,
) {
    val c = AppColors
    val total = (attended + missed).coerceAtLeast(0)
    val presentRatio = if (total <= 0) 0f else (attended.toFloat() / total).coerceIn(0f, 1f)
    val missedRatio = if (total <= 0) 0f else (missed.toFloat() / total).coerceIn(0f, 1f)

    val animPresent by animateFloatAsState(presentRatio, tween(700), label = "stackPresent")
    val animMissed by animateFloatAsState(missedRatio, tween(700), label = "stackMissed")

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(50))
            .background(c.cardSubtle),
    ) {
        Row(Modifier.fillMaxSize()) {
            if (animPresent > 0f) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(animPresent)
                        .height(height)
                        .clip(RoundedCornerShape(50))
                        .background(c.mint),
                )
            }
            if (animMissed > 0f) {
                Spacer(Modifier.size(2.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth(if (animPresent > 0f) animMissed / (1f - animPresent).coerceAtLeast(0.0001f) else animMissed)
                        .height(height)
                        .clip(RoundedCornerShape(50))
                        .background(c.coral),
                )
            }
        }
    }
}
