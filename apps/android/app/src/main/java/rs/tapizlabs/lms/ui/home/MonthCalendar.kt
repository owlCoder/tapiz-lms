package rs.tapizlabs.lms.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.TextStyle
import java.util.Locale

/**
 * Full month grid the calendar expands into. Lets the student browse any month
 * (back or forward), pick a day, and see which days have something on them via a
 * small dot. Sunday-last week layout (Mon–Sun), matching Serbian convention.
 */
@Composable
fun MonthCalendar(
    selected: LocalDate,
    onSelect: (LocalDate) -> Unit,
    markedDays: Set<LocalDate>,
    modifier: Modifier = Modifier,
) {
    val c = AppColors
    // Serbian Latin script (sr-Latn) so month names render "Jun" not "Јун".
    val locale = remember { Locale.forLanguageTag("sr-Latn") }
    val today = remember { LocalDate.now() }
    var month by remember(selected) { mutableStateOf(YearMonth.from(selected)) }

    Column(modifier = modifier.fillMaxWidth()) {
        // Month header with prev/next
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            Text(
                "${month.month.getDisplayName(TextStyle.FULL, locale).replaceFirstChar { it.uppercase() }} ${month.year}",
                style = MaterialTheme.typography.titleMedium,
                color = c.textPrimary,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.weight(1f),
            )
            RoundNav(Icons.AutoMirrored.Outlined.KeyboardArrowLeft) { month = month.minusMonths(1) }
            Spacer(Modifier.size(8.dp))
            RoundNav(Icons.AutoMirrored.Outlined.KeyboardArrowRight) { month = month.plusMonths(1) }
        }
        Spacer(Modifier.height(12.dp))

        // Weekday header (Mon..Sun)
        Row(Modifier.fillMaxWidth()) {
            val strings = LocalStrings.current
            val dows = listOf(
                strings.monthCalMon, strings.monthCalTue, strings.monthCalWed,
                strings.monthCalThu, strings.monthCalFri, strings.monthCalSat, strings.monthCalSun,
            )
            dows.forEach { d ->
                Text(d, style = MaterialTheme.typography.labelSmall, color = c.textMuted,
                    textAlign = TextAlign.Center, modifier = Modifier.weight(1f))
            }
        }
        Spacer(Modifier.height(8.dp))

        // Day grid. Leading blanks so the 1st lands under its weekday.
        val first = month.atDay(1)
        val lead = (first.dayOfWeek.value - 1) // Mon=0
        val daysInMonth = month.lengthOfMonth()
        val cells = lead + daysInMonth
        val rows = (cells + 6) / 7

        for (r in 0 until rows) {
            Row(Modifier.fillMaxWidth()) {
                for (col in 0 until 7) {
                    val cellIndex = r * 7 + col
                    val dayNum = cellIndex - lead + 1
                    Box(Modifier.weight(1f).aspectRatio(1f), contentAlignment = Alignment.Center) {
                        if (dayNum in 1..daysInMonth) {
                            val date = month.atDay(dayNum)
                            DayBubble(
                                date = date,
                                isSelected = date == selected,
                                isToday = date == today,
                                marked = date in markedDays,
                                onClick = { onSelect(date) },
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RoundNav(icon: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit) {
    val c = AppColors
    Box(
        modifier = Modifier.size(34.dp).clip(CircleShape).background(c.cardSubtle).clickableNoRipple(onClick),
        contentAlignment = Alignment.Center,
    ) { Icon(icon, contentDescription = null, tint = c.textPrimary, modifier = Modifier.size(20.dp)) }
}

@Composable
private fun DayBubble(
    date: LocalDate,
    isSelected: Boolean,
    isToday: Boolean,
    marked: Boolean,
    onClick: () -> Unit,
) {
    val c = AppColors
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            modifier = Modifier
                .size(38.dp)
                .clip(CircleShape)
                // Soft tinted fill + primary ring for the selected day, instead of
                // a loud full-cyan circle.
                .background(if (isSelected) c.accentSoft else Color.Transparent)
                // Today keeps a ring only when not selected; selected uses fill alone.
                .then(if (isToday && !isSelected) Modifier.border(1.5.dp, c.primary, CircleShape) else Modifier)
                .clickableNoRipple(onClick),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                date.dayOfMonth.toString(),
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = if (isSelected || isToday) FontWeight.Bold else FontWeight.Normal,
                color = when {
                    isSelected -> c.primary
                    isToday -> c.primary
                    else -> c.textPrimary
                },
            )
        }
        Box(
            modifier = Modifier.padding(top = 2.dp).size(4.dp).clip(CircleShape)
                .background(if (marked) c.primary else Color.Transparent)
        )
    }
}
