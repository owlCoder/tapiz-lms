package site.tapiz.student.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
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
import androidx.compose.runtime.setValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.PersonAdd
import site.tapiz.student.ui.theme.AppColors
import site.tapiz.student.ui.theme.Motion

/** The login card walks the student through one step at a time. */
private enum class LoginStep { Email, Password }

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
    var step by rememberSaveable { mutableStateOf(LoginStep.Email) }
    // Forgot-password is a bottom-sheet overlay (like notifications), not a route.
    var forgotOpen by rememberSaveable { mutableStateOf(false) }

    // Soft-blur the form behind the reset sheet, matching the overlay backdrop
    // language used across the authenticated area (no-op below API 31).
    val backdropBlur by animateDpAsState(
        targetValue = if (forgotOpen) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "loginBackdropBlur",
    )

  Box(Modifier.fillMaxSize()) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .blur(backdropBlur)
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
                if (state.twoFactorRequired) {
                    TwoFactorStep(
                        code = code,
                        // Cap at the 6 digits the server expects so the input can't
                        // overflow into a raw "Too big" validation error.
                        onCodeChange = { code = it.filter(Char::isDigit).take(6); vm.clearError() },
                        error = state.error,
                        loading = state.loading,
                        onVerify = { vm.verify2fa(code, onLoggedIn) },
                    )
                } else {
                    // Email → password as two animated sub-steps in the same card.
                    AnimatedContent(
                        targetState = step,
                        transitionSpec = {
                            val forward = targetState == LoginStep.Password
                            val dir = if (forward) 1 else -1
                            (slideInHorizontally(Motion.enterTween()) { full -> dir * full } +
                                fadeIn(tween(Motion.Normal)))
                                .togetherWith(
                                    slideOutHorizontally(Motion.exitTween()) { full -> -dir * full } +
                                        fadeOut(tween(Motion.Fast)),
                                )
                        },
                        label = "loginStep",
                    ) { current ->
                        when (current) {
                            LoginStep.Email -> EmailStep(
                                email = email,
                                onEmailChange = { email = it; vm.clearError() },
                                error = state.error,
                                onNext = {
                                    if (email.isBlank()) vm.showError("Unesite email.")
                                    else { vm.clearError(); step = LoginStep.Password }
                                },
                                onGoRegister = onGoRegister,
                            )
                            LoginStep.Password -> PasswordStep(
                                email = email,
                                password = password,
                                onPasswordChange = { password = it; vm.clearError() },
                                error = state.error,
                                loading = state.loading,
                                onBack = { vm.clearError(); step = LoginStep.Email },
                                onSubmit = { vm.login(email, password, onLoggedIn) },
                                onForgot = { forgotOpen = true },
                            )
                        }
                    }
                }
            }
        }
    }

    ForgotPasswordOverlay(visible = forgotOpen, onDismiss = { forgotOpen = false })
  }
}

@Composable
private fun EmailStep(
    email: String,
    onEmailChange: (String) -> Unit,
    error: String?,
    onNext: () -> Unit,
    onGoRegister: () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        StepHeader(
            title = "Dobro došao nazad",
            subtitle = "Unesi svoj fakultetski email da nastaviš.",
        )
        GlassTextField(
            value = email,
            onValueChange = onEmailChange,
            label = "Email",
            keyboardType = KeyboardType.Email,
            imeAction = ImeAction.Next,
            onImeAction = onNext,
        )
        error?.let { ErrorBanner(it) }
        GlassButton(
            text = "Dalje",
            onClick = onNext,
            icon = Icons.AutoMirrored.Filled.ArrowForward,
        )
        GlassGhostButton(text = "Nemaš nalog? Registruj se", onClick = onGoRegister, icon = Icons.Outlined.PersonAdd)
    }
}

@Composable
private fun PasswordStep(
    email: String,
    password: String,
    onPasswordChange: (String) -> Unit,
    error: String?,
    loading: Boolean,
    onBack: () -> Unit,
    onSubmit: () -> Unit,
    onForgot: () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        StepHeader(
            title = "Unesi lozinku",
            subtitle = email,
        )
        GlassTextField(
            value = password,
            onValueChange = onPasswordChange,
            label = "Lozinka",
            isPassword = true,
            imeAction = ImeAction.Done,
            onImeAction = onSubmit,
        )
        error?.let { ErrorBanner(it) }
        GlassButton(
            text = "Prijavi se",
            onClick = onSubmit,
            loading = loading,
            loadingText = "Prijavljivanje…",
            icon = Icons.AutoMirrored.Filled.Login,
        )
        GlassGhostButton(text = "Nazad", onClick = onBack, icon = Icons.AutoMirrored.Filled.ArrowBack)
        Text(
            "Zaboravljena lozinka?",
            style = MaterialTheme.typography.labelLarge,
            color = AppColors.primary,
            fontWeight = FontWeight.SemiBold,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .fillMaxWidth()
                .clickableNoRipple(onForgot),
        )
    }
}

@Composable
private fun TwoFactorStep(
    code: String,
    onCodeChange: (String) -> Unit,
    error: String?,
    loading: Boolean,
    onVerify: () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        StepHeader(
            title = "Još samo jedan korak",
            subtitle = "Unesi 6-cifreni kod za potvrdu identiteta.",
        )
        GlassTextField(
            value = code,
            onValueChange = onCodeChange,
            label = "Kod",
            keyboardType = KeyboardType.Number,
            imeAction = ImeAction.Done,
            onImeAction = onVerify,
        )
        error?.let { ErrorBanner(it) }
        GlassButton(
            text = "Potvrdi",
            onClick = onVerify,
            loading = loading,
            loadingText = "Provera…",
            icon = Icons.Outlined.Check,
        )
    }
}

@Composable
private fun StepHeader(title: String, subtitle: String) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(
            title,
            style = MaterialTheme.typography.titleLarge,
            color = AppColors.textPrimary,
            fontWeight = FontWeight.SemiBold,
        )
        Text(
            subtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textMuted,
        )
    }
}
