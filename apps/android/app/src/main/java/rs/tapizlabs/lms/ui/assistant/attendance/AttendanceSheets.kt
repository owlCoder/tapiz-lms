package rs.tapizlabs.lms.ui.assistant.attendance

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Autorenew
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DoneAll
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Tag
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.SESSION_TYPES
import rs.tapizlabs.lms.data.model.StudentRef
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.DestructiveConfirmationOverlay
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassDangerButton
import rs.tapizlabs.lms.ui.components.GlassDropdown
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.InlineSearchField
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Sheet to start a new session: optional session number + type → generate QR. */
@Composable
fun GenerateQrSheet(
    visible: Boolean,
    busy: Boolean,
    onDismiss: () -> Unit,
    onGenerate: (sessionNumber: Int?, sessionType: String?) -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(visible = visible, title = strings.assistantGenerateQrDescription, onDismiss = onDismiss, heightFraction = null, icon = Icons.Outlined.QrCode2) {
        var number by remember(visible) { mutableStateOf("") }
        var type by remember(visible) { mutableStateOf<String?>(null) }
        // Session number + type are required — no QR without both.
        val valid = number.toIntOrNull() != null && !type.isNullOrBlank()
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            GlassDropdown(
                options = SESSION_TYPES,
                selected = type,
                onSelect = { type = it },
                label = { strings.sessionTypeLabel(it) },
                placeholder = strings.assistantSessionTypePlaceholder,
            )
            GlassTextField(
                value = number,
                onValueChange = { v -> number = v.filter { it.isDigit() } },
                label = strings.assistantSessionNumberLabel,
                keyboardType = KeyboardType.Number,
                leadingIcon = Icons.Outlined.Tag,
            )
            GlassButton(
                text = strings.assistantGenerateAction,
                icon = Icons.Outlined.QrCode2,
                enabled = valid && !busy,
                loading = busy,
                loadingText = strings.assistantGeneratingLabel,
                onClick = { onGenerate(number.toIntOrNull(), type) },
            )
        }
    }
}

/** Sheet showing the active QR (server-rendered PNG) with rotate / invalidate. */
@Composable
fun QrDisplaySheet(
    qr: rs.tapizlabs.lms.data.model.QrSession?,
    busy: Boolean,
    subjectName: String = "",
    academicYear: String = "",
    onDismiss: () -> Unit,
    onRotate: () -> Unit,
    onInvalidate: () -> Unit,
) {
    val strings = LocalStrings.current
    var pendingClose by remember { mutableStateOf(false) }
    val headerTitle = listOfNotNull(subjectName.ifBlank { null }, academicYear.ifBlank { null })
        .joinToString(" · ").ifBlank { strings.assistantQrCodeDefaultTitle }
    val headerSubtitle = qr?.let {
        listOfNotNull(
            it.sessionType.ifBlank { null },
            strings.assistantSessionNumberFormat(it.sessionNumber).takeIf { _ -> it.sessionNumber > 0 },
        ).joinToString(" · ").ifBlank { null }
    }
    SheetOverlay(visible = qr != null, title = headerTitle, subtitle = headerSubtitle, onDismiss = onDismiss, heightFraction = null, icon = Icons.Outlined.QrCode2) {
        if (qr == null) return@SheetOverlay
        Column(
            modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Bigger QR: no extra horizontal inset so it fills the sheet width.
            QrImage(dataUrl = qr.qrDataUrl, modifier = Modifier.padding(horizontal = 20.dp))
            // Live countdown to expiry (web parity), driven by expiresAt/expiresInSeconds.
            QrCountdown(qr)
            Text(
                strings.assistantScanHint,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp),
            )
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp),
            ) {
                GlassGhostButton(
                    text = strings.assistantRotateAction,
                    icon = Icons.Outlined.Autorenew,
                    enabled = !busy,
                    onClick = onRotate,
                    modifier = Modifier.weight(1f),
                )
                GlassDangerButton(
                    text = strings.assistantCloseSessionAction,
                    icon = Icons.Outlined.Close,
                    enabled = !busy,
                    onClick = { pendingClose = true },
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
    DestructiveConfirmationOverlay(
        visible = pendingClose,
        title = strings.assistantCloseSessionConfirmTitle,
        message = strings.assistantCloseSessionConfirmMessage,
        confirmText = strings.assistantCloseSessionAction,
        onDismiss = { pendingClose = false },
        onConfirm = {
            pendingClose = false
            onInvalidate()
        },
    )
}

/**
 * Live countdown to the QR's expiry: "Ističe za M:SS" + a thin progress bar that
 * drains as the window elapses. Prefers the absolute `expiresAt` (robust across
 * recompositions) and falls back to `expiresInSeconds`. Shows an expired state
 * once the window passes (the assistant rotates to refresh).
 */
@Composable
internal fun QrCountdown(qr: rs.tapizlabs.lms.data.model.QrSession) {
    val strings = LocalStrings.current
    val total = qr.expiresInSeconds.coerceAtLeast(1)
    val expiryMs = remember(qr.qrDataUrl) {
        runCatching { java.time.Instant.parse(qr.expiresAt).toEpochMilli() }.getOrNull()
            ?: (System.currentTimeMillis() + total * 1000L)
    }
    var remaining by remember(qr.qrDataUrl) {
        mutableStateOf(((expiryMs - System.currentTimeMillis()) / 1000L).coerceAtLeast(0L))
    }
    LaunchedEffect(qr.qrDataUrl) {
        while (remaining > 0) {
            kotlinx.coroutines.delay(1000)
            remaining = ((expiryMs - System.currentTimeMillis()) / 1000L).coerceAtLeast(0L)
        }
    }
    val expired = remaining <= 0L
    val fraction = (remaining.toFloat() / total).coerceIn(0f, 1f)
    val barColor = if (expired) AppColors.coral else AppColors.primary

    Column(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text(
            if (expired) strings.assistantQrExpiredHint else strings.assistantQrExpiresInFormat("${remaining / 60}:${(remaining % 60).toString().padStart(2, '0')}"),
            style = MaterialTheme.typography.labelLarge,
            color = if (expired) AppColors.coral else AppColors.textSecondary,
        )
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp)
                .clip(RoundedCornerShape(50))
                .background(AppColors.cardSubtle),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(fraction)
                    .height(6.dp)
                    .clip(RoundedCornerShape(50))
                    .background(barColor),
            )
        }
    }
}

