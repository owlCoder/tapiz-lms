package rs.tapizlms.app.ui.assistant.officehours

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.EventNote
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.data.model.OfficeHoursBooking
import rs.tapizlms.app.data.model.OfficeHoursSlot
import rs.tapizlms.app.data.model.SlotFormInput
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.CircleIconButton
import rs.tapizlms.app.ui.components.DismissibleNoticeBanner
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.GlassDropdown
import rs.tapizlms.app.ui.components.GlassGhostButton
import rs.tapizlms.app.ui.components.GlassTextField
import rs.tapizlms.app.ui.components.LoadingState
import rs.tapizlms.app.ui.components.LocalToast
import rs.tapizlms.app.ui.components.Refreshable
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.theme.AppColors
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.OffsetDateTime
import java.time.ZoneId

@Composable
fun AssistantOfficeHoursScreen(
    onBack: () -> Unit,
    vm: AssistantOfficeHoursViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    var pendingDelete by remember { mutableStateOf<OfficeHoursSlot?>(null) }
    var helpDismissed by rememberSaveable { mutableStateOf(false) }

    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    Box(Modifier.fillMaxSize()) {
        Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 132.dp, bottom = 120.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                state.error?.let { item { ErrorBanner(it) } }

                if (!helpDismissed) {
                    item("help") {
                        DismissibleNoticeBanner(
                            message = "Zakazuj termine konsultacija za studente. Dodirni termin da vidiš ko se prijavio, ili ga izmeni/obriši ikonicama.",
                            onDismiss = { helpDismissed = true },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }

                when {
                    state.loading -> item { SkeletonList(count = 4) }
                    state.slots.isEmpty() -> item {
                        EmptyState("Nema termina", "Zakaži prvi termin konsultacija dugmetom u zaglavlju.", icon = Icons.Outlined.EventNote)
                    }
                    else -> items(state.slots, key = { it.id }) { slot ->
                        SlotCard(
                            slot = slot,
                            subjectName = state.subjects.firstOrNull { it.id == slot.subjectId }?.name,
                            onClick = { vm.openBookings(slot) },
                            onEdit = { vm.openEdit(slot) },
                            onDelete = { pendingDelete = slot },
                            modifier = Modifier.animateItem(),
                        )
                    }
                }
            }
        }

        TopBarScrim(Modifier.align(Alignment.TopCenter), hazeState = headerHazeState)
        Row(
            modifier = Modifier.align(Alignment.TopCenter).fillMaxWidth().zIndex(2f).statusBarsPadding().padding(horizontal = 20.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            AppTopBar(onBack = onBack, title = "Konsultacije", subtitle = "Termini i prijave", modifier = Modifier.weight(1f))
            CircleIconButton(Icons.Outlined.Add, onClick = vm::openCreate, contentDescription = "Novi termin")
        }
    }

    SlotFormSheet(
        visible = state.createOpen,
        editing = state.editingSlot,
        subjects = state.subjects,
        busy = state.busy,
        error = if (state.createOpen) state.error else null,
        onDismiss = vm::closeCreate,
        onSave = vm::save,
    )

    BookingsSheet(
        slot = state.selectedSlotForBookings,
        bookings = state.bookings,
        loading = state.bookingsLoading,
        onDismiss = vm::closeBookings,
    )

    pendingDelete?.let { slot ->
        AlertDialog(
            onDismissRequest = { pendingDelete = null },
            title = { Text("Obriši termin?") },
            text = { Text("Ova radnja se ne može opozvati. Studenti koji su prijavljeni gube rezervaciju.") },
            confirmButton = {
                TextButton(onClick = { vm.delete(slot); pendingDelete = null }) { Text("Obriši", color = AppColors.coral) }
            },
            dismissButton = {
                TextButton(onClick = { pendingDelete = null }) { Text("Otkaži") }
            },
        )
    }
}

@Composable
private fun SlotCard(
    slot: OfficeHoursSlot,
    subjectName: String?,
    onClick: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
    modifier: Modifier = Modifier,
) {
    GlassCard(modifier = modifier.fillMaxWidth(), onClick = onClick) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(
                        "${rs.tapizlms.app.core.DateFormat.dateTime(slot.startsAt)} – ${rs.tapizlms.app.core.DateFormat.time(slot.endsAt)}",
                        style = MaterialTheme.typography.titleMedium,
                        color = AppColors.textPrimary,
                        maxLines = 1,
                    )
                    Text(
                        listOfNotNull(
                            subjectName,
                            slot.location.ifBlank { null },
                        ).joinToString(" · ").ifBlank { "Bez predmeta" },
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                        maxLines = 1,
                    )
                }
                CircleIconButton(Icons.Outlined.Edit, onEdit, contentDescription = "Izmeni")
                CircleIconButton(Icons.Outlined.Delete, onDelete, contentDescription = "Obriši")
            }
            Row(modifier = Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Outlined.Groups, contentDescription = null, tint = AppColors.primary, modifier = Modifier.padding(end = 6.dp))
                Text(
                    "${slot.bookingCount}/${slot.maxBookings} prijavljeno",
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (slot.isFull) AppColors.coral else AppColors.textSecondary,
                )
                Icon(
                    Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                    contentDescription = null,
                    tint = AppColors.textMuted,
                    modifier = Modifier.padding(start = 2.dp).size(18.dp),
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SlotFormSheet(
    visible: Boolean,
    editing: OfficeHoursSlot?,
    subjects: List<Subject>,
    busy: Boolean,
    error: String?,
    onDismiss: () -> Unit,
    onSave: (SlotFormInput) -> Unit,
) {
    SheetOverlay(visible = visible, title = if (editing != null) "Izmeni termin" else "Novi termin", onDismiss = onDismiss, heightFraction = 0.82f) {
        var subject by remember(editing?.id) { mutableStateOf(subjects.firstOrNull { it.id == editing?.subjectId }) }
        var startsAt by remember(editing?.id) { mutableStateOf<OffsetDateTime?>(editing?.startsAt?.let(::parseIso)) }
        var endsAt by remember(editing?.id) { mutableStateOf<OffsetDateTime?>(editing?.endsAt?.let(::parseIso)) }
        var location by remember(editing?.id) { mutableStateOf(editing?.location.orEmpty()) }
        var maxBookings by remember(editing?.id) { mutableStateOf((editing?.maxBookings ?: 1).toString()) }
        var notes by remember(editing?.id) { mutableStateOf(editing?.notes.orEmpty()) }
        var pickingStart by remember { mutableStateOf(false) }
        var pickingEnd by remember { mutableStateOf(false) }

        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            GlassDropdown(
                options = subjects,
                selected = subject,
                onSelect = { subject = it },
                label = { it.name },
                placeholder = "Predmet (opciono)",
            )
            GlassGhostButton(
                text = startsAt?.let(::formatPickerLabel) ?: "Izaberi početak",
                icon = Icons.Outlined.CalendarMonth,
                onClick = { pickingStart = true },
            )
            GlassGhostButton(
                text = endsAt?.let(::formatPickerLabel) ?: "Izaberi kraj",
                icon = Icons.Outlined.CalendarMonth,
                onClick = { pickingEnd = true },
            )
            GlassTextField(value = location, onValueChange = { location = it }, label = "Lokacija")
            GlassTextField(
                value = maxBookings,
                onValueChange = { v -> maxBookings = v.filter { it.isDigit() } },
                label = "Maksimalan broj prijava",
            )
            GlassTextField(value = notes, onValueChange = { notes = it }, label = "Napomena (opciono)")
            error?.let { ErrorBanner(it) }
            GlassButton(
                text = "Sačuvaj",
                icon = Icons.Outlined.Save,
                enabled = startsAt != null && endsAt != null && !busy,
                loading = busy,
                loadingText = "Čuvanje…",
                onClick = {
                    val s = startsAt ?: return@GlassButton
                    val e = endsAt ?: return@GlassButton
                    onSave(
                        SlotFormInput(
                            subjectId = subject?.id,
                            startsAt = s.toString(),
                            endsAt = e.toString(),
                            location = location.trim(),
                            maxBookings = maxBookings.toIntOrNull()?.coerceAtLeast(1) ?: 1,
                            notes = notes.trim(),
                        ),
                    )
                },
            )
        }

        if (pickingStart) {
            DateTimePickerDialog(
                initial = startsAt,
                onDismiss = { pickingStart = false },
                onConfirm = { startsAt = it; pickingStart = false },
            )
        }
        if (pickingEnd) {
            DateTimePickerDialog(
                initial = endsAt,
                onDismiss = { pickingEnd = false },
                onConfirm = { endsAt = it; pickingEnd = false },
            )
        }
    }
}

