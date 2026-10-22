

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
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.material.icons.outlined.History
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
import androidx.compose.ui.platform.testTag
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
internal fun QuizRow(quiz: rs.tapizlabs.lms.data.model.QuizSummary, onClick: () -> Unit, onHistory: () -> Unit) {
    val open = quiz.status == "open"
    val strings = LocalStrings.current
    rs.tapizlabs.lms.ui.components.ContentCard(Modifier.testTag("quiz-row:${quiz.id}")) {
        Text(quiz.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
        StatusChip(if (open) strings.quizOpenStatus else strings.quizClosedStatus, if (open) ChipTone.Success else ChipTone.Muted)
        Text(strings.quizQuestionsCountFormat(quiz.questionCount) + (quiz.durationMinutes?.let { " · ${strings.quizMinutesFormat(it)}" } ?: ""),
            style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            rs.tapizlabs.lms.ui.components.GlassButton(strings.quizStartAction, onClick,
                icon = Icons.Outlined.Quiz, enabled = open, modifier = Modifier.weight(1f).fillMaxHeight().testTag("quiz-start:${quiz.id}"))
            rs.tapizlabs.lms.ui.components.GlassGhostButton(strings.quizHistory.title, onHistory,
                icon = Icons.Outlined.History, modifier = Modifier.weight(1f).fillMaxHeight().testTag("quiz-history-open:${quiz.id}"))
        }
    }
}

@Composable
internal fun SlotRow(
    slot: rs.tapizlabs.lms.data.model.OfficeHoursSlot,
    booked: Boolean,
    busy: Boolean,
    onToggle: () -> Unit,
) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Schedule, contentDescription = null, tint = AppColors.primary) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(formatSlotTime(slot.startsAt, slot.endsAt, strings.officeHoursSlotDefault), style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                val sub = listOfNotNull(
                    slot.location.takeIf { it.isNotBlank() },
                    strings.officeHoursSeatsFormat(slot.bookingCount, slot.maxBookings).takeIf { slot.maxBookings > 0 },
                ).joinToString(" · ")
                if (sub.isNotBlank()) {
                    Text(sub, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, maxLines = 1)
                }
            }
            when {
                busy -> CircularProgressIndicator(color = AppColors.primary, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                booked -> SlotAction(strings.officeHoursCancelAction, Icons.Outlined.Close, AppColors.coral, onToggle)
                slot.isFull -> StatusChip(strings.officeHoursFullStatus, ChipTone.Muted)
                else -> SlotAction(strings.officeHoursBookAction, Icons.Outlined.Check, AppColors.primary, onToggle)
            }
        }
    }
}

@Composable
internal fun SlotAction(text: String, icon: ImageVector, color: Color, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(color.copy(alpha = 0.12f))
            .clickableNoRipple(onClick)
            .padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(16.dp))
        Spacer(Modifier.size(4.dp))
        Text(text, style = MaterialTheme.typography.labelMedium, color = color, fontWeight = FontWeight.SemiBold)
    }
}

/** "Pon 21.06. 10:00–11:00" from ISO timestamps; tolerant of missing time. */
internal fun formatSlotTime(startsAt: String?, endsAt: String?, unknownLabel: String = "Termin"): String {
    val start = startsAt ?: return unknownLabel
    val date = start.take(10).split("-").let { if (it.size == 3) "${it[2]}.${it[1]}." else start.take(10) }
    val from = start.drop(11).take(5)
    val to = endsAt?.drop(11)?.take(5)
    val time = listOfNotNull(from.takeIf { it.length == 5 }, to?.takeIf { it.length == 5 }).joinToString("–")
    return listOf(date, time).filter { it.isNotBlank() }.joinToString(" ")
}

@Composable
internal fun MaterialRow(
    material: Material,
    downloading: Set<Int>,
    onDownload: (MaterialAttachment) -> Unit,
) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.Description, contentDescription = null, tint = AppColors.primary) }
                Column(Modifier.padding(start = 14.dp).weight(1f)) {
                    Text(material.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                    material.description?.takeIf { it.isNotBlank() }?.let {
                        Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 2)
                    }
                }
            }
            material.attachments.forEach { att ->
                AttachmentRow(
                    att = att,
                    isDownloading = att.id in downloading,
                    onClick = { onDownload(att) },
                )
            }
        }
    }
}

@Composable
internal fun AttachmentRow(att: MaterialAttachment, isDownloading: Boolean, onClick: () -> Unit) {
    val strings = LocalStrings.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 10.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.cardSubtle)
            .clickableNoRipple { if (!isDownloading) onClick() }
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.AttachFile, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
        Column(Modifier.padding(start = 10.dp).weight(1f)) {
            Text(
                att.fileName.ifBlank { strings.attachmentDefaultName },
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
                maxLines = 1,
            )
            att.sizeBytes?.let {
                Text(formatBytes(it), style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
            }
        }
        if (isDownloading) {
            CircularProgressIndicator(color = AppColors.primary, strokeWidth = 2.dp, modifier = Modifier.size(18.dp))
        } else {
            Icon(Icons.Outlined.Download, contentDescription = strings.attachmentDownloadDescription, tint = AppColors.textMuted, modifier = Modifier.size(20.dp))
        }
    }
}

/** Human-readable file size. */
internal fun formatBytes(bytes: Long): String = when {
    bytes >= 1_048_576 -> "%.1f MB".format(bytes / 1_048_576.0)
    bytes >= 1024 -> "%.0f KB".format(bytes / 1024.0)
    else -> "$bytes B"
}
