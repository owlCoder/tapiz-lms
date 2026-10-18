package rs.tapizlabs.lms.ui.auth

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Pin
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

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
    var forgotOpen by rememberSaveable { mutableStateOf(false) }
    val backdropBlur by
        animateDpAsState(
            if (forgotOpen) 14.dp else 0.dp,
            Motion.enterTween(200),
            label = "loginBackdropBlur",
        )
    Box(Modifier.fillMaxSize()) {
        Box(Modifier.fillMaxSize().blur(backdropBlur)) {
            AuthScaffold(title = "Tapiz LMS", subtitle = strings.loginSubtitle) {
                AuthFormCard {
                    if (state.twoFactorRequired) {
                        Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
                            Text(
                                strings.loginOneMoreStepTitle,
                                style = MaterialTheme.typography.titleLarge,
                                color = AppColors.textPrimary,
                            )
                            Text(
                                strings.loginTwoFactorSubtitle,
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textMuted,
                            )
                            GlassTextField(
                                code,
                                {
                                    code =
                                        it.filter { c ->
                                                c.isDigit() || c.uppercaseChar() in 'A'..'F'
                                            }
                                            .take(10)
                                    vm.clearError()
                                },
                                strings.twoFactorCodeLabel,
                                keyboardType = KeyboardType.Ascii,
                                leadingIcon = Icons.Filled.Pin,
                                imeAction = ImeAction.Done,
                                onImeAction = { vm.verify2fa(code, onLoggedIn) },
                                enabled = !state.loading,
                            )
                            state.error?.let { ErrorBanner(it) }
                            GlassButton(
                                strings.actionConfirm,
                                { vm.verify2fa(code, onLoggedIn) },
                                enabled = Regex("(?:[0-9]{6}|[0-9a-fA-F]{10})").matches(code),
                                loading = state.loading,
                                loadingText = strings.checkingLabel,
                                icon = Icons.Outlined.Check,
                            )
                            GlassGhostButton(
                                strings.actionBack,
                                {
                                    code = ""
                                    vm.cancelTwoFactor()
                                },
                                enabled = !state.loading,
                                icon = Icons.AutoMirrored.Filled.KeyboardArrowLeft,
                            )
                        }
                    } else {
                        LoginCredentialsForm(
                            email,
                            {
                                email = it
                                vm.clearError()
                            },
                            password,
                            {
                                password = it
                                vm.clearError()
                            },
                            state.error,
                            state.loading,
                            { vm.login(email, password, onLoggedIn) },
                            { forgotOpen = true },
                            onGoRegister,
                        )
                    }
                }
            }
        }
        ForgotPasswordOverlay(visible = forgotOpen, onDismiss = { forgotOpen = false })
    }
}

/** Same credentials composition as the web form, shared with local visual verification. */
@Composable
internal fun LoginCredentialsForm(
    email: String,
    onEmailChange: (String) -> Unit,
    password: String,
    onPasswordChange: (String) -> Unit,
    error: String?,
    loading: Boolean,
    onSubmit: () -> Unit,
    onForgot: () -> Unit,
    onGoRegister: () -> Unit,
) {
    val strings = LocalStrings.current
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        Text(
            strings.loginWelcomeBackTitle,
            style = MaterialTheme.typography.titleLarge,
            color = AppColors.textPrimary,
        )
        Text(
            strings.loginWelcomeBackSubtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textMuted,
        )
        GlassTextField(
            email,
            onEmailChange,
            strings.emailLabel,
            keyboardType = KeyboardType.Email,
            imeAction = ImeAction.Next,
            leadingIcon = Icons.Filled.Email,
            enabled = !loading,
        )
        GlassTextField(
            password,
            onPasswordChange,
            strings.passwordLabel,
            isPassword = true,
            imeAction = ImeAction.Done,
            onImeAction = onSubmit,
            leadingIcon = Icons.Filled.Lock,
            enabled = !loading,
        )
        error?.let { ErrorBanner(it) }
        GlassButton(
            strings.actionLogin,
            onSubmit,
            loading = loading,
            loadingText = strings.loginInProgressLabel,
            icon = Icons.AutoMirrored.Filled.Login,
        )
        Text(
            strings.forgotPasswordAction,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.primary,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth().padding(vertical = 5.dp).clickableNoRipple(onForgot),
        )
        GlassGhostButton(
            strings.registerPromptAction,
            onGoRegister,
            enabled = !loading,
            icon = Icons.Outlined.PersonAdd,
        )
    }
}
