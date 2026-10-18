package rs.tapizlabs.lms.ui.assistant.dashboard

import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Autorenew
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Tag
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.QrSession
import rs.tapizlabs.lms.data.model.SESSION_TYPES
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.assistant.attendance.QrCountdown
import rs.tapizlabs.lms.ui.assistant.attendance.QrImage
import rs.tapizlabs.lms.ui.components.DestructiveConfirmationOverlay
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassDangerButton
import rs.tapizlabs.lms.ui.components.GlassDropdown
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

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
    busy: Boolean = false,
    /** Subject whose QR is shown — drives the header title (predmet + akademska godina). */
    qrSubject: Subject? = null,
    onCreate: (subjectId: Int, sessionNumber: Int?, sessionType: String?) -> Unit,
    onRotate: () -> Unit = {},
    onInvalidate: () -> Unit = {},
    onDismiss: () -> Unit,
) {
    val strings = LocalStrings.current
    var pendingClose by remember { mutableStateOf(false) }
    // While a QR is on display, title the sheet with the subject + year and put the session
    // type · number as the subtitle; otherwise it's the picker ("Kreiraj QR", no subtitle).
    val showingQr = createdQr != null
    val headerTitle = if (showingQr && qrSubject != null) {
        listOfNotNull(qrSubject.name.ifBlank { null }, qrSubject.academicYear.ifBlank { null }).joinToString(" · ").ifBlank { strings.assistantDefaultSessionTitle }
    } else {
        strings.assistantQuickActionCreateQr
    }
    val headerSubtitle = if (showingQr) {
        listOfNotNull(
            createdQr?.sessionType?.ifBlank { null },
            strings.assistantSessionNumberFormat(createdQr?.sessionNumber ?: 0).takeIf { (createdQr?.sessionNumber ?: 0) > 0 },
        ).joinToString(" · ").ifBlank { null }
    } else {
        null
    }
    SheetOverlay(
        visible = visible,
        title = headerTitle,
        subtitle = headerSubtitle,
        onDismiss = onDismiss,
        heightFraction = null,
        // Once a QR is generated, the back arrow lets the assistant step back
        // to the subject/type/number picker instead of closing the sheet.
        showBackArrow = showingQr,
        icon = Icons.Outlined.QrCode2,
    ) {
        val focus = LocalFocusManager.current
        val keyboard = LocalSoftwareKeyboardController.current
        var subject by remember(visible) { mutableStateOf<Subject?>(null) }
        var type by remember(visible) { mutableStateOf<String?>(null) }
        var number by remember(visible) { mutableStateOf("") }

        Column(
            modifier = Modifier.weight(1f, fill = false).fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            if (createdQr != null) {
                QrImage(dataUrl = createdQr.qrDataUrl)
                QrCountdown(createdQr)
                Text(
                    strings.assistantScanHint,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.fillMaxWidth(),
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
            } else {
                GlassDropdown(
                    options = subjects,
                    selected = subject,
                    onSelect = { subject = it },
                    label = { it.name },
                    placeholder = strings.assistantSubjectPlaceholder,
                )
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
                val valid = subject != null && !type.isNullOrBlank() && number.toIntOrNull() != null
                GlassButton(
                    text = strings.assistantGenerateAction,
                    icon = Icons.Outlined.QrCode2,
                    enabled = valid && !creating,
                    loading = creating,
                    loadingText = strings.assistantGeneratingLabel,
                    onClick = {
                        // Drop keyboard focus first so the IME collapsing doesn't
                        // swallow this tap (it otherwise needs a second press).
                        keyboard?.hide()
                        focus.clearFocus()
                        subject?.let { onCreate(it.id, number.toIntOrNull(), type) }
                    },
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
