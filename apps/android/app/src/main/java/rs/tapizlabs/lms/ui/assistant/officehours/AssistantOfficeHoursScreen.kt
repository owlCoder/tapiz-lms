package rs.tapizlabs.lms.ui.assistant.officehours

import androidx.compose.foundation.background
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
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.automirrored.outlined.Notes
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.Room
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlabs.lms.data.model.OfficeHoursBooking
import rs.tapizlabs.lms.data.model.OfficeHoursSlot
import rs.tapizlabs.lms.data.model.SlotFormInput
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.CircleIconButton
import rs.tapizlabs.lms.ui.components.DateTimePickerDialog
import rs.tapizlabs.lms.ui.components.DestructiveConfirmationOverlay
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassDropdown
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.SkeletonLines
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion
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
    val strings = LocalStrings.current
    var pendingDelete by remember { mutableStateOf<OfficeHoursSlot?>(null) }

    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    // Frost the screen behind any open sheet — matches the command-palette /
    // attendance overlay language so sheets don't float over sharp content.
    val anySheetOpen = state.createOpen || state.selectedSlotForBookings != null || pendingDelete != null
    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (anySheetOpen) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "officeHoursBackdropBlur",
    )

    Box(Modifier.fillMaxSize().blur(backdropBlur)) {
        androidx.compose.material3.Scaffold(
            containerColor = Color.Transparent,
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            topBar = {
                FrostedTopBar(headerHazeState) {
                    Row(
                        modifier = Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 20.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        AppTopBar(onBack = onBack, title = strings.assistantOfficeHoursTitle, subtitle = strings.assistantOfficeHoursSubtitle, modifier = Modifier.weight(1f))
                        CircleIconButton(Icons.Outlined.Add, onClick = vm::openCreate, contentDescription = strings.assistantNewSlotTitle)
                    }
                }
            },
        ) { innerPadding ->
        Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
            LazyColumn(
                modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 120.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                state.error?.let { item { ErrorBanner(it) } }

                item("tabs") {
                    SegmentedTabs(
                        tabs = listOf(
                            SegmentTab(strings.assistantSlotTabUpcoming, Icons.Outlined.CalendarMonth),
                            SegmentTab(strings.assistantSlotTabPast, Icons.Outlined.History),
                        ),
                        selectedIndex = if (state.showPast) 1 else 0,
                        onSelect = { vm.selectTab(showPast = it == 1) },
                        modifier = Modifier.animateItem(),
                    )
                }

                when {
                    state.loading -> item { SkeletonList(count = 4) }
                    state.slots.isEmpty() -> item {
                        if (state.showPast) {
                            EmptyState(strings.assistantNoPastSlotsTitle, strings.assistantNoPastSlotsSubtitle, icon = Icons.Outlined.History)
                        } else {
                            EmptyState(strings.assistantNoSlotsTitle, strings.assistantNoSlotsSubtitle, icon = Icons.AutoMirrored.Outlined.EventNote)
                        }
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

    DestructiveConfirmationOverlay(
        visible = pendingDelete != null,
        title = strings.assistantDeleteSlotConfirmTitle,
        message = strings.assistantDeleteSlotConfirmMessage,
        confirmText = strings.actionDelete,
        onConfirm = { pendingDelete?.let { vm.delete(it) }; pendingDelete = null },
        onDismiss = { pendingDelete = null },
    )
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
    val strings = LocalStrings.current
    GlassCard(modifier = modifier.fillMaxWidth(), onClick = onClick) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(
                        "${rs.tapizlabs.lms.core.DateFormat.dateTime(slot.startsAt)} – ${rs.tapizlabs.lms.core.DateFormat.time(slot.endsAt)}",
                        style = MaterialTheme.typography.titleMedium,
                        color = AppColors.textPrimary,
                        maxLines = 1,
                    )
                    Text(
                        listOfNotNull(
                            subjectName,
                            slot.location.ifBlank { null },
                        ).joinToString(" · ").ifBlank { strings.assistantSlotNoSubjectLabel },
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                        maxLines = 1,
                    )
                }
                SlotActionsMenu(onViewBookings = onClick, onEdit = onEdit, onDelete = onDelete)
            }
            Row(modifier = Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Outlined.Groups, contentDescription = null, tint = AppColors.primary, modifier = Modifier.padding(end = 6.dp))
                Text(
                    strings.assistantSlotBookedCountFormat(slot.bookingCount, slot.maxBookings),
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

/**
 * Single "..." trigger opening a dropdown of slot actions — mirrors web's
 * `ActionMenu` (view bookings / edit / delete) instead of separate circle
 * buttons per action.
 */
@Composable
private fun SlotActionsMenu(
    onViewBookings: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
) {
    val strings = LocalStrings.current
    var expanded by remember { mutableStateOf(false) }
    Box {
        CircleIconButton(Icons.Outlined.MoreVert, onClick = { expanded = true }, contentDescription = strings.assistantSlotActionsDescription)
        DropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false },
            modifier = Modifier.background(AppColors.card),
        ) {
            DropdownMenuItem(
                text = { Text(strings.assistantSlotViewBookingsAction, color = AppColors.textPrimary) },
                leadingIcon = { Icon(Icons.Outlined.Groups, contentDescription = null, tint = AppColors.textPrimary) },
                onClick = { expanded = false; onViewBookings() },
            )
            DropdownMenuItem(
                text = { Text(strings.actionEdit, color = AppColors.textPrimary) },
                leadingIcon = { Icon(Icons.Outlined.EditNote, contentDescription = null, tint = AppColors.textPrimary) },
                onClick = { expanded = false; onEdit() },
            )
            DropdownMenuItem(
                text = { Text(strings.actionDelete, color = AppColors.coral) },
                leadingIcon = { Icon(Icons.Outlined.DeleteOutline, contentDescription = null, tint = AppColors.coral) },
                onClick = { expanded = false; onDelete() },
            )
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
    val strings = LocalStrings.current
    var subject by remember(editing?.id) { mutableStateOf(subjects.firstOrNull { it.id == editing?.subjectId }) }
    // Selected subject (name · academic year) as the sheet subtitle — updates live as the
    // assistant picks one, so the form has context beyond the "New slot"/"Edit slot" title.
    val subtitle = subject?.let { s -> listOfNotNull(s.name.ifBlank { null }, s.academicYear.ifBlank { null }).joinToString(" · ") }
    SheetOverlay(
        visible = visible,
        title = if (editing != null) strings.assistantEditSlotTitle else strings.assistantNewSlotTitle,
        subtitle = subtitle,
        onDismiss = onDismiss,
        heightFraction = null,
        icon = Icons.Outlined.CalendarMonth,
    ) {
        var startsAt by remember(editing?.id) { mutableStateOf<OffsetDateTime?>(editing?.startsAt?.let(::parseIso)) }
        var endsAt by remember(editing?.id) { mutableStateOf<OffsetDateTime?>(editing?.endsAt?.let(::parseIso)) }
        var location by remember(editing?.id) { mutableStateOf(editing?.location.orEmpty()) }
        var maxBookings by remember(editing?.id) { mutableStateOf((editing?.maxBookings ?: 1).toString()) }
        var notes by remember(editing?.id) { mutableStateOf(editing?.notes.orEmpty()) }
        var pickingStart by remember { mutableStateOf(false) }
        var pickingEnd by remember { mutableStateOf(false) }
        var subjectTouched by remember(editing?.id) { mutableStateOf(false) }

        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            LabeledField(strings.assistantSubjectRequiredPlaceholder) {
                GlassDropdown(
                    options = subjects,
                    selected = subject,
                    onSelect = { subject = it; subjectTouched = true },
                    label = { listOfNotNull(it.name.ifBlank { null }, it.academicYear.ifBlank { null }).joinToString(" · ") },
                    placeholder = strings.assistantSubjectRequiredPlaceholder,
                )
            }
            if (subjectTouched && subject == null) {
                ErrorBanner(strings.assistantSlotSubjectRequiredError)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                GlassGhostButton(
                    text = startsAt?.let(::formatPickerLabel) ?: strings.assistantSlotPickStartPlaceholder,
                    icon = Icons.Outlined.CalendarMonth,
                    onClick = { pickingStart = true },
                    modifier = Modifier.weight(1f),
                )
                GlassGhostButton(
                    text = endsAt?.let(::formatPickerLabel) ?: strings.assistantSlotPickEndPlaceholder,
                    icon = Icons.Outlined.CalendarMonth,
                    onClick = { pickingEnd = true },
                    modifier = Modifier.weight(1f),
                )
            }
            LabeledField(strings.assistantSlotLocationLabel) {
                GlassTextField(value = location, onValueChange = { location = it }, label = strings.assistantSlotLocationLabel, leadingIcon = Icons.Outlined.Room)
            }
            LabeledField(strings.assistantSlotMaxBookingsLabel) {
                GlassTextField(
                    value = maxBookings,
                    onValueChange = { v -> maxBookings = v.filter { it.isDigit() } },
                    label = strings.assistantSlotMaxBookingsLabel,
                    keyboardType = androidx.compose.ui.text.input.KeyboardType.Number,
                    leadingIcon = Icons.Outlined.Groups,
                )
            }
            LabeledField(strings.assistantSlotNotesLabel) {
                GlassTextField(value = notes, onValueChange = { notes = it }, label = strings.assistantSlotNotesLabel, leadingIcon = Icons.AutoMirrored.Outlined.Notes)
            }
            error?.let { ErrorBanner(it) }
            GlassButton(
                text = strings.actionSave,
                icon = Icons.Outlined.Save,
                enabled = subject != null && startsAt != null && endsAt != null && !busy,
                loading = busy,
                loadingText = strings.savingLabel,
                onClick = {
                    subjectTouched = true
                    val subj = subject ?: return@GlassButton
                    val s = startsAt ?: return@GlassButton
                    val e = endsAt ?: return@GlassButton
                    onSave(
                        SlotFormInput(
                            subjectId = subj.id,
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

@Composable
private fun BookingsSheet(
    slot: OfficeHoursSlot?,
    bookings: List<OfficeHoursBooking>,
    loading: Boolean,
    onDismiss: () -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(visible = slot != null, title = strings.assistantBookingsSheetTitle, onDismiss = onDismiss, heightFraction = 0.7f, icon = Icons.Outlined.Groups) {
        Box(Modifier.fillMaxWidth().heightIn(min = 120.dp, max = 420.dp).padding(horizontal = 20.dp)) {
            when {
                loading -> SkeletonLines(lines = 4, modifier = Modifier.padding(vertical = 8.dp))
                bookings.isEmpty() -> EmptyState(strings.assistantNoBookingsTitle, strings.assistantNoBookingsSubtitle, icon = Icons.Outlined.Groups)
                else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(bookings, key = { it.id }) { booking -> BookingRow(booking) }
                }
            }
        }
    }
}

@Composable
private fun BookingRow(booking: OfficeHoursBooking) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Text(
                listOfNotNull(
                    booking.indexNumber?.let { "#$it" },
                    booking.smer?.ifBlank { null },
                ).joinToString(" · ").ifBlank { strings.assistantBookingStudentFallbackFormat(booking.studentId) },
                style = MaterialTheme.typography.titleMedium,
                color = AppColors.textPrimary,
            )
            if (booking.note.isNotBlank()) {
                Text(booking.note, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
        }
    }
}

/** Small caption above a field so its purpose stays visible once the user has typed content. */
@Composable
private fun LabeledField(label: String, field: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
        field()
    }
}

private fun parseIso(iso: String): OffsetDateTime? = runCatching { OffsetDateTime.parse(iso) }.getOrNull()

/** Short "dd.MM HH:mm" (no year) so the label fits a half-width button next to its sibling. */
private fun formatPickerLabel(odt: OffsetDateTime): String {
    val local = odt.atZoneSameInstant(ZoneId.systemDefault())
    return "%02d.%02d %02d:%02d".format(local.dayOfMonth, local.monthValue, local.hour, local.minute)
}
