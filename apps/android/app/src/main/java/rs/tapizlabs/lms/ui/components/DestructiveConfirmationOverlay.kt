package rs.tapizlabs.lms.ui.components

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.testTag
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Shared last-chance confirmation for destructive assistant actions. */
@Composable
fun DestructiveConfirmationOverlay(
    visible: Boolean,
    title: String,
    message: String,
    confirmText: String,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
    loading: Boolean = false,
) {
    BackHandler(enabled = visible) { onDismiss() }
    val strings = LocalStrings.current
    SheetOverlay(
        visible = visible,
        title = title,
        onDismiss = onDismiss,
        heightFraction = null,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.coral.copy(alpha = 0.14f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Outlined.WarningAmber, contentDescription = null, tint = AppColors.coral, modifier = Modifier.size(22.dp))
                }
                Text(
                    message,
                    modifier = Modifier.padding(start = 12.dp).weight(1f),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                )
            }
            Text(
                strings.destructiveActionAppliesImmediately,
                style = MaterialTheme.typography.labelMedium,
                color = AppColors.textMuted,
                fontWeight = FontWeight.Medium,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                GlassGhostButton(
                    text = strings.actionCancel,
                    icon = Icons.Outlined.Close,
                    onClick = onDismiss,
                    enabled = !loading,
                    modifier = Modifier.weight(1f),
                )
                GlassDangerButton(
                    text = confirmText,
                    icon = Icons.Outlined.WarningAmber,
                    onClick = onConfirm,
                    enabled = !loading,
                    loading = loading,
                    modifier = Modifier.weight(1f).testTag("destructive-confirm-action"),
                )
            }
        }
    }
}

/**
 * Neutral, non-destructive confirmation (e.g. self-enrolling into a subject). Same
 * bottom-sheet shape as [DestructiveConfirmationOverlay] but primary-tinted with a
 * positive confirm button, so a benign action doesn't read as a warning.
 */
@Composable
fun ConfirmActionOverlay(
    visible: Boolean,
    title: String,
    message: String,
    confirmText: String,
    icon: ImageVector = Icons.Outlined.Check,
    loading: Boolean = false,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
) {
    BackHandler(enabled = visible) { onDismiss() }
    val strings = LocalStrings.current
    SheetOverlay(
        visible = visible,
        title = title,
        onDismiss = onDismiss,
        heightFraction = null,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp))
                }
                Text(
                    message,
                    modifier = Modifier.padding(start = 12.dp).weight(1f),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                GlassGhostButton(
                    text = strings.actionCancel,
                    icon = Icons.Outlined.Close,
                    onClick = onDismiss,
                    modifier = Modifier.weight(1f),
                )
                GlassButton(
                    text = confirmText,
                    icon = Icons.Outlined.Check,
                    loading = loading,
                    onClick = onConfirm,
                    modifier = Modifier.weight(1f).testTag("confirm-action"),
                )
            }
        }
    }
}
