package rs.tapizlabs.lms.ui.navigation

import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.platform.LocalDensity
import dev.chrisbanes.haze.HazeState
import rs.tapizlabs.lms.ui.components.buttonClick
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Native counterpart of the web mobile bar: stable labels, neutral selection and raised QR. */
@Composable
fun GlassBottomBar(
    current: String,
    tabs: List<TabItem>,
    onSelect: (String) -> Unit,
    @Suppress("UNUSED_PARAMETER") hazeState: HazeState,
    modifier: Modifier = Modifier,
    onScan: (() -> Unit)? = null,
) {
    val c = AppColors
    val labelLines = if (LocalDensity.current.fontScale > 1.3f) 2 else 1
    val shape = RoundedCornerShape(16.dp)
    Box(
        modifier.fillMaxWidth().heightIn(min = 88.dp).padding(horizontal = 12.dp),
        contentAlignment = Alignment.BottomCenter,
    ) {
        Row(
            Modifier.fillMaxWidth().selectableGroup()
                .background(c.card, shape)
                .drawBehind {
                    drawRoundRect(
                        c.stroke,
                        cornerRadius = CornerRadius(16.dp.toPx()),
                        style = Stroke(1.dp.toPx()),
                    )
                }
                .padding(horizontal = 5.dp, vertical = 5.dp),
            verticalAlignment = Alignment.Bottom,
        ) {
            tabs.forEachIndexed { index, tab ->
                if (index == tabs.size / 2 && onScan != null) {
                    // Kept in normal layout so large text cannot overlap the raised disc.
                    Column(
                        Modifier.weight(1f).testTag("bottom-scan").buttonClick(onClick = onScan).padding(bottom = 3.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(
                            Modifier.fillMaxWidth().height(36.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Box(
                                Modifier.requiredSize(56.dp)
                                    .offset(y = (-8).dp)
                                    .clip(CircleShape)
                                    .background(c.surfaceInverse),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(
                                    Icons.Outlined.QrCodeScanner,
                                    null,
                                    Modifier.size(25.dp),
                                    tint = c.textInverse,
                                )
                            }
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            LocalStrings.current.attendanceTabScan,
                            color = c.textPrimary,
                            style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 0.sp),
                            modifier = Modifier.fillMaxWidth(),
                            minLines = labelLines,
                            maxLines = 2,
                            textAlign = TextAlign.Center,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
                val selected = current == tab.route
                Column(
                    Modifier.weight(1f).testTag("bottom-tab:${tab.route}")
                        .heightIn(min = 56.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (selected) c.selectedSoft else Color.Transparent)
                        .selectable(selected, interactionSource = remember { MutableInteractionSource() }, indication = null, role = Role.Tab) { onSelect(tab.route) }
                        .padding(horizontal = 3.dp, vertical = 7.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp, Alignment.CenterVertically),
                ) {
                    Icon(
                        tab.icon,
                        null,
                        Modifier.size(22.dp),
                        tint = if (selected) c.textPrimary else c.textMuted,
                    )
                    Text(
                        tab.label,
                        style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 0.sp),
                        modifier = Modifier.fillMaxWidth(),
                        minLines = labelLines,
                        fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                        color = if (selected) c.textPrimary else c.textMuted,
                        maxLines = 2,
                        textAlign = TextAlign.Center,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}
