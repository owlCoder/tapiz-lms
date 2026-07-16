package rs.tapizlabs.lms.ui.calendar

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.EventBusy
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.TextStyle
import java.util.Locale
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.AttendanceRecord
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassDropdown
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusStylePageHeaderRow
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Student "Kalendar": pick a subject, browse a month grid of that subject's
 * attended sessions. Mirrors web's `StudentCalendarPage`/`SessionCalendar`
 * (adapted to Compose) — .ics export stays web-only, not ported here.
 */
@Composable
fun StudentCalendarScreen(
    onBack: () -> Unit,
    vm: StudentCalendarViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current

    LazyColumn(
        modifier = Modifier.fillMaxSize().systemBarsPadding(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 40.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item("header") {
            StatusStylePageHeaderRow(
                title = strings.calendarTitle,
                subtitle = strings.calendarSubtitle,
                onBack = onBack,
                modifier = Modifier.padding(bottom = 8.dp),
            )
        }

        state.error?.let { item { ErrorBanner(it) } }

        item("subject-picker") {
            GlassDropdown(
                options = state.subjects,
                selected = state.selectedSubject,
                onSelect = vm::selectSubject,
                label = { it.name },
                placeholder = strings.calendarSubjectPlaceholder,
                enabled = !state.loadingSubjects,
            )
        }

        when {
            state.loadingSubjects -> item { SkeletonList(count = 3) }

            state.selectedSubject == null -> item {
                EmptyState(
                    title = strings.calendarSelectSubjectTitle,
                    subtitle = strings.calendarSelectSubjectSubtitle,
                    icon = Icons.Outlined.CalendarMonth,
                )
            }

            state.loadingAttendance -> item { SkeletonList(count = 3) }

            state.attendances.isEmpty() -> item {
                EmptyState(
                    title = strings.calendarNoAttendanceTitle,
                    subtitle = strings.calendarNoAttendanceSubtitle,
                    icon = Icons.Outlined.EventBusy,
                )
            }

            else -> {
                item("month-grid") {
                    GlassCard(modifier = Modifier.fillMaxWidth()) {
                        Column {
                            CalendarMonthHeader(
                                month = state.month,
                                sessionCount = state.sessionsThisMonthCount,
                                onPrev = vm::prevMonth,
                                onNext = vm::nextMonth,
                                onToday = vm::goToday,
                            )
                            Spacer(Modifier.height(12.dp))
                            MonthGrid(
                                month = state.month,
                                selectedDay = state.selectedDay,
                                recordsByDay = state.recordsByDay,
                                onSelectDay = vm::selectDay,
                            )
                        }
                    }
                }

                val selected = state.selectedDay
                val dayRecords = selected?.let { state.recordsByDay[it] }.orEmpty()
                if (selected != null && dayRecords.isNotEmpty()) {
                    item("day-detail-header") {
                        Text(
                            strings.calendarDayDetailTitleFormat(DateFormat.date(selected.toString())),
                            style = MaterialTheme.typography.titleMedium,
                            color = AppColors.textPrimary,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                    item("day-detail-card") {
                        GlassCard(modifier = Modifier.fillMaxWidth()) {
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                dayRecords.forEachIndexed { index, record ->
                                    DaySessionRow(record)
                                    if (index != dayRecords.lastIndex) {
                                        Box(
                                            Modifier
                                                .fillMaxWidth()
                                                .height(1.dp)
                                                .background(AppColors.stroke),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CalendarMonthHeader(
    month: YearMonth,
    sessionCount: Int,
    onPrev: () -> Unit,
    onNext: () -> Unit,
    onToday: () -> Unit,
) {
    val strings = LocalStrings.current
    val locale = Locale.forLanguageTag("sr-Latn")
    val isCurrentMonth = month == YearMonth.now()

    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
        Text(
            "${month.month.getDisplayName(TextStyle.FULL, locale).replaceFirstChar { it.uppercase() }} ${month.year}",
            style = MaterialTheme.typography.titleMedium,
            color = AppColors.textPrimary,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.weight(1f),
        )
        if (!isCurrentMonth) {
            Text(
                strings.calendarTodayAction,
                style = MaterialTheme.typography.labelLarge,
                color = AppColors.primary,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.clickableNoRipple(onToday).padding(horizontal = 8.dp, vertical = 4.dp),
            )
        }
        RoundNavButton(Icons.AutoMirrored.Outlined.KeyboardArrowLeft, onPrev)
        Spacer(Modifier.size(8.dp))
        RoundNavButton(Icons.AutoMirrored.Outlined.KeyboardArrowRight, onNext)
    }
    Spacer(Modifier.height(4.dp))
    Text(
        if (sessionCount > 0) strings.calendarSessionsThisMonthFormat(sessionCount) else strings.calendarNoSessionsThisMonth,
        style = MaterialTheme.typography.bodySmall,
        color = AppColors.textMuted,
    )
}

@Composable
private fun RoundNavButton(icon: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .size(34.dp)
            .clip(CircleShape)
            .background(AppColors.cardSubtle)
            .clickableNoRipple(onClick),
        contentAlignment = Alignment.Center,
    ) { Icon(icon, contentDescription = null, tint = AppColors.textPrimary, modifier = Modifier.size(20.dp)) }
}

@Composable
private fun MonthGrid(
    month: YearMonth,
    selectedDay: LocalDate?,
    recordsByDay: Map<LocalDate, List<AttendanceRecord>>,
    onSelectDay: (LocalDate) -> Unit,
) {
    val strings = LocalStrings.current
    val today = LocalDate.now()

    // Weekday header (Mon..Sun) — reuses the existing month-calendar dictionary.
    Row(Modifier.fillMaxWidth()) {
        listOf(
            strings.monthCalMon, strings.monthCalTue, strings.monthCalWed,
            strings.monthCalThu, strings.monthCalFri, strings.monthCalSat, strings.monthCalSun,
        ).forEach { d ->
            Text(
                d,
                style = MaterialTheme.typography.labelSmall,
                color = AppColors.textMuted,
                textAlign = TextAlign.Center,
                modifier = Modifier.weight(1f),
            )
        }
    }
    Spacer(Modifier.height(8.dp))

    // Leading/trailing days from adjacent months fill out full weeks, dimmed.
    val first = month.atDay(1)
    val lead = first.dayOfWeek.value - 1 // Mon = 0
    val daysInMonth = month.lengthOfMonth()
    val totalCells = lead + daysInMonth
    val rows = (totalCells + 6) / 7
    val prevMonth = month.minusMonths(1)
    val nextMonth = month.plusMonths(1)

    for (r in 0 until rows) {
        Row(Modifier.fillMaxWidth()) {
            for (col in 0 until 7) {
                val cellIndex = r * 7 + col
                val dayOffset = cellIndex - lead
                val date = when {
                    dayOffset < 0 -> prevMonth.atDay(prevMonth.lengthOfMonth() + dayOffset + 1)
                    dayOffset >= daysInMonth -> nextMonth.atDay(dayOffset - daysInMonth + 1)
                    else -> month.atDay(dayOffset + 1)
                }
                val isCurrentMonth = dayOffset in 0 until daysInMonth
                Box(Modifier.weight(1f).aspectRatio(1f).padding(2.dp), contentAlignment = Alignment.Center) {
                    DayCell(
                        date = date,
                        isCurrentMonth = isCurrentMonth,
                        isToday = date == today,
                        isSelected = date == selectedDay,
                        hasAttendance = date in recordsByDay,
                        onClick = { if (isCurrentMonth) onSelectDay(date) },
                    )
                }
            }
        }
    }
}

@Composable
private fun DayCell(
    date: LocalDate,
    isCurrentMonth: Boolean,
    isToday: Boolean,
    isSelected: Boolean,
    hasAttendance: Boolean,
    onClick: () -> Unit,
) {
    val shape = RoundedCornerShape(12.dp)
    val alpha = if (isCurrentMonth) 1f else 0.35f
    Box(
        modifier = Modifier
            .fillMaxSize()
            .clip(shape)
            .background(
                when {
                    isToday -> AppColors.primary
                    isSelected -> AppColors.accentSoft
                    else -> Color.Transparent
                },
            )
            .then(if (isCurrentMonth) Modifier.clickableNoRipple(onClick) else Modifier),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                date.dayOfMonth.toString(),
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = if (isToday || isSelected) FontWeight.Bold else FontWeight.Normal,
                color = when {
                    isToday -> AppColors.onPrimary
                    isSelected -> AppColors.primary
                    else -> AppColors.textPrimary.copy(alpha = alpha)
                },
            )
            Box(
                modifier = Modifier
                    .padding(top = 2.dp)
                    .size(4.dp)
                    .clip(CircleShape)
                    .background(
                        if (hasAttendance) (if (isToday) AppColors.onPrimary else AppColors.mint)
                        else Color.Transparent,
                    ),
            )
        }
    }
}

@Composable
private fun DaySessionRow(record: AttendanceRecord) {
    val strings = LocalStrings.current
    val session = record.session
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
        Box(
            modifier = Modifier
                .size(8.dp)
                .clip(CircleShape)
                .background(AppColors.mint),
        )
        Spacer(Modifier.size(10.dp))
        Column(Modifier.weight(1f)) {
            Text(
                session?.sessionType ?: strings.calendarSubjectPlaceholder,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
                maxLines = 1,
            )
            if (session != null) {
                Text(
                    strings.calendarSessionNumberFormat(session.sessionNumber),
                    style = MaterialTheme.typography.labelSmall,
                    color = AppColors.textMuted,
                )
            }
        }
        Text(
            DateFormat.time(record.recordedAt),
            style = MaterialTheme.typography.labelMedium,
            color = AppColors.textMuted,
        )
    }
}
