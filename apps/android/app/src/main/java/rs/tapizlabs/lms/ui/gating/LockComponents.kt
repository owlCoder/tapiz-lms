package rs.tapizlabs.lms.ui.gating

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Small "locked" chip — a lock glyph + plan hint. Placed as the trailing element
 * of a gated item so it reads as "available on a higher plan", not broken.
 */
@Composable
fun LockBadge(modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(AppColors.cardSubtle)
            .padding(horizontal = 8.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.Lock, contentDescription = strings.gatingLockedDescription, tint = AppColors.textMuted, modifier = Modifier.size(13.dp))
        Spacer(Modifier.width(4.dp))
        Text(strings.gatingPlanLabel, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
    }
}

/**
 * Inline locked panel for a gated area (e.g. a subject tab whose feature isn't in
 * the plan). Shows a lock, an explanation, and an "učlani se" tap that opens the
 * upsell. Visible-but-locked, never hidden — matches the web.
 */
@Composable
fun LockedPanel(
    title: String,
    subtitle: String,
    onUpsell: () -> Unit,
    modifier: Modifier = Modifier,
) {
    GlassCard(modifier = modifier.fillMaxWidth(), onClick = onUpsell) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(vertical = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(
                modifier = Modifier.size(52.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.cardSubtle),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Lock, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(26.dp)) }
            Spacer(Modifier.size(12.dp))
            Text(title, style = MaterialTheme.typography.titleMedium, color = AppColors.textSecondary)
            Spacer(Modifier.size(4.dp))
            Text(
                subtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
                textAlign = TextAlign.Center,
            )
        }
    }
}

/**
 * A nav row that gates on a feature: when unlocked it behaves like a normal row
 * ([onClick]); when locked it greys out (muted text + lock icon chip) and taps
 * route to [onLocked] (an upsell), never the destination. Mirrors the web
 * `DesktopSidebarNavItem` lock pattern — visible but locked, never hidden.
 */
@Composable
fun LockableNavRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    unlocked: Boolean,
    onClick: () -> Unit,
    onLocked: () -> Unit,
    modifier: Modifier = Modifier,
    /** Optional count shown as a small superscript primary badge after the title. */
    count: Int? = null,
) {
    val titleColor = if (unlocked) AppColors.textPrimary else AppColors.textMuted
    val iconTint = if (unlocked) AppColors.primary else AppColors.textMuted
    val iconBg = if (unlocked) AppColors.accentSoft else AppColors.cardSubtle

    GlassCard(modifier = modifier.fillMaxWidth(), onClick = if (unlocked) onClick else onLocked) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(iconBg),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Row(verticalAlignment = Alignment.Top) {
                    Text(title, style = MaterialTheme.typography.titleMedium, color = titleColor)
                    if (count != null) {
                        Spacer(Modifier.size(4.dp))
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(AppColors.primary)
                                .padding(horizontal = 6.dp, vertical = 1.dp),
                        ) {
                            Text(
                                count.toString(),
                                style = MaterialTheme.typography.labelSmall,
                                color = AppColors.onPrimary,
                                fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
                            )
                        }
                    }
                }
                Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            if (unlocked) {
                Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
            } else {
                LockBadge()
            }
        }
    }
}
