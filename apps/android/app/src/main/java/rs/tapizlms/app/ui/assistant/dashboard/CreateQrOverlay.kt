package rs.tapizlms.app.ui.assistant.dashboard

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlms.app.data.model.QrSession
import rs.tapizlms.app.data.model.SESSION_TYPES
import rs.tapizlms.app.data.model.Subject
import rs.tapizlms.app.ui.assistant.attendance.QrImage
import rs.tapizlms.app.ui.components.GlassButton
import rs.tapizlms.app.ui.components.GlassDropdown
import rs.tapizlms.app.ui.components.GlassTextField
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Dashboard "Kreiraj QR" quick-create overlay: pick a subject, session type and
 * number, generate, then show the resulting QR. A faster path than navigating
 * into a subject's attendance screen when you just want to start a session.
 */
@Composable
fun CreateQrOverlay(
    visible: Boolean,
    subjects: List<Subject>,
    creating: Boolean,
    createdQr: QrSession?,
    onCreate: (subjectId: Int, sessionNumber: Int?, sessionType: String?) -> Unit,
    onDismiss: () -> Unit,
) {
    SheetOverlay(visible = visible, title = "Kreiraj QR", onDismiss = onDismiss, heightFraction = null) {
        var subject by remember(visible) { mutableStateOf<Subject?>(null) }
        var type by remember(visible) { mutableStateOf<String?>(null) }
        var number by remember(visible) { mutableStateOf("") }

        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (createdQr != null) {
                // Generated — show the QR (the live countdown lives in the per-subject
                // attendance screen; here it's a quick "start now" confirmation).
                Text(
                    type ?: subject?.name.orEmpty(),
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
                QrImage(dataUrl = createdQr.qrDataUrl)
                Text(
                    "Studenti skeniraju ovaj kod da evidentiraju prisustvo.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
            } else {
                GlassDropdown(
                    options = subjects,
                    selected = subject,
                    onSelect = { subject = it },
                    label = { it.name },
                    placeholder = "Predmet",
                )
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
                val valid = subject != null && !type.isNullOrBlank() && number.toIntOrNull() != null
                GlassButton(
                    text = "Generiši",
                    icon = Icons.Outlined.QrCode2,
                    enabled = valid && !creating,
                    loading = creating,
                    loadingText = "Generisanje…",
                    onClick = { subject?.let { onCreate(it.id, number.toIntOrNull(), type) } },
                )
            }
        }
    }
}
