package rs.tapizlms.app.ui.assistant.attendance

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Autorenew
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.DoneAll
import androidx.compose.material.icons.outlined.QrCode2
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlms.app.data.model.SESSION_TYPES
import rs.tapizlms.app.data.model.StudentRef
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassDropdown
import rs.tapizlms.app.ui.components.GlassGhostButton
import rs.tapizlms.app.ui.components.GlassTextField
import rs.tapizlms.app.ui.components.InlineSearchField
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.components.clickableNoRipple
import rs.tapizlms.app.ui.theme.AppColors

/** Sheet to start a new session: optional session number + type → generate QR. */
@Composable
fun GenerateQrSheet(
    visible: Boolean,
    busy: Boolean,
    onDismiss: () -> Unit,
    onGenerate: (sessionNumber: Int?, sessionType: String?) -> Unit,
) {
    SheetOverlay(visible = visible, title = "Generiši QR", onDismiss = onDismiss, heightFraction = null) {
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
                label = { it },
                placeholder = "Tip sesije",
            )
            GlassTextField(
                value = number,
                onValueChange = { v -> number = v.filter { it.isDigit() } },
                label = "Broj sesije",
                keyboardType = KeyboardType.Number,
            )
            GlassButton(
                text = "Generiši",
                icon = Icons.Outlined.QrCode2,
                enabled = valid && !busy,
                loading = busy,
                loadingText = "Generisanje…",
                onClick = { onGenerate(number.toIntOrNull(), type) },
            )
        }
    }
}

/** Sheet showing the active QR (server-rendered PNG) with rotate / invalidate. */
@Composable
fun QrDisplaySheet(
    qr: rs.tapizlms.app.data.model.QrSession?,
    busy: Boolean,
    onDismiss: () -> Unit,
    onRotate: () -> Unit,
    onInvalidate: () -> Unit,
) {
    SheetOverlay(visible = qr != null, title = "QR kod", onDismiss = onDismiss, heightFraction = null) {
        if (qr == null) return@SheetOverlay
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                qr.sessionType.ifBlank { "Sesija ${qr.sessionNumber}" },
                style = MaterialTheme.typography.titleMedium,
                color = AppColors.textPrimary,
                textAlign = TextAlign.Center,
            )
            QrImage(dataUrl = qr.qrDataUrl, modifier = Modifier.padding(horizontal = 24.dp))
            Text(
                "Studenti skeniraju ovaj kod da evidentiraju prisustvo.",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
                textAlign = TextAlign.Center,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                GlassGhostButton(
                    text = "Rotiraj",
                    icon = Icons.Outlined.Autorenew,
                    enabled = !busy,
                    onClick = onRotate,
                    modifier = Modifier.weight(1f),
                )
                GlassGhostButton(
                    text = "Zatvori sesiju",
                    icon = Icons.Outlined.QrCode2,
                    enabled = !busy,
                    onClick = onInvalidate,
                    modifier = Modifier.weight(1f),
                )
            }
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
    SheetOverlay(visible = state.sheetSessionId != null, title = "Ručno prisustvo", onDismiss = onDismiss, heightFraction = 0.85f) {
        // Reset the filter each time a sheet opens for a fresh session.
        var query by remember(state.sheetSessionId) { mutableStateOf("") }
        val roster = remember(state.roster, query) {
            if (query.isBlank()) state.roster
            else state.roster.filter {
                it.fullName.contains(query, ignoreCase = true) ||
                    it.indexNumber.toString().contains(query)
            }
        }

        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "Prisutno: ${state.present.size}/${state.roster.size}",
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textSecondary,
                    modifier = Modifier.weight(1f),
                )
                GlassGhostButton(
                    text = "Svi prisutni",
                    icon = Icons.Outlined.DoneAll,
                    enabled = !state.busy && state.roster.isNotEmpty(),
                    onClick = onMarkAll,
                    modifier = Modifier.padding(start = 8.dp),
                )
            }

            // Search keeps the list usable when a subject has dozens of students.
            if (state.roster.size > 8) {
                InlineSearchField(
                    value = query,
                    onValueChange = { query = it },
                    placeholder = "Pretraži studenta (ime ili indeks)",
                )
            }

            Box(Modifier.fillMaxWidth().heightIn(min = 120.dp, max = 480.dp)) {
                if (state.roster.isEmpty()) {
                    EmptyState("Nema upisanih studenata", "Upiši studente na predmet da bi vodio prisustvo.", icon = Icons.Outlined.Check)
                } else if (roster.isEmpty()) {
                    EmptyState("Nema rezultata", "Nijedan student ne odgovara pretrazi.", icon = Icons.Outlined.Check)
                } else {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(roster, key = { it.id }) { student ->
                            AttendanceRow(
                                student = student,
                                present = student.id in state.present,
                                onToggle = { onToggle(student.id) },
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AttendanceRow(student: StudentRef, present: Boolean, onToggle: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(if (present) AppColors.mint.copy(alpha = 0.14f) else AppColors.cardSubtle)
            .clickableNoRipple(onToggle)
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(student.fullName, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
            Text(
                listOfNotNull(
                    student.indexNumber.takeIf { it > 0 }?.let { "#$it" },
                    student.smer.ifBlank { null },
                    student.grupa?.let { "gr. $it" },
                ).joinToString(" · "),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
                maxLines = 1,
            )
        }
        Box(
            modifier = Modifier
                .size(26.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(if (present) AppColors.mint else AppColors.surfaceSolid),
            contentAlignment = Alignment.Center,
        ) {
            if (present) Icon(Icons.Outlined.Check, contentDescription = "Prisutan", tint = AppColors.onPrimary, modifier = Modifier.size(16.dp))
        }
    }
}
