package rs.tapizlms.app.ui.gating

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
import androidx.compose.ui.unit.dp
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Small "locked" chip — a lock glyph + plan hint. Placed as the trailing element
 * of a gated item so it reads as "available on a higher plan", not broken.
 */
@Composable
fun LockBadge(modifier: Modifier = Modifier) {
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(8.dp))
            .background(AppColors.cardSubtle)
            .padding(horizontal = 8.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.Lock, contentDescription = "Zaključano", tint = AppColors.textMuted, modifier = Modifier.size(13.dp))
        Spacer(Modifier.width(4.dp))
        Text("Plan", style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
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
                Text(title, style = MaterialTheme.typography.titleMedium, color = titleColor)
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