/** Two-step date then time picker, combined into one [OffsetDateTime] in the device zone. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DateTimePickerDialog(
    initial: OffsetDateTime?,
    onDismiss: () -> Unit,
    onConfirm: (OffsetDateTime) -> Unit,
) {
    var pickedDate by remember { mutableStateOf<LocalDate?>(null) }
    val zone = ZoneId.systemDefault()
    val datePickerState = rememberDatePickerState(
        initialSelectedDateMillis = (initial?.toInstant() ?: Instant.now()).toEpochMilli(),
    )

    if (pickedDate == null) {
        DatePickerDialog(
            onDismissRequest = onDismiss,
            confirmButton = {
                TextButton(onClick = {
                    val millis = datePickerState.selectedDateMillis ?: return@TextButton
                    pickedDate = Instant.ofEpochMilli(millis).atZone(ZoneId.of("UTC")).toLocalDate()
                }) { Text("Dalje") }
            },
            dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži") } },
        ) {
            DatePicker(state = datePickerState)
        }
    } else {
        val initialTime = initial?.toLocalTime() ?: LocalTime.of(10, 0)
        val timePickerState = rememberTimePickerState(initialHour = initialTime.hour, initialMinute = initialTime.minute, is24Hour = true)
        AlertDialog(
            onDismissRequest = onDismiss,
            title = { Text("Izaberi vreme") },
            text = { TimePicker(state = timePickerState) },
            confirmButton = {
                TextButton(onClick = {
                    val date = pickedDate ?: return@TextButton
                    val time = LocalTime.of(timePickerState.hour, timePickerState.minute)
                    onConfirm(date.atTime(time).atZone(zone).toOffsetDateTime())
                }) { Text("Potvrdi") }
            },
            dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži") } },
        )
    }
}

@Composable
private fun BookingsSheet(
    slot: OfficeHoursSlot?,
    bookings: List<OfficeHoursBooking>,
    loading: Boolean,
    onDismiss: () -> Unit,
) {
    SheetOverlay(visible = slot != null, title = "Prijave", onDismiss = onDismiss, heightFraction = 0.7f) {
        Box(Modifier.fillMaxWidth().heightIn(min = 120.dp, max = 420.dp).padding(horizontal = 20.dp)) {
            when {
                loading -> LoadingState()
                bookings.isEmpty() -> EmptyState("Nema prijava", "Niko se još nije prijavio za ovaj termin.", icon = Icons.Outlined.Groups)
                else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(bookings, key = { it.id }) { booking -> BookingRow(booking) }
                }
            }
        }
    }
}

@Composable
private fun BookingRow(booking: OfficeHoursBooking) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Text(
                listOfNotNull(
                    booking.indexNumber?.let { "#$it" },
                    booking.smer?.ifBlank { null },
                ).joinToString(" · ").ifBlank { "Student #${booking.studentId}" },
                style = MaterialTheme.typography.titleMedium,
                color = AppColors.textPrimary,
            )
            if (booking.note.isNotBlank()) {
                Text(booking.note, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
        }
    }
}

private fun parseIso(iso: String): OffsetDateTime? = runCatching { OffsetDateTime.parse(iso) }.getOrNull()

private fun formatPickerLabel(odt: OffsetDateTime): String {
    val local = odt.atZoneSameInstant(ZoneId.systemDefault())
    return "%02d.%02d.%04d. %02d:%02d".format(local.dayOfMonth, local.monthValue, local.year, local.hour, local.minute)
}
