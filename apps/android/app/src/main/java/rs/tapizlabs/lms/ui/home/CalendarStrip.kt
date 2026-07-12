package rs.tapizlabs.lms.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.theme.AppColors
import java.time.LocalDate
import java.time.format.TextStyle
import java.util.Locale

/**
 * Horizontal day picker spanning two weeks back and forward. The selected day is
 * a light-primary pill; today keeps the brand outline + dot so it stays
 * recognisable even when another day is selected.
 */
@Composable
fun CalendarStrip(
    selected: LocalDate,
    onSelect: (LocalDate) -> Unit,
    modifier: Modifier = Modifier,
) {
    val today = remember { LocalDate.now() }
    val days = remember { (-14..14).map { today.plusDays(it.toLong()) } }
    val srLocale = remember { Locale.forLanguageTag("sr-Latn") }
    val listState = rememberLazyListState()

    LaunchedEffect(Unit) {
        val todayIndex = days.indexOf(today).coerceAtLeast(0)
        listState.scrollToItem((todayIndex - 1).coerceAtLeast(0))
    }

    LazyRow(
        modifier = modifier,
        state = listState,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 2.dp),
    ) {
        items(days, key = { it.toString() }) { day ->
            DayCell(
                day = day,
                isSelected = day == selected,
                isToday = day == today,
                locale = srLocale,
                onClick = { onSelect(day) },
            )
        }
    }
}

@Composable
private fun DayCell(
    day: LocalDate,
    isSelected: Boolean,
    isToday: Boolean,
    locale: Locale,
    onClick: () -> Unit,
) {
    val c = AppColors
    // Selected day = soft tinted surface (not a loud full-cyan fill) with a
    // primary outline, so it reads clearly without the harsh bright block.
    // Unselected cells use `cardSubtle` (not `card`) — this strip has no
    // shadow/border of its own, and on light theme `card` now equals
    // `canvasBottom`, which made every non-selected/non-today cell blend
    // invisibly into the canvas.
    val bg = if (isSelected) c.accentSoft else c.cardSubtle
    val numberColor = when {
        isSelected -> c.primary
        isToday -> c.primary
        else -> c.textPrimary
    }
    Column(
        modifier = Modifier
            .clip(RoundedCornerShape(12.dp))
            .background(bg)
            .then(
                // Today keeps a thin outline only when not selected; the selected
                // day relies on its tinted fill alone (no border).
                if (isToday && !isSelected) Modifier.border(1.5.dp, c.primary, RoundedCornerShape(12.dp))
                else Modifier
            )
            .clickableNoRipple(onClick)
            .size(width = 58.dp, height = 78.dp)
            .padding(vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(
            day.dayOfWeek.getDisplayName(TextStyle.SHORT, locale).replaceFirstChar { it.uppercase() },
            style = MaterialTheme.typography.labelSmall,
            color = if (isSelected) c.primary else c.textMuted,
        )
        Spacer(Modifier.height(6.dp))
        Text(
            day.dayOfMonth.toString().padStart(2, '0'),
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = numberColor,
        )
        Spacer(Modifier.height(4.dp))
        Box(
            modifier = Modifier
                .size(5.dp)
                .clip(CircleShape)
                .background(if (isToday) c.primary else Color.Transparent)
        )
    }
}
