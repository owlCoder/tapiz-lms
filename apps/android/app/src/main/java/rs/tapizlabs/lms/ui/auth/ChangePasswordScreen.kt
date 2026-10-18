package rs.tapizlabs.lms.ui.auth

import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.background
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Lock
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.compose.runtime.LaunchedEffect
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Change password as a bottom-sheet overlay (the "reset lozinke delom ekrana"
 * request) instead of a full route. The form body is shared with the overlay
 * chrome from [SheetOverlay]; on success the sheet auto-dismisses.
 */
@Composable
fun ChangePasswordOverlay(
    visible: Boolean,
    onDismiss: () -> Unit,
    vm: PasswordViewModel = hiltViewModel(),
) {
    val strings = LocalStrings.current
    val state by vm.state.collectAsStateWithLifecycle()
    var current by remember { mutableStateOf("") }
    var newPass by remember { mutableStateOf("") }
    var confirm by remember { mutableStateOf("") }

    // Reset the fields/state each time the sheet is opened.
    LaunchedEffect(visible) {
        if (visible) {
            current = ""; newPass = ""; confirm = ""
            vm.reset()
        }
    }
    // Auto-close shortly after a successful change.
    LaunchedEffect(state.done) {
        if (state.done) {
            kotlinx.coroutines.delay(900)
            onDismiss()
        }
    }

    SheetOverlay(visible = visible, title = strings.changePasswordTitle, onDismiss = onDismiss, heightFraction = null, icon = Icons.Outlined.Lock) {
        Column(
            modifier = Modifier
                .weight(1f, fill = false)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .imePadding()
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            if (state.done) {
                SuccessCard(strings.changePasswordSuccessTitle, strings.changePasswordSuccessMessage, onDismiss)
            } else {
                GlassCard(modifier = Modifier.fillMaxWidth()) {
                    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Text(
                            strings.changePasswordDescription,
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )
                        GlassTextField(current, { current = it; vm.clearError() }, strings.currentPasswordLabel, isPassword = true, leadingIcon = Icons.Outlined.Lock)
                        GlassTextField(newPass, { newPass = it; vm.clearError() }, strings.newPasswordLabel, isPassword = true, leadingIcon = Icons.Outlined.Lock)
                        GlassTextField(confirm, { confirm = it; vm.clearError() }, strings.confirmNewPasswordLabel, isPassword = true, leadingIcon = Icons.Outlined.Lock)
                        state.error?.let { ErrorBanner(it) }
                        GlassButton(
                            text = strings.actionSavePassword,
                            onClick = { vm.changePassword(current, newPass, confirm) },
                            loading = state.loading,
                            loadingText = strings.savingLabel,
                            icon = Icons.Outlined.Lock,
                        )
                    }
                }
            }
        }
    }
}

/** Shared success confirmation used by the password screens. */
@Composable
fun SuccessCard(title: String, message: String, onDone: () -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(
                modifier = Modifier.size(56.dp).clip(CircleShape).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Outlined.CheckCircle, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(30.dp))
            }
            Text(title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            Text(message, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, textAlign = TextAlign.Center)
            Spacer(Modifier.height(4.dp))
            GlassButton(text = strings.actionOk, onClick = onDone, icon = Icons.Outlined.Check)
        }
    }
}
