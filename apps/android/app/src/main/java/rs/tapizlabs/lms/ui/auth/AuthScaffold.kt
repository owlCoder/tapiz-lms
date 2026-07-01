package rs.tapizlabs.lms.ui.auth

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.border
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.ui.Alignment
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.TapizLogo
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.TapizColors

/**
 * Shared auth page shell — the "split hero + form" layout: a branded hero panel up
 * top and the form on a card below, both floating over one full-screen **ambient**
 * layer of softly drifting accent glows (top *and* bottom of the screen, so the
 * space under the form isn't dead).
 *
 * Two design notes that matter:
 *  - The glows use a **multi-stop** radial falloff (many low-alpha stops, not a hard
 *    `color → transparent`), which kills the visible banding "stair-steps" that a
 *    2-stop gradient shows on the pitch-black dark theme.
 *  - It all animates on a **single** infinite transition (one phase value), so it's
 *    "alive" without per-frame allocation churn — true to the Soft / iOS feel.
 */
@Composable
internal fun AuthScaffold(
    title: String,
    subtitle: String,
    heroCompact: Boolean = false,
    content: @Composable () -> Unit,
) {
    val c = AppColors
    val transition = rememberInfiniteTransition(label = "authAmbient")
    val drift by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(9000, easing = LinearEasing), RepeatMode.Reverse),
        label = "authDrift",
    )

    Box(modifier = Modifier.fillMaxSize().drawBehind { drawAuthAmbient(c, drift) }) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .imePadding(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            AuthHero(title = title, subtitle = subtitle, compact = heroCompact)
            Column(
                modifier = Modifier
                    .widthIn(max = 520.dp)
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 24.dp)
                    .padding(top = 24.dp, bottom = 40.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                content()
            }
        }
    }
}

/**
 * Full-screen drifting brand glows. A soft top glow anchors the hero and a fainter
 * bottom glow fills the space under the form. Each is a smooth many-stop radial so
 * the falloff is gradient-clean on the dark theme.
 */
private fun DrawScope.drawAuthAmbient(c: TapizColors, drift: Float) {
    val dark = c.isDark
    val topAlpha = if (dark) 0.40f else 0.26f
    val bottomAlpha = if (dark) 0.22f else 0.16f

    // Top glow — slides gently across the upper third, behind the hero.
    softGlow(
        color = c.primaryBright,
        center = Offset(size.width * (0.34f + 0.34f * drift), size.height * (0.12f + 0.05f * drift)),
        radius = size.width * 0.95f,
        peakAlpha = topAlpha,
    )
    // Bottom glow — opposite drift, fills under the form so it's not empty.
    softGlow(
        color = c.primary,
        center = Offset(size.width * (0.74f - 0.40f * drift), size.height * (0.88f - 0.04f * drift)),
        radius = size.width * 1.05f,
        peakAlpha = bottomAlpha,
    )
}

/**
 * A banding-free radial glow: instead of two stops, ramp the alpha down across many
 * stops with an ease-out shape so neighbouring bands differ by a tiny amount and the
 * eye reads a smooth wash even on pure black.
 */
private fun DrawScope.softGlow(color: Color, center: Offset, radius: Float, peakAlpha: Float) {
    val stops = arrayOf(
        0.00f to color.copy(alpha = peakAlpha),
        0.16f to color.copy(alpha = peakAlpha * 0.74f),
        0.32f to color.copy(alpha = peakAlpha * 0.50f),
        0.48f to color.copy(alpha = peakAlpha * 0.31f),
        0.64f to color.copy(alpha = peakAlpha * 0.16f),
        0.80f to color.copy(alpha = peakAlpha * 0.06f),
        1.00f to Color.Transparent,
    )
    drawRect(
        brush = Brush.radialGradient(colorStops = stops, center = center, radius = radius),
        topLeft = Offset(center.x - radius, center.y - radius),
        size = Size(radius * 2, radius * 2),
    )
}

@Composable
private fun AuthHero(title: String, subtitle: String, compact: Boolean) {
    val c = AppColors
    val heroHeight = if (compact) 236.dp else 304.dp
    val tileSize = if (compact) 60.dp else 74.dp

    Box(
        modifier = Modifier.fillMaxWidth().height(heroHeight),
        contentAlignment = Alignment.BottomCenter,
    ) {
        Column(
            modifier = Modifier
                .statusBarsPadding()
                .padding(horizontal = 28.dp)
                .padding(top = 24.dp, bottom = 6.dp)
                .widthIn(max = 520.dp)
                .fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            // Brand glyph tile, lifted off the background by a soft halo behind it
            // and finished with a hairline accent ring for a crisp, modern edge.
            Box(contentAlignment = Alignment.Center) {
                Box(
                    modifier = Modifier
                        .size(tileSize + 56.dp)
                        .drawBehind {
                            softGlow(
                                color = c.primaryBright,
                                center = Offset(size.width / 2f, size.height / 2f),
                                radius = size.minDimension * 0.62f,
                                peakAlpha = if (c.isDark) 0.55f else 0.34f,
                            )
                        },
                )
                Box(
                    modifier = Modifier
                        .size(tileSize)
                        .clip(RoundedCornerShape(if (compact) 18.dp else 22.dp))
                        .border(
                            width = 1.dp,
                            color = c.primary.copy(alpha = 0.45f),
                            shape = RoundedCornerShape(if (compact) 18.dp else 22.dp),
                        ),
                    contentAlignment = Alignment.Center,
                ) {
                    TapizLogo(size = tileSize, tile = true)
                }
            }
            Spacer(Modifier.height(20.dp))
            Text(
                title,
                style = if (compact) MaterialTheme.typography.headlineSmall else MaterialTheme.typography.headlineLarge,
                color = c.textPrimary,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(8.dp))
            Text(
                subtitle,
                style = MaterialTheme.typography.bodyLarge,
                color = c.textSecondary,
                textAlign = TextAlign.Center,
            )
        }
    }
}

/** The form card all auth steps sit on — consistent padding + max width. */
@Composable
internal fun AuthFormCard(content: @Composable () -> Unit) {
    GlassCard(
        modifier = Modifier.fillMaxWidth(),
        strong = true,
        contentPadding = androidx.compose.foundation.layout.PaddingValues(24.dp),
    ) {
        content()
    }
}
