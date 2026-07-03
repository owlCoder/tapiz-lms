

package rs.tapizlabs.lms.ui.home

import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.foundation.layout.offset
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
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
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
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.AttendanceDonut
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import java.time.LocalDate

@Composable
internal fun OverviewCard(attended: Int, sessions: Int, subjects: Int) {
    val c = AppColors
    val strings = LocalStrings.current
    val missed = (sessions - attended).coerceAtLeast(0)
    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Box(Modifier.fillMaxSize()) {
            // Oversized decorative doodle bleeding off the bottom-right corner — low-alpha,
            // clipped to the card, well behind the Row content below it.
            Icon(
                Icons.Outlined.CheckCircle,
                contentDescription = null,
                tint = c.primary.copy(alpha = if (c.isDark) 0.16f else 0.08f),
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .offset(x = 16.dp, y = 18.dp)
                    .size(84.dp)
                    .rotate(-12f),
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                AttendanceDonut(attended = attended, missed = missed)
                Column(Modifier.padding(start = 18.dp).weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    MiniStat(Icons.Outlined.CheckCircle, "$attended / $sessions", strings.homeRecordedLabel, c.primary)
                    MiniStat(Icons.AutoMirrored.Outlined.MenuBook, subjects.toString(), strings.homeSubjectsCountLabel, c.mint)
                }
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
@Composable
internal fun greetingEyebrow(now: java.time.LocalTime = java.time.LocalTime.now(), strings: Strings = LocalStrings.current): String = when (now.hour) {
    in 5..11 -> strings.greetingMorning
    in 12..17 -> strings.greetingAfternoon
    in 18..21 -> strings.greetingEvening
    else -> strings.greetingNight
}

/** "subota, 21.06.2026." — lowercase weekday + date. */
@Composable
internal fun todayLabel(today: LocalDate = LocalDate.now(), strings: Strings = LocalStrings.current): String {
    val days = listOf(
        strings.homeWeekdayMonday, strings.homeWeekdayTuesday, strings.homeWeekdayWednesday,
        strings.homeWeekdayThursday, strings.homeWeekdayFriday, strings.homeWeekdaySaturday, strings.homeWeekdaySunday,
    )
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
                Text(item.subject.name, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                val rel = DateFormat.relativeDay(item.recordedAt)
                val time = DateFormat.time(item.recordedAt)
                Text(
                    listOfNotNull(
                        item.subject.academicYear.ifBlank { null },
                        item.sessionType?.ifBlank { null }?.let { LocalStrings.current.sessionTypeLabel(it) },
                        rel.takeIf { it.isNotBlank() },
                        time.takeIf { it.isNotBlank() },
                    )
                        .joinToString(" · "),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            StatusChip(LocalStrings.current.attendancePresent, ChipTone.Success)
        }
    }
}

/** Per-subject attendance progress bars; at-risk subjects warm to coral. */
@Composable
internal fun AttendanceBars(rows: List<SubjectAttendance>, onOpen: (Subject) -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
            rows.forEach { row ->
                val tint = if (row.atRisk) AppColors.coral else AppColors.primary
                val pct = (row.ratio * 100).toInt()
                // Animate the fill from 0 → ratio when it first appears (and on change),
                // so each bar visibly "fills up" rather than snapping to its width.
                val fill = remember(row.subject.id) { Animatable(0f) }
                LaunchedEffect(row.subject.id, row.ratio) {
                    fill.animateTo(row.ratio, tween(durationMillis = 900, easing = FastOutSlowInEasing))
                }
                val animated = fill.value
                Column(
                    modifier = Modifier.fillMaxWidth().clickableNoRipple { onOpen(row.subject) },
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            row.subject.name,
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f),
                        )
                        Text(
                            "$pct%",
                            style = MaterialTheme.typography.titleSmall,
                            color = tint,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    // Track + animated fill (gradient for a touch more depth).
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(9.dp)
                            .clip(RoundedCornerShape(50))
                            .background(AppColors.cardSubtle),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(animated.coerceAtLeast(0.02f))
                                .height(9.dp)
                                .clip(RoundedCornerShape(50))
                                .background(
                                    androidx.compose.ui.graphics.Brush.horizontalGradient(
                                        listOf(tint.copy(alpha = 0.7f), tint),
                                    ),
                                ),
                        )
                    }
                    Text(
                        strings.homeAttendedOfTotalFormat(row.attended, row.total),
                        style = MaterialTheme.typography.labelSmall,
                        color = AppColors.textMuted,
                    )
                }
            }
        }
    }
}
