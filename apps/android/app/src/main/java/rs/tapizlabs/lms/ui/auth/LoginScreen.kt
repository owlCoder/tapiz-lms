package rs.tapizlabs.lms.ui.auth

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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Pin
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.PersonAdd
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

/** The login card walks the student through one step at a time. */
private enum class LoginStep { Email, Password }

@Composable
fun LoginScreen(
    onLoggedIn: () -> Unit,
    onGoRegister: () -> Unit,
    vm: AuthViewModel = hiltViewModel(),
) {
    val strings = LocalStrings.current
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
    Box(Modifier.fillMaxSize().blur(backdropBlur)) {
        AuthScaffold(
            title = "Tapiz LMS",
            subtitle = strings.loginSubtitle,
        ) {
            AuthFormCard {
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
                                    if (email.isBlank()) vm.showError(strings.loginEnterEmailError)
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
    val strings = LocalStrings.current
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        StepHeader(
            title = strings.loginWelcomeBackTitle,
            subtitle = strings.loginWelcomeBackSubtitle,
        )
        GlassTextField(
            value = email,
            onValueChange = onEmailChange,
            label = strings.emailLabel,
            keyboardType = KeyboardType.Email,
            imeAction = ImeAction.Next,
            onImeAction = onNext,
            leadingIcon = Icons.Filled.Email,
        )
        error?.let { ErrorBanner(it) }
        GlassButton(
            text = strings.actionNext,
            onClick = onNext,
            icon = Icons.AutoMirrored.Filled.ArrowForward,
        )
        GlassGhostButton(text = strings.registerPromptAction, onClick = onGoRegister, icon = Icons.Outlined.PersonAdd)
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
    val strings = LocalStrings.current
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        StepHeader(
            title = strings.loginEnterPasswordTitle,
            subtitle = email,
        )
        GlassTextField(
            value = password,
            onValueChange = onPasswordChange,
            label = strings.passwordLabel,
            isPassword = true,
            imeAction = ImeAction.Done,
            onImeAction = onSubmit,
            leadingIcon = Icons.Filled.Lock,
        )
        error?.let { ErrorBanner(it) }
        GlassButton(
            text = strings.actionLogin,
            onClick = onSubmit,
            loading = loading,
            loadingText = strings.loginInProgressLabel,
            icon = Icons.AutoMirrored.Filled.Login,
        )
        GlassGhostButton(text = strings.actionBack, onClick = onBack, icon = Icons.AutoMirrored.Filled.KeyboardArrowLeft)
        Text(
            strings.forgotPasswordAction,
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
    val strings = LocalStrings.current
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        StepHeader(
            title = strings.loginOneMoreStepTitle,
            subtitle = strings.loginTwoFactorSubtitle,
        )
        GlassTextField(
            value = code,
            onValueChange = onCodeChange,
            label = strings.twoFactorCodeLabel,
            keyboardType = KeyboardType.Number,
            imeAction = ImeAction.Done,
            onImeAction = onVerify,
            leadingIcon = Icons.Filled.Pin,
        )
        error?.let { ErrorBanner(it) }
        GlassButton(
            text = strings.actionConfirm,
            onClick = onVerify,
            loading = loading,
            loadingText = strings.checkingLabel,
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
