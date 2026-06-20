package site.tapiz.student.ui.auth

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.GlassTextField

@Composable
fun LoginScreen(
    onLoggedIn: () -> Unit,
    onGoRegister: () -> Unit,
    vm: AuthViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var code by rememberSaveable { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 64.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
            Text(
                "Tapiz",
                style = androidx.compose.material3.MaterialTheme.typography.headlineLarge,
                color = AppColors.textPrimary,
            )
            Text(
                "Studentski portal",
                style = androidx.compose.material3.MaterialTheme.typography.bodyLarge,
                color = AppColors.textSecondary,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(40.dp))

            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                    if (!state.twoFactorRequired) {
                        Text(
                            "Prijava",
                            style = androidx.compose.material3.MaterialTheme.typography.titleLarge,
                            color = AppColors.textPrimary,
                        )
                        GlassTextField(
                            value = email,
                            onValueChange = { email = it; vm.clearError() },
                            label = "Email",
                            keyboardType = KeyboardType.Email,
                        )
                        GlassTextField(
                            value = password,
                            onValueChange = { password = it; vm.clearError() },
                            label = "Lozinka",
                            isPassword = true,
                        )
                        state.error?.let { ErrorBanner(it) }
                        GlassButton(
                            text = "Prijavi se",
                            onClick = { vm.login(email, password, onLoggedIn) },
                            loading = state.loading,
                        )
                        GlassGhostButton(text = "Nemaš nalog? Registruj se", onClick = onGoRegister)
                    } else {
                        Text(
                            "Dvofaktorska potvrda",
                            style = androidx.compose.material3.MaterialTheme.typography.titleLarge,
                            color = AppColors.textPrimary,
                        )
                        Text(
                            "Unesi 6-cifreni kod.",
                            style = androidx.compose.material3.MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )
                        GlassTextField(
                            value = code,
                            onValueChange = { code = it; vm.clearError() },
                            label = "Kod",
                            keyboardType = KeyboardType.Number,
                        )
                        state.error?.let { ErrorBanner(it) }
                        GlassButton(
                            text = "Potvrdi",
                            onClick = { vm.verify2fa(code, onLoggedIn) },
                            loading = state.loading,
                        )
                    }
                }
            }
    }
}
