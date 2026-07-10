package rs.tapizlabs.lms.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.roundToInt
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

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
    caption: String = LocalStrings.current.chartAttendanceCaption,
) {
    val c = AppColors
    val total = (attended + missed).coerceAtLeast(0)
    val presentRatio = if (total <= 0) 0f else (attended.toFloat() / total).coerceIn(0f, 1f)
    val reveal = remember { Animatable(0f) }
    LaunchedEffect(attended, missed) {
        reveal.snapTo(0f)
        if (total > 0) {
            reveal.animateTo(1f, tween(durationMillis = 1_100, easing = FastOutSlowInEasing))
        }
    }
    val pct = (presentRatio * 100 * reveal.value).roundToInt()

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
                val revealedSweep = 360f * reveal.value
                val presentSweep = 360f * presentRatio
                val animatedPresentSweep = revealedSweep.coerceAtMost(presentSweep)
                val animatedAbsentSweep = (revealedSweep - presentSweep).coerceAtLeast(0f)

                drawArc(
                    color = c.mint,
                    startAngle = -90f, sweepAngle = animatedPresentSweep, useCenter = false,
                    topLeft = topLeft, size = arcSize,
                    style = Stroke(width = s, cap = StrokeCap.Round),
                )
                if (animatedAbsentSweep > 0f) {
                    drawArc(
                        color = c.coral,
                        startAngle = -90f + presentSweep, sweepAngle = animatedAbsentSweep, useCenter = false,
                        topLeft = topLeft, size = arcSize,
                        style = Stroke(width = s, cap = StrokeCap.Round),
                    )
                }
            }
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$pct%", style = MaterialTheme.typography.titleMedium, color = c.textPrimary, fontWeight = FontWeight.Bold)
            Text(caption, style = MaterialTheme.typography.labelSmall, fontSize = 9.sp, color = c.textMuted, maxLines = 1)
        }
    }
}

/**
 * Animated 180° semicircle gauge for a single fill ratio (e.g. overall attendance
 * turnout). The arc sweeps left→right over a subtle track and fills with a
 * coral→primary→mint gradient so a higher percentage literally reads "greener".
 * The big percentage + caption sit in the well under the arc.
 *
 * More legible than a donut for one "fill level" number — the eye reads it like a
 * fuel gauge rather than a pie.
 */
@Composable
fun AttendanceGauge(
    ratio: Float,
    modifier: Modifier = Modifier,
    stroke: Dp = 16.dp,
    caption: String = LocalStrings.current.chartOccupancyCaption,
    compact: Boolean = false,
) {
    val c = AppColors
    val clamped = ratio.coerceIn(0f, 1f)
    val reveal = remember { Animatable(0f) }
    LaunchedEffect(clamped) {
        reveal.snapTo(0f)
        if (clamped > 0f) {
            reveal.animateTo(1f, tween(durationMillis = 1_100, easing = FastOutSlowInEasing))
        }
    }
    val animated = clamped * reveal.value
    val pct = (clamped * 100 * reveal.value).roundToInt()

    Box(modifier = modifier.fillMaxWidth(), contentAlignment = Alignment.BottomCenter) {
        // 2:1 box holds the semicircle; the canvas height is half its width.
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(2f),
        ) {
            val s = stroke.toPx()
            val inset = s / 2
            // Full-width circle whose bottom half is clipped by the canvas height.
            val diameter = this.size.width - s
            val arcSize = Size(diameter, diameter)
            val topLeft = Offset(inset, inset)

            // Track (full 180°).
            drawArc(
                color = c.cardSubtle,
                startAngle = 180f, sweepAngle = 180f, useCenter = false,
                topLeft = topLeft, size = arcSize,
                style = Stroke(width = s, cap = StrokeCap.Round),
            )
            if (animated > 0f) {
                drawArc(
                    brush = Brush.horizontalGradient(listOf(c.coral, c.primary, c.mint)),
                    startAngle = 180f, sweepAngle = 180f * animated, useCenter = false,
                    topLeft = topLeft, size = arcSize,
                    style = Stroke(width = s, cap = StrokeCap.Round),
                )
            }
        }
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.padding(bottom = 4.dp),
        ) {
            Text(
                "$pct%",
                style = if (compact) MaterialTheme.typography.titleLarge else MaterialTheme.typography.displaySmall,
                color = c.textPrimary,
                fontWeight = FontWeight.Bold,
            )
            Text(
                caption,
                style = if (compact) MaterialTheme.typography.labelSmall else MaterialTheme.typography.labelMedium,
                color = c.textMuted,
            )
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

    val reveal = remember { Animatable(0f) }
    LaunchedEffect(attended, missed) {
        reveal.snapTo(0f)
        if (total > 0) {
            reveal.animateTo(1f, tween(durationMillis = 900, easing = FastOutSlowInEasing))
        }
    }
    val animPresent = presentRatio * reveal.value
    val animMissed = missedRatio * reveal.value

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

/**
 * A simple single-colour filled progress bar for a plain turnout percentage — for
 * rows that only have one ratio, not an attended/missed split like
 * [StackedAttendanceBar] needs (e.g. the dashboard's per-subject monthly/attendance
 * report rows).
 */
@Composable
fun LinearFillBar(ratio: Float, modifier: Modifier = Modifier) {
    val c = AppColors
    Box(modifier = modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(50)).background(c.cardSubtle)) {
        Box(
            modifier = Modifier
                .fillMaxWidth(ratio.coerceIn(0f, 1f))
                .height(8.dp)
                .clip(RoundedCornerShape(50))
                .background(c.primary),
        )
    }
}

