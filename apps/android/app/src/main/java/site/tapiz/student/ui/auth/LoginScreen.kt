package site.tapiz.student.ui.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.TapizLogo
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.GlassSurface
import site.tapiz.student.ui.components.GlassTextField
import site.tapiz.student.ui.components.clickableNoRipple
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.PersonAdd
import site.tapiz.student.ui.theme.AppColors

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
    // Forgot-password is a bottom-sheet overlay (like notifications), not a route.
    var forgotOpen by rememberSaveable { mutableStateOf(false) }

  Box(Modifier.fillMaxSize()) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
            .padding(horizontal = 24.dp, vertical = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Column(
            modifier = Modifier.widthIn(max = 480.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            GlassSurface(modifier = Modifier.size(72.dp), shape = CircleShape) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    TapizLogo(size = 38.dp, tile = false)
                }
            }
            Spacer(Modifier.height(18.dp))
            Text(
                "Tapiz",
                style = MaterialTheme.typography.headlineLarge,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
            )
            Text(
                "Tvoj studentski prostor, na jednom mestu.",
                style = MaterialTheme.typography.bodyLarge,
                color = AppColors.textSecondary,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(32.dp))

            GlassCard(modifier = Modifier.fillMaxWidth(), contentPadding = androidx.compose.foundation.layout.PaddingValues(24.dp)) {
                Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
                    if (!state.twoFactorRequired) {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                "Dobro došao nazad",
                                style = MaterialTheme.typography.titleLarge,
                                color = AppColors.textPrimary,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Text(
                                "Prijavi se svojim fakultetskim nalogom.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textMuted,
                            )
                        }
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
                            loadingText = "Prijavljivanje…",
                            icon = Icons.AutoMirrored.Filled.Login,
                        )
                        GlassGhostButton(text = "Nemaš nalog? Registruj se", onClick = onGoRegister, icon = Icons.Outlined.PersonAdd)
                        Text(
                            "Zaboravljena lozinka?",
                            style = MaterialTheme.typography.labelLarge,
                            color = AppColors.primary,
                            fontWeight = FontWeight.SemiBold,
                            textAlign = TextAlign.Center,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickableNoRipple { forgotOpen = true },
                        )
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                "Još samo jedan korak",
                                style = MaterialTheme.typography.titleLarge,
                                color = AppColors.textPrimary,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Text(
                                "Unesi 6-cifreni kod za potvrdu identiteta.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textMuted,
                            )
                        }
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
                            loadingText = "Provera…",
                            icon = Icons.Outlined.Check,
                        )
                    }
                }
            }
        }
    }

    ForgotPasswordOverlay(visible = forgotOpen, onDismiss = { forgotOpen = false })
  }
}
