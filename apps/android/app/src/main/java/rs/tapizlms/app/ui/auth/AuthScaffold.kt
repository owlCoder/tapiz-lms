package rs.tapizlms.app.ui.auth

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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.ui.Alignment
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.TapizLogo
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Shared auth page shell — the "split hero + form" layout: a branded hero panel
 * with a softly drifting accent glow on top, and the actual form on a card below.
 * Both login and register compose into this so the brand surface stays identical.
 *
 * The hero animation is a single, GPU-cheap radial gradient whose center drifts on
 * one infinite transition (no per-frame allocations beyond the brush) — deliberately
 * slow and subtle so it reads as "alive" without ever competing with the form or
 * tripping the `prefers-reduced-motion` spirit of the Soft / iOS language.
 */
@Composable
internal fun AuthScaffold(
    title: String,
    subtitle: String,
    heroCompact: Boolean = false,
    content: @Composable () -> Unit,
) {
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
                .padding(top = 24.dp, bottom = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            content()
        }
    }
}

@Composable
private fun AuthHero(title: String, subtitle: String, compact: Boolean) {
    val c = AppColors
    // Slow drift of the glow center, looping smoothly back and forth.
    val transition = rememberInfiniteTransition(label = "authHero")
    val drift by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(7000, easing = androidx.compose.animation.core.LinearEasing), RepeatMode.Reverse),
        label = "authHeroDrift",
    )

    val heroHeight = if (compact) 232.dp else 300.dp
    val glowAlpha = if (c.isDark) 0.42f else 0.30f

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(heroHeight)
            .drawBehind {
                // Base brand wash.
                drawRect(
                    Brush.verticalGradient(
                        listOf(
                            c.primary.copy(alpha = if (c.isDark) 0.16f else 0.12f),
                            Color.Transparent,
                        )
                    )
                )
                // Drifting accent glow — center slides across the top third.
                val cx = size.width * (0.30f + 0.40f * drift)
                val cy = size.height * (0.34f + 0.10f * drift)
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(c.primaryBright.copy(alpha = glowAlpha), Color.Transparent),
                        center = Offset(cx, cy),
                        radius = size.width * 0.7f,
                    ),
                    radius = size.width * 0.7f,
                    center = Offset(cx, cy),
                )
                // Faint second glow, opposite drift, for depth.
                val cx2 = size.width * (0.78f - 0.34f * drift)
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(c.primary.copy(alpha = glowAlpha * 0.55f), Color.Transparent),
                        center = Offset(cx2, size.height * 0.62f),
                        radius = size.width * 0.55f,
                    ),
                    radius = size.width * 0.55f,
                    center = Offset(cx2, size.height * 0.62f),
                )
            },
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
            // Brand glyph tile — the launcher-style cyan tile, given a soft ring.
            Box(
                modifier = Modifier
                    .size(if (compact) 60.dp else 72.dp)
                    .clip(RoundedCornerShape(if (compact) 18.dp else 22.dp)),
                contentAlignment = Alignment.Center,
            ) {
                TapizLogo(size = if (compact) 60.dp else 72.dp, tile = true)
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
