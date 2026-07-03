

package rs.tapizlabs.lms.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.Material
import rs.tapizlabs.lms.data.model.MaterialAttachment
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.AttendanceDonut
import rs.tapizlabs.lms.ui.components.ChartLegendRow
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@OptIn(ExperimentalFoundationApi::class, ExperimentalAnimationApi::class)
@Composable
internal fun TimelineRow(session: SessionRow, isLast: Boolean, modifier: Modifier = Modifier) {
    val nodeColor = if (session.attended) AppColors.mint else AppColors.coral
    val railColor = AppColors.stroke
    Row(modifier = modifier.fillMaxWidth().height(androidx.compose.foundation.layout.IntrinsicSize.Min)) {
        // Rail: a centered vertical line drawn behind a node dot.
        Box(
            modifier = Modifier
                .width(24.dp)
                .fillMaxSize()
                .drawBehind {
                    val x = this.size.width / 2
                    val nodeY = 22.dp.toPx() + 5.dp.toPx()  // card vertical pad + half node
                    // Connector up to the previous row (always; a stub at the very
                    // top reads fine for in-month continuity).
                    drawLine(
                        color = railColor,
                        start = Offset(x, 0f),
                        end = Offset(x, nodeY),
                        strokeWidth = 2.dp.toPx(),
                    )
                    // Connector down to the next row (omit on the last entry).
                    if (!isLast) {
                        drawLine(
                            color = railColor,
                            start = Offset(x, nodeY),
                            end = Offset(x, this.size.height),
                            strokeWidth = 2.dp.toPx(),
                        )
                    }
                },
            contentAlignment = Alignment.TopCenter,
        ) {
            Box(
                modifier = Modifier
                    .padding(top = 22.dp)
                    .size(10.dp)
                    .clip(RoundedCornerShape(50))
                    .background(nodeColor),
            )
        }
        Spacer(Modifier.width(10.dp))
        Box(Modifier.weight(1f).padding(vertical = 5.dp)) {
            SessionCard(session)
        }
    }
}

@Composable
internal fun SessionCard(session: SessionRow) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text("#${session.sessionNumber}", color = AppColors.primary, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                // Title = the session type ("Računarske vežbe", "Predavanja", …).
                Text(
                    session.sessionType?.takeIf { it.isNotBlank() }?.let { strings.sessionTypeLabel(it) } ?: strings.terminNumberLabel(session.sessionNumber),
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                )
                // Subtitle = when the student was actually recorded (date + time).
                val stamp = DateFormat.dateTime(session.recordedAt)
                if (stamp.isNotBlank()) {
                    Text(
                        if (session.attended) "${strings.terminRecordedPrefix} · $stamp" else stamp,
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                    )
                }
            }
            if (session.attended) StatusChip(strings.attendancePresent, ChipTone.Success)
            else StatusChip(strings.attendanceAbsent, ChipTone.Danger)
        }
    }
}
