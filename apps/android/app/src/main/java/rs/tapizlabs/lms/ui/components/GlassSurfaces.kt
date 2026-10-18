package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Flat app canvas (Soft / iOS look): a calm neutral base with a very subtle vertical gradient, plus
 * two barely-there primary radial glows in opposite corners. The glows are extremely low-alpha so
 * they read as a faint brand tint around the edges without becoming a "mesh blob" backdrop or
 * hurting contrast.
 */
@Composable
fun GradientBackground(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Box(modifier = modifier.fillMaxSize().background(AppColors.canvasTop)) { content() }
}

/**
 * Content card in the Ink & Ember style: a solid rounded surface with a hairline border and soft
 * elevation (no offset/brutal shadow). Tappable cards get a light press-scale.
 */
@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(16.dp),
    strong: Boolean = false,
    withBorder: Boolean = true,
    onClick: (() -> Unit)? = null,
    contentPadding: PaddingValues = PaddingValues(if (rs.tapizlabs.lms.ui.theme.LocalExperience.current.compact) 14.dp else 20.dp),
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val press = if (onClick != null) Modifier.pressScale(0.98f) else Modifier
    val click = if (onClick != null) Modifier.clickableNoRipple(onClick) else Modifier
    val border = if (withBorder) Modifier.border(1.dp, c.stroke, shape) else Modifier

    // Ink & Ember card recipe: `card` fill, 12dp radius (--radius-lg). Web's
    // --tapiz-shadow-sm/md are near-flat (0 1px 2px / 0 16px 44px at low alpha)
    // — keep elevation minimal so cards read as flat surfaces, not lifted tiles.
    val elevation =
        when {
            strong -> 2.dp
            else -> 1.dp
        }
    Box(
        modifier =
            modifier
                .then(press)
                .shadow(
                    elevation = elevation,
                    shape = shape,
                    spotColor = c.shadow,
                    ambientColor = c.shadow,
                )
                .clip(shape)
                .background(c.card)
                .then(border)
                .then(click)
                .padding(contentPadding)
    ) {
        content()
    }
}

/** Subtle inner surface used for inputs / chips / ghost buttons. */
@Composable
fun GlassSurface(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(12.dp),
    content: @Composable () -> Unit,
) {
    val c = AppColors
    Box(
        modifier = modifier.clip(shape).background(c.cardSubtle).border(1.dp, c.stroke, shape),
        content = { content() },
    )
}

/** One cell of a [BentoStrip]. */
data class BentoCell(val label: String, val value: String, val onClick: (() -> Unit)? = null)

/**
 * Web-style stat strip/bento: one bordered surface split into 2-3 equal cells by hairline dividers,
 * cells alternating a faint tint so the strip reads as a single instrument rather than separate
 * cards (`DashboardBento`/hero stat-strip on the web dashboard — see `tapiz-design-system`
 * `theme.css` `--tapiz-bg-surface-muted` tint pattern). Replaces the previous approach of several
 * independent [GlassCard]s in a `Row` for KPI/mini-stat groups.
 */
@Composable
fun BentoStrip(cells: List<BentoCell>, modifier: Modifier = Modifier) {
    val c = AppColors
    val shape = RoundedCornerShape(12.dp)
    androidx.compose.foundation.layout.Row(
        modifier =
            modifier
                .fillMaxSize()
                .clip(shape)
                .background(c.card)
                .border(1.dp, c.strokeStrong, shape)
    ) {
        cells.forEachIndexed { index, cell ->
            val tinted = index % 2 == 1
            val dividerColor = c.stroke
            val cellModifier =
                Modifier.weight(1f)
                    .then(
                        if (tinted) Modifier.background(c.surfaceSolid.copy(alpha = 0.45f))
                        else Modifier
                    )
                    // Divider on the trailing edge only — a full BorderStroke would
                    // draw all four sides per cell, showing up as a stray box.
                    .then(
                        if (index < cells.lastIndex) {
                            Modifier.drawBehind {
                                drawLine(
                                    color = dividerColor,
                                    start = androidx.compose.ui.geometry.Offset(size.width, 0f),
                                    end =
                                        androidx.compose.ui.geometry.Offset(
                                            size.width,
                                            size.height,
                                        ),
                                    strokeWidth = 1.dp.toPx(),
                                )
                            }
                        } else {
                            Modifier
                        }
                    )
                    .then(
                        if (cell.onClick != null) Modifier.clickableNoRipple(cell.onClick)
                        else Modifier
                    )
                    .padding(horizontal = 14.dp, vertical = 14.dp)
            androidx.compose.foundation.layout.Column(cellModifier) {
                androidx.compose.material3.Text(
                    cell.label.uppercase(),
                    style = androidx.compose.material3.MaterialTheme.typography.labelSmall,
                    color = c.textMuted,
                    fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold,
                    maxLines = 1,
                )
                androidx.compose.foundation.layout.Spacer(Modifier.height(6.dp))
                androidx.compose.material3.Text(
                    cell.value,
                    style = androidx.compose.material3.MaterialTheme.typography.headlineSmall,
                    color = c.primary,
                    fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
                    maxLines = 1,
                )
            }
        }
    }
}
