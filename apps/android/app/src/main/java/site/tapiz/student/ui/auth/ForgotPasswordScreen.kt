package site.tapiz.student.ui.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.outlined.LockReset
import androidx.compose.material.icons.outlined.VpnKey
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.GlassTextField
import site.tapiz.student.ui.theme.AppColors

/**
 * Forgot-password flow for logged-out users. Step 1: enter email → neutral
 * "check your email" confirmation. Step 2 (optional, from the email link/code):
 * enter the token + new password to finish. Two PasswordViewModels keep the two
 * `done` states independent.
 */
@Composable
fun ForgotPasswordScreen(
    onBack: () -> Unit,
    initialToken: String? = null,
    requestVm: PasswordViewModel = hiltViewModel(key = "reset-request"),
    confirmVm: PasswordViewModel = hiltViewModel(key = "reset-confirm"),
) {
    val reqState by requestVm.state.collectAsStateWithLifecycle()
    val confState by confirmVm.state.collectAsStateWithLifecycle()
    var email by remember { mutableStateOf("") }
    // A deep-linked token jumps straight to the confirm step, pre-filled.
    var showConfirm by remember { mutableStateOf(!initialToken.isNullOrBlank()) }
    var token by remember { mutableStateOf(initialToken.orEmpty()) }
    var newPass by remember { mutableStateOf("") }
    var confirmPass by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
            .padding(horizontal = 20.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        AppTopBar(onBack = onBack, title = "Reset lozinke")

        Column(
            modifier = Modifier.fillMaxWidth().widthIn(max = 480.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            when {
                // Password successfully reset with a token.
                confState.done -> SuccessCard(
                    "Lozinka resetovana",
                    "Možeš se sada prijaviti novom lozinkom.",
                    onBack,
                )

                // Confirm step: token + new password.
                showConfirm -> GlassCard(modifier = Modifier.fillMaxWidth()) {
                    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Text("Unesi kod", style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                        Text(
                            "Nalepi kod iz email-a i postavi novu lozinku (min. 8 karaktera).",
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )
                        GlassTextField(token, { token = it; confirmVm.clearError() }, "Kod iz email-a")
                        GlassTextField(newPass, { newPass = it; confirmVm.clearError() }, "Nova lozinka", isPassword = true)
                        GlassTextField(confirmPass, { confirmPass = it; confirmVm.clearError() }, "Potvrdi lozinku", isPassword = true)
                        confState.error?.let { ErrorBanner(it) }
                        GlassButton(
                            text = "Resetuj lozinku",
                            onClick = { confirmVm.confirmReset(token, newPass, confirmPass) },
                            loading = confState.loading,
                            loadingText = "Resetovanje…",
                            icon = Icons.Outlined.LockReset,
                        )
                    }
                }

                // Request step: email entry. After success show a neutral note.
                else -> GlassCard(modifier = Modifier.fillMaxWidth()) {
                    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Text("Zaboravljena lozinka", style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                        if (reqState.done) {
                            Text(
                                "Ako nalog sa tim email-om postoji, poslali smo link/kod za reset. Proveri inbox.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textSecondary,
                            )
                            GlassButton(text = "Imam kod", onClick = { showConfirm = true }, icon = Icons.Outlined.VpnKey)
                            GlassGhostButton(text = "Nazad na prijavu", onClick = onBack, icon = Icons.AutoMirrored.Outlined.ArrowBack)
                        } else {
                            Text(
                                "Unesi email svog naloga da dobiješ kod za reset lozinke.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textMuted,
                            )
                            GlassTextField(email, { email = it; requestVm.clearError() }, "Email", keyboardType = KeyboardType.Email)
                            reqState.error?.let { ErrorBanner(it) }
                            GlassButton(
                                text = "Pošalji kod",
                                onClick = { requestVm.requestReset(email) },
                                loading = reqState.loading,
                                loadingText = "Slanje…",
                                icon = Icons.AutoMirrored.Outlined.Send,
                            )
                        }
                    }
                }
            }
        }
    }
}
