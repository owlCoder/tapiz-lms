package rs.tapizlabs.lms.admin.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.theme.AdminAnimatedBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlabs.lms.admin.ui.theme.TapizLogo

/**
 * Top-level auth flow entry point. Routes between the credentials step, the
 * TOTP verify step (existing admins), the forced first-time TOTP setup
 * wizard, and the one-time recovery-codes screen — all driven by
 * [LoginViewModel.uiState.step]. [onLoggedIn] fires once a token has been
 * persisted and the app should navigate to the main scaffold.
 */
@Composable
fun AuthScreen(onLoggedIn: () -> Unit, vm: LoginViewModel = hiltViewModel()) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    if (state.loggedIn) {
        onLoggedIn()
        return
    }

    when (state.step) {
        AuthStep.CREDENTIALS -> LoginScreen(vm = vm)
        AuthStep.TOTP_VERIFY -> TotpVerifyScreen(vm = vm)
        AuthStep.TOTP_SETUP -> TotpSetupWizard(vm = vm)
        AuthStep.RECOVERY_CODES -> RecoveryCodesScreen(vm = vm)
    }
}

private enum class LoginStep { Email, Password }

/**
 * Email + password credentials step — split into two sub-steps (email, then
 * password) with a slide/fade transition between them, matching the Tapiz
 * Boards login flow. No SSO or registration entry points here: this app is
 * for existing super-admins only.
 */
@Composable
private fun LoginScreen(vm: LoginViewModel) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var step by rememberSaveable { mutableStateOf(LoginStep.Email) }

    AuthScaffold {
        Text(
            stringResource(R.string.auth_title),
            style = MaterialTheme.typography.headlineMedium,
            color = AppColors.textPrimary,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(Spacing.sm))
        Text(
            stringResource(R.string.auth_login_subtitle),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )

        Spacer(Modifier.height(Spacing.xl))

        AnimatedContent(
            targetState = step,
            transitionSpec = {
                val forward = targetState == LoginStep.Password
                val dir = if (forward) 1 else -1
                (slideInHorizontally(tween(220)) { it * dir } + fadeIn(tween(220)))
                    .togetherWith(slideOutHorizontally(tween(160)) { -it * dir } + fadeOut(tween(160)))
            },
            label = "adminLoginStep",
        ) { current ->
            when (current) {
                LoginStep.Email -> EmailStep(
                    email = state.email,
                    onEmailChange = vm::onEmailChange,
                    error = state.error,
                    onNext = {
                        if (state.email.isNotBlank()) step = LoginStep.Password
                    },
                )
                LoginStep.Password -> PasswordStep(
                    email = state.email,
                    password = state.password,
                    onPasswordChange = vm::onPasswordChange,
                    error = state.error,
                    loading = state.isLoading,
                    onBack = { step = LoginStep.Email },
                    onSubmit = vm::login,
                )
            }
        }
    }
}

@Composable
private fun EmailStep(
    email: String,
    onEmailChange: (String) -> Unit,
    error: String?,
    onNext: () -> Unit,
) {
    Column {
        OutlinedTextField(
            value = email,
            onValueChange = onEmailChange,
            label = { Text(stringResource(R.string.auth_email_label)) },
            leadingIcon = {
                Icon(Icons.Filled.Email, contentDescription = null, tint = AppColors.textSecondary)
            },
            singleLine = true,
            shape = AuthFieldShape,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next),
            keyboardActions = KeyboardActions(onNext = { onNext() }),
            modifier = Modifier.fillMaxWidth(),
            colors = authTextFieldColors(),
        )

        if (error != null) {
            Spacer(Modifier.height(Spacing.md))
            Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
        }

        Spacer(Modifier.height(Spacing.xl))

        AuthPrimaryButton(
            label = stringResource(R.string.auth_next),
            onClick = onNext,
            icon = Icons.AutoMirrored.Filled.ArrowForward,
        )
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
) {
    Column {
        Text(
            email,
            style = MaterialTheme.typography.bodySmall,
            color = AppColors.textSecondary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Spacer(Modifier.height(Spacing.sm))
        OutlinedTextField(
            value = password,
            onValueChange = onPasswordChange,
            label = { Text(stringResource(R.string.auth_password_label)) },
            leadingIcon = {
                Icon(Icons.Filled.Lock, contentDescription = null, tint = AppColors.textSecondary)
            },
            singleLine = true,
            visualTransformation = PasswordVisualTransformation(),
            shape = AuthFieldShape,
            enabled = !loading,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
            keyboardActions = KeyboardActions(onDone = { onSubmit() }),
            modifier = Modifier.fillMaxWidth(),
            colors = authTextFieldColors(),
        )

        if (error != null) {
            Spacer(Modifier.height(Spacing.md))
            Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
        }

        Spacer(Modifier.height(Spacing.xl))

        AuthPrimaryButton(
            label = stringResource(R.string.auth_login_button),
            onClick = onSubmit,
            loading = loading,
            icon = Icons.AutoMirrored.Filled.Login,
        )

        Spacer(Modifier.height(Spacing.sm))

        OutlinedButton(
            onClick = onBack,
            enabled = !loading,
            shape = AuthFieldShape,
            modifier = Modifier.fillMaxWidth().height(54.dp),
            border = androidx.compose.foundation.BorderStroke(1.dp, AppColors.border),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.textSecondary),
        ) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(Spacing.sm))
            Text(stringResource(R.string.auth_back), fontWeight = FontWeight.Bold)
        }
    }
}

