package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors

/** One entry in a [RowActionsMenu]: icon + label, an optional destructive [tint]. */
data class RowAction(
    val label: String,
    val icon: ImageVector,
    val onClick: () -> Unit,
    val tint: Color? = null,
)

/**
 * Single "..." trigger opening a themed dropdown of row actions (view / edit /
 * delete, etc.) — mirrors web's `ActionMenu`. Rounded card surface with a
 * hairline border and elevation, matching [GlassCard]'s Ink & Ember recipe,
 * instead of Material's flat default `DropdownMenu` chrome.
 */
@Composable
fun RowActionsMenu(actions: List<RowAction>, contentDescription: String? = null) {
    val c = AppColors
    var expanded by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(12.dp)
    Box {
        CircleIconButton(Icons.Outlined.MoreVert, onClick = { expanded = true }, contentDescription = contentDescription ?: rs.tapizlabs.lms.ui.i18n.LocalStrings.current.actionMore)
        DropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            shape = shape,
            containerColor = c.card,
            tonalElevation = 0.dp,
            shadowElevation = 8.dp,
            modifier = Modifier.border(1.dp, c.stroke, shape),
        ) {
            actions.forEach { action ->
                val tint = action.tint ?: c.textPrimary
                DropdownMenuItem(
                    text = { Text(action.label, color = tint) },
                    leadingIcon = { Icon(action.icon, contentDescription = null, tint = tint) },
                    onClick = { expanded = false; action.onClick() },
                )
            }
        }
    }
}