/**
 * Smooth animated area + line "trend" chart over a series of 0..1 values (e.g. each
 * subject's attendance ratio). Draws a Catmull-Rom-smoothed primary stroke with a
 * soft gradient fill underneath, a faint baseline grid, and a dot on each point —
 * the "fancy" header for the per-subject attendance overview. Animates from a flat
 * baseline on first composition / data change.
 */
@Composable
fun AttendanceTrendChart(
    values: List<Float>,
    modifier: Modifier = Modifier,
    height: Dp = 132.dp,
    compact: Boolean = false,
) {
    val c = AppColors
    val pts = values.map { it.coerceIn(0f, 1f) }
    val reveal = remember(pts) { Animatable(0f) }
    LaunchedEffect(pts) {
        reveal.snapTo(0f)
        if (pts.isNotEmpty()) reveal.animateTo(1f, tween(durationMillis = 1000, easing = FastOutSlowInEasing))
    }

    Canvas(modifier = modifier.fillMaxWidth().height(height)) {
        if (pts.isEmpty()) return@Canvas
        val w = size.width
        val h = size.height
        val padTop = 10f
        val padBottom = 8f
        val usableH = h - padTop - padBottom

        // Faint horizontal grid lines (0 / 50 / 100%).
        if (!compact) listOf(0f, 0.5f, 1f).forEach { g ->
            val y = padTop + usableH * (1f - g)
            drawLine(
                color = c.stroke.copy(alpha = 0.5f),
                start = Offset(0f, y),
                end = Offset(w, y),
                strokeWidth = 1f,
            )
        }

        // X positions: spread points across the width (single point centres).
        val n = pts.size
        fun px(i: Int): Float = if (n == 1) w / 2f else w * (i / (n - 1f))
        fun py(v: Float): Float = padTop + usableH * (1f - v * reveal.value)

        val points = pts.mapIndexed { i, v -> Offset(px(i), py(v)) }

        // Build a smoothed path (Catmull-Rom → cubic bezier) for the line.
        val linePath = Path().apply {
            moveTo(points.first().x, points.first().y)
            for (i in 0 until points.size - 1) {
                val p0 = points[if (i == 0) i else i - 1]
                val p1 = points[i]
                val p2 = points[i + 1]
                val p3 = points[if (i + 2 < points.size) i + 2 else i + 1]
                val c1 = Offset(p1.x + (p2.x - p0.x) / 6f, p1.y + (p2.y - p0.y) / 6f)
                val c2 = Offset(p2.x - (p3.x - p1.x) / 6f, p2.y - (p3.y - p1.y) / 6f)
                cubicTo(c1.x, c1.y, c2.x, c2.y, p2.x, p2.y)
            }
        }

        // Area fill under the line (gradient fading to transparent).
        val areaPath = Path().apply {
            addPath(linePath)
            lineTo(points.last().x, h)
            lineTo(points.first().x, h)
            close()
        }
        drawPath(
            path = areaPath,
            brush = Brush.verticalGradient(
                colors = listOf(c.primary.copy(alpha = 0.28f), c.primary.copy(alpha = 0.02f)),
                startY = padTop,
                endY = h,
            ),
        )

        // The line itself.
        drawPath(
            path = linePath,
            color = c.primary,
            style = Stroke(width = 3f, cap = StrokeCap.Round, join = StrokeJoin.Round),
        )

        // Point dots (filled with a ring) — only when there's room (≤ ~8 points).
        if (!compact && n <= 8) {
            points.forEach { p ->
                drawCircle(color = c.card, radius = 5f, center = p)
                drawCircle(color = c.primary, radius = 3f, center = p)
            }
        }
    }
}