/** Sheet for per-session manual attendance: toggle present, or mark all present. */
@Composable
fun ManualAttendanceSheet(
    state: AttendanceUiState,
    onDismiss: () -> Unit,
    onToggle: (Int) -> Unit,
    onMarkAll: () -> Unit,
) {
    val strings = LocalStrings.current
    var pendingRemoval by remember(state.sheetSessionId) { mutableStateOf<StudentRef?>(null) }
    SheetOverlay(visible = state.sheetSessionId != null, title = strings.assistantManualAttendanceTitle, onDismiss = onDismiss, heightFraction = 0.9f, icon = Icons.Outlined.DoneAll) {
        // Reset the filter each time a sheet opens for a fresh session.
        var query by remember(state.sheetSessionId) { mutableStateOf("") }
        val roster = remember(state.roster, query) {
            if (query.isBlank()) state.roster
            else state.roster.filter {
                it.fullName.contains(query, ignoreCase = true) ||
                    it.indexNumber.toString().contains(query)
            }
        }

        // Fill the sheet so the roster takes the remaining height — no dead gap
        // above a floating button. Header (count + "Svi prisutni") and search stay
        // pinned at the top; the list scrolls beneath them.
        Column(
            modifier = Modifier.fillMaxSize().padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    strings.assistantPresentCountFormat(state.present.size, state.roster.size),
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textSecondary,
                    modifier = Modifier.weight(1f),
                )
                GlassGhostButton(
                    text = strings.assistantMarkAllPresentAction,
                    icon = Icons.Outlined.DoneAll,
                    enabled = !state.busy && state.roster.isNotEmpty(),
                    onClick = onMarkAll,
                    modifier = Modifier.padding(start = 8.dp).widthIn(max = 160.dp),
                )
            }

            // Search keeps the list usable when a subject has dozens of students.
            if (state.roster.size > 8) {
                InlineSearchField(
                    value = query,
                    onValueChange = { query = it },
                    placeholder = strings.assistantSearchStudentPlaceholder,
                )
            }

            Box(Modifier.fillMaxWidth().weight(1f)) {
                if (state.roster.isEmpty()) {
                    EmptyState(strings.assistantNoStudentsTitle, strings.assistantNoStudentsSubtitle, icon = Icons.Outlined.Check)
                } else if (roster.isEmpty()) {
                    EmptyState(strings.searchNoResultsTitle, strings.assistantNoResultsStudentSubtitle, icon = Icons.Outlined.Check)
                } else {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(roster, key = { it.id }) { student ->
                            AttendanceRow(
                                student = student,
                                present = student.id in state.present,
                                onToggle = {
                                    if (student.id in state.present) pendingRemoval = student
                                    else onToggle(student.id)
                                },
                            )
                        }
                    }
                }
            }
        }
    }
    DestructiveConfirmationOverlay(
        visible = pendingRemoval != null,
        title = strings.assistantRemoveAttendanceTitle,
        message = pendingRemoval?.let { strings.assistantRemoveAttendanceMessageFormat(it.fullName) }.orEmpty(),
        confirmText = strings.assistantRemoveAction,
        onDismiss = { pendingRemoval = null },
        onConfirm = {
            pendingRemoval?.let { onToggle(it.id) }
            pendingRemoval = null
        },
    )
}

@Composable
private fun AttendanceRow(student: StudentRef, present: Boolean, onToggle: () -> Unit) {
    val strings = LocalStrings.current
    val initials = student.fullName.split(" ").mapNotNull { it.firstOrNull()?.uppercaseChar() }.take(2).joinToString("").ifBlank { "?" }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(if (present) AppColors.mint.copy(alpha = 0.14f) else AppColors.cardSubtle)
            .clickableNoRipple(onToggle)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier.size(36.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) {
            Text(initials, style = MaterialTheme.typography.labelLarge, color = AppColors.primary, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)
        }
        Column(Modifier.padding(start = 12.dp).weight(1f)) {
            Text(student.fullName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
            Text(
                student.indexLabel ?: "—",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
                maxLines = 1,
            )
        }
        Box(
            modifier = Modifier
                .size(26.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(if (present) AppColors.mint else AppColors.cardSubtle),
            contentAlignment = Alignment.Center,
        ) {
            if (present) Icon(Icons.Outlined.Check, contentDescription = strings.attendancePresent, tint = AppColors.onPrimary, modifier = Modifier.size(16.dp))
        }
    }
}