/**
 * Shared shell used by every step of the auth flow: the
 * full-bleed [AdminAnimatedBackground] canvas with a centred brand mark above
 * a glass card that holds the step's title/subtitle/form — matching the
 * reference login layout shared across the Tapiz ecosystem apps (logo, app
 * name, short description, then all fields/buttons inside one rounded card).
 * The whole thing scrolls so small screens / the keyboard never clip the form.
 */
@Composable
internal fun AuthScaffold(content: @Composable ColumnScope.() -> Unit) {
    AdminAnimatedBackground {
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding(),
        ) {
            val viewportHeight = maxHeight
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = Spacing.xxl),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Column(
                    modifier = Modifier
                        .widthIn(max = 420.dp)
                        .fillMaxWidth()
                        .heightIn(min = viewportHeight),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Spacer(Modifier.height(Spacing.xxl))
                    // Flexible gaps: 1f above / 0.7f below drop the form into
                    // the centre-lower area of the viewport.
                    Spacer(Modifier.weight(1f))
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(20.dp))
                            .background(AppColors.card)
                            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
                            .padding(Spacing.xl),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        TapizLogo(size = 56.dp, tile = false, glyphColor = AppColors.textPrimary)
                        Spacer(Modifier.height(Spacing.md))
                        content()
                    }
                    Spacer(Modifier.weight(0.7f))
                    Spacer(Modifier.height(Spacing.xxl))
                }
            }
        }
    }
}

/** Shared filled text-field palette for every auth step. */
@Composable
internal fun authTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border.copy(alpha = 0.6f),
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedContainerColor = AppColors.cardAlt,
    unfocusedContainerColor = AppColors.cardAlt,
    focusedTextColor = AppColors.textPrimary,
    unfocusedTextColor = AppColors.textPrimary,
    cursorColor = AppColors.hero,
)

/** Shared corner radius for every auth-step input/button — kept in one place so it's easy to keep in sync across steps. */
internal val AuthFieldShape = RoundedCornerShape(12.dp)

/**
 * Full-width hero primary CTA shared by every auth step. When [icon] is
 * set it renders before the label (hidden while [loading]).
 */
@Composable
internal fun AuthPrimaryButton(
    label: String,
    onClick: () -> Unit,
    loading: Boolean = false,
    enabled: Boolean = true,
    icon: ImageVector? = null,
) {
    Button(
        // Stay on the hero container while loading (so the onHero spinner is
        // visible) and swallow clicks instead of disabling the button.
        onClick = { if (!loading) onClick() },
        enabled = enabled,
        shape = AuthFieldShape,
        // 44dp thin control height (shared Soft/iOS look) — not the Material3 ~54dp default.
        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        modifier = Modifier
            .fillMaxWidth()
            .height(44.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = AppColors.surfaceInverse,
            contentColor = AppColors.textInverse,
            disabledContainerColor = AppColors.cardAlt,
            disabledContentColor = AppColors.textSecondary,
        ),
    ) {
        if (loading) {
            CircularProgressIndicator(
                color = AppColors.textInverse,
                modifier = Modifier.size(18.dp),
                strokeWidth = 2.dp,
            )
        } else {
            if (icon != null) {
                Icon(icon, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(Spacing.sm))
            }
            Text(label, fontWeight = FontWeight.SemiBold)
        }
    }
}
