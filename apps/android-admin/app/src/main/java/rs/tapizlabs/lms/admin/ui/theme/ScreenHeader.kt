package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Extra bottom padding every scrollable/list screen needs so its last item
 * clears the floating glass [rs.tapizlabs.lms.admin.ui.navigation.MainScaffold]
 * nav bar (88dp bar height + its bottom margin) instead of being tucked under it.
 */
val NavBarClearance = 116.dp

/**
 * Standard secondary-screen header: compact top gap + [MaterialTheme.typography.headlineMedium]
 * title (not [MaterialTheme.typography.displayMedium] — that's reserved for the dashboard/hub
 * landing screens). Every pushed/tab screen below the top level (Audit, Users, News, Maintenance,
 * Profile, ...) should use this instead of hand-rolling its own `Spacer` + `Text` pair, so header
 * height stays consistent across the app.
 *
 * Pass [onBack] for any screen reached by pushing a route (e.g. from
 * [rs.tapizlabs.lms.admin.ui.navigation.ManagementHubScreen]) so the user always has an
 * in-app way back — leave it null only for the five root bottom-tab destinations
 * (Home/Billing/Licenses/Management/Profile), which have no "back" of their own.
 */
@Composable
fun ScreenHeader(
    title: String,
    subtitle: String? = null,
    onBack: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
    trailing: @Composable (() -> Unit)? = null,
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Spacer(Modifier.height(Spacing.lg))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Row(
                modifier = Modifier.weight(1f),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
            ) {
                if (onBack != null) {
                    IconButton(onClick = onBack, modifier = Modifier.offset(x = -Spacing.sm)) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Nazad", tint = AppColors.textPrimary)
                    }
                }
                Text(title, style = MaterialTheme.typography.headlineMedium, color = AppColors.textPrimary)
            }
            trailing?.invoke()
        }
        if (subtitle != null) {
            Spacer(Modifier.height(Spacing.xs))
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, modifier = if (onBack != null) Modifier.padding(start = 48.dp) else Modifier)
        }
    }
}

/**
 * Header for sheet-hosted screens (content shown inside [rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet],
 * never pushed as a full-screen route) — compact circular icon-chip + title/subtitle row, matching
 * `tapiz-boards/android`'s `SheetHeader` shape. Deliberately has **no** back arrow and **no** trailing
 * slot: exiting the whole sheet is handled generically by the sheet's own scrim-tap/swipe-down/system
 * back (a header arrow was tried 2026-07-02 and looked wrong), and any "add new" action belongs in the
 * screen's content area instead of being stretched into this header row. Use [ScreenHeader] instead for
 * the five real root bottom-tab screens that still own a full screen.
 */
@Composable
fun SheetHeader(
    icon: ImageVector,
    title: String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(AppColors.hero.copy(alpha = 0.12f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = AppColors.accentOnSurface,
                modifier = Modifier.size(22.dp),
            )
        }

        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = title,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
                fontSize = 17.sp,
            )
            if (subtitle != null) {
                Text(
                    text = subtitle,
                    color = AppColors.textSecondary,
                    fontSize = 12.sp,
                )
            }
        }
    }
}
