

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
internal fun OverviewCard(attended: Int, sessions: Int, subjects: Int) {
    val c = AppColors
    val missed = (sessions - attended).coerceAtLeast(0)
    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AttendanceDonut(attended = attended, missed = missed)
            Column(Modifier.padding(start = 18.dp).weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                MiniStat(Icons.Outlined.CheckCircle, "$attended / $sessions", "Evidentirano", c.primary)
                MiniStat(Icons.AutoMirrored.Outlined.MenuBook, subjects.toString(), "Predmeta", c.mint)
            }
        }
    }
}

@Composable
internal fun MiniStat(icon: ImageVector, value: String, label: String, tint: Color) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier.size(34.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) { Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(18.dp)) }
        Column(Modifier.padding(start = 10.dp)) {
            Text(value, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
        }
    }
}

/** Eyebrow greeting by time of day. */
internal fun greetingEyebrow(now: java.time.LocalTime = java.time.LocalTime.now()): String = when (now.hour) {
    in 5..11 -> "DOBRO JUTRO"
    in 12..17 -> "DOBAR DAN"
    in 18..21 -> "DOBRO VEČE"
    else -> "DOBRO DOŠAO"
}

/** "subota, 21.06.2026." — lowercase weekday + date, in Serbian. */
internal fun todayLabel(today: LocalDate = LocalDate.now()): String {
    val days = listOf("ponedeljak", "utorak", "sreda", "četvrtak", "petak", "subota", "nedelja")
    val name = days.getOrElse(today.dayOfWeek.value - 1) { "" }
    return "$name, ${DateFormat.date(today.toString())}".trimStart(',', ' ')
}

/**
 * Dashboard "latest activity" hero: the most recent recorded session with a
 * relative-day label, tappable through to its subject. Replaces a fake
 * "upcoming" countdown — the LMS has no scheduled future sessions, only the
 * attendance log, so we surface what genuinely just happened.
 */
@Composable
internal fun LatestActivityCard(item: AgendaItem, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick, strong = true) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(46.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Schedule, contentDescription = null, tint = AppColors.primary) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text("NAJNOVIJA AKTIVNOST", style = MaterialTheme.typography.labelSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(2.dp))
                Text(item.subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1)
                val rel = DateFormat.relativeDay(item.recordedAt)
                val time = DateFormat.time(item.recordedAt)
                Text(
                    listOfNotNull(item.sessionType, rel.takeIf { it.isNotBlank() }, time.takeIf { it.isNotBlank() })
                        .joinToString(" · "),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            StatusChip("Prisutan", ChipTone.Success)
        }
    }
}

/** Per-subject attendance progress bars; at-risk subjects warm to coral. */
@Composable
internal fun AttendanceBars(rows: List<SubjectAttendance>, onOpen: (Subject) -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            rows.forEach { row ->
                val tint = if (row.atRisk) AppColors.coral else AppColors.primary
                val animated by animateFloatAsState(targetValue = row.ratio, animationSpec = tween(700), label = "attBar")
                Column(
                    modifier = Modifier.fillMaxWidth().clickableNoRipple { onOpen(row.subject) },
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            row.subject.name,
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                            modifier = Modifier.weight(1f),
                        )
                        Spacer(Modifier.size(8.dp))
                        Text(
                            "${row.attended}/${row.total}",
                            style = MaterialTheme.typography.labelMedium,
                            color = tint,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(7.dp)
                            .clip(RoundedCornerShape(50))
                            .background(AppColors.cardSubtle),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(animated)
                                .height(7.dp)
                                .clip(RoundedCornerShape(50))
                                .background(tint),
                        )
                    }
                }
            }
        }
    }
}

/** Compact scores preview → taps through to "Moji poeni". */
@Composable
internal fun ScoresPreviewCard(subjects: Int, sheets: Int, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(46.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.EmojiEvents, contentDescription = null, tint = AppColors.primary) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text("Moji poeni", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(2.dp))
                Text(
                    "$subjects ${pluralPredmet(subjects)} · $sheets ${pluralLista(sheets)}",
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

internal fun pluralPredmet(n: Int) = if (n == 1) "predmet" else "predmeta"
internal fun pluralLista(n: Int) = if (n == 1) "lista" else "lista"
