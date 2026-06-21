

package site.tapiz.student.ui.home

import site.tapiz.student.ui.theme.AppColors
import site.tapiz.student.ui.theme.Motion
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.background
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Campaign
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.core.DateFormat
import site.tapiz.student.data.model.Subject
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.AttendanceDonut
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.Refreshable
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.StatusChip
import java.time.LocalDate

@Composable
internal fun QuickAction(label: String, icon: ImageVector, modifier: Modifier = Modifier, onClick: () -> Unit) {
    GlassCard(modifier = modifier, onClick = onClick, contentPadding = androidx.compose.foundation.layout.PaddingValues(vertical = 16.dp)) {
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier.size(42.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = label, tint = AppColors.primary) }
            Spacer(Modifier.height(9.dp))
            Text(label, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary)
        }
    }
}

@Composable
internal fun AgendaCard(item: AgendaItem, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(46.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text("#${item.sessionNumber}", color = AppColors.primary, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(item.subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                // Session type + the time it was recorded — concrete evidence.
                val time = DateFormat.time(item.recordedAt)
                Text(
                    listOfNotNull(item.sessionType, time.takeIf { it.isNotBlank() })
                        .joinToString(" · ").ifBlank { item.subject.code },
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            // Every agenda entry is an attended session.
            StatusChip("Prisutan", ChipTone.Success)
        }
    }
}

@Composable
fun SubjectRow(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(2.dp))
                Text(
                    listOfNotNull(subject.code.ifBlank { null }, subject.academicYear.ifBlank { null }).joinToString(" · "),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.size(22.dp),
            )
        }
    }
}

/** The ISO timestamp may be null; match it to a calendar day by its date prefix. */
internal fun sameDay(iso: String?, day: LocalDate): Boolean =
    DateFormat.localDate(iso) == day

/** Small pill toggle that expands/collapses the month view. */
@Composable
internal fun ExpandToggle(expanded: Boolean, onToggle: () -> Unit) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(AppColors.accentSoft)
            .clickableNoRipple(onToggle)
            .padding(horizontal = 12.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            if (expanded) "Sažmi" else "Mesec",
            style = MaterialTheme.typography.labelSmall,
            color = AppColors.primary,
            fontWeight = FontWeight.SemiBold,
        )
        Icon(
            if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
            contentDescription = null,
            tint = AppColors.primary,
            modifier = Modifier.size(16.dp),
        )
    }
}
