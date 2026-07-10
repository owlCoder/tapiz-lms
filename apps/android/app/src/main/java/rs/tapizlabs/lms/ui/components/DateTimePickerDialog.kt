package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDefaults
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TimePicker
import androidx.compose.material3.TimePickerDefaults
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.OffsetDateTime
import java.time.ZoneId

/**
 * Compact themed text action for native dialog `confirmButton`/`dismissButton` slots
 * (Material3's [DatePickerDialog]/[AlertDialog] expect a narrow `@Composable` lambda,
 * not a full-width [GlassButton]/[GlassGhostButton]) — Ink & Ember colours/typography
 * instead of Material3's default ripple + button styling.
 */
@Composable
private fun DialogTextAction(text: String, onClick: () -> Unit, emphasized: Boolean = false) {
    Box(
        modifier = Modifier
            .padding(horizontal = 12.dp, vertical = 10.dp)
            .clickableNoRipple(onClick),
    ) {
        Text(
            text,
            color = if (emphasized) AppColors.primary else AppColors.textMuted,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = if (emphasized) FontWeight.Bold else FontWeight.Medium,
        )
    }
}

/** Two-step date then time picker, combined into one [OffsetDateTime] in the device zone. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DateTimePickerDialog(
    initial: OffsetDateTime?,
    onDismiss: () -> Unit,
    onConfirm: (OffsetDateTime) -> Unit,
) {
    val strings = LocalStrings.current
    var pickedDate by remember { mutableStateOf<LocalDate?>(null) }
    val zone = ZoneId.systemDefault()
    val datePickerState = rememberDatePickerState(
        initialSelectedDateMillis = (initial?.toInstant() ?: Instant.now()).toEpochMilli(),
    )

    if (pickedDate == null) {
        DatePickerDialog(
            onDismissRequest = onDismiss,
            confirmButton = {
                DialogTextAction(
                    text = strings.actionNext,
                    emphasized = true,
                    onClick = {
                        val millis = datePickerState.selectedDateMillis ?: return@DialogTextAction
                        pickedDate = Instant.ofEpochMilli(millis).atZone(ZoneId.of("UTC")).toLocalDate()
                    },
                )
            },
            dismissButton = { DialogTextAction(text = strings.actionCancel, onClick = onDismiss) },
            colors = DatePickerDefaults.colors(containerColor = AppColors.card),
        ) {
            DatePicker(
                state = datePickerState,
                colors = DatePickerDefaults.colors(
                    containerColor = AppColors.card,
                    selectedDayContainerColor = AppColors.primary,
                    selectedDayContentColor = AppColors.onPrimary,
                    todayContentColor = AppColors.primary,
                    todayDateBorderColor = AppColors.primary,
                    dayContentColor = AppColors.textPrimary,
                    weekdayContentColor = AppColors.textMuted,
                    yearContentColor = AppColors.textPrimary,
                    currentYearContentColor = AppColors.primary,
                    selectedYearContainerColor = AppColors.primary,
                    selectedYearContentColor = AppColors.onPrimary,
                    titleContentColor = AppColors.textMuted,
                    headlineContentColor = AppColors.textPrimary,
                    navigationContentColor = AppColors.textPrimary,
                ),
            )
        }
    } else {
        val initialTime = initial?.toLocalTime() ?: LocalTime.of(10, 0)
        val timePickerState = rememberTimePickerState(initialHour = initialTime.hour, initialMinute = initialTime.minute, is24Hour = true)
        AlertDialog(
            onDismissRequest = onDismiss,
            title = { Text(strings.timePickerTitle, color = AppColors.textPrimary) },
            text = {
                TimePicker(
                    state = timePickerState,
                    colors = TimePickerDefaults.colors(
                        clockDialColor = AppColors.cardSubtle,
                        clockDialSelectedContentColor = AppColors.onPrimary,
                        clockDialUnselectedContentColor = AppColors.textPrimary,
                        selectorColor = AppColors.primary,
                        containerColor = AppColors.card,
                        periodSelectorBorderColor = AppColors.stroke,
                        periodSelectorSelectedContainerColor = AppColors.primary,
                        periodSelectorSelectedContentColor = AppColors.onPrimary,
                        periodSelectorUnselectedContainerColor = AppColors.card,
                        periodSelectorUnselectedContentColor = AppColors.textPrimary,
                        timeSelectorSelectedContainerColor = AppColors.primary.copy(alpha = 0.16f),
                        timeSelectorSelectedContentColor = AppColors.primary,
                        timeSelectorUnselectedContainerColor = AppColors.cardSubtle,
                        timeSelectorUnselectedContentColor = AppColors.textPrimary,
                    ),
                )
            },
            containerColor = AppColors.card,
            confirmButton = {
                DialogTextAction(
                    text = strings.actionConfirm,
                    emphasized = true,
                    onClick = {
                        val date = pickedDate ?: return@DialogTextAction
                        val time = LocalTime.of(timePickerState.hour, timePickerState.minute)
                        onConfirm(date.atTime(time).atZone(zone).toOffsetDateTime())
                    },
                )
            },
            dismissButton = { DialogTextAction(text = strings.actionCancel, onClick = onDismiss) },
        )
    }
}
