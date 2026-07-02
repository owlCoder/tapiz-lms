package rs.tapizlabs.lms.admin.ui.auth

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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.theme.AdminAnimatedBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlabs.lms.admin.ui.theme.TapizAdminWordmark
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

/** Email + password credentials step. */
@Composable
private fun LoginScreen(vm: LoginViewModel) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    AuthScaffold {
        Text(
            stringResource(R.string.auth_title),
            style = MaterialTheme.typography.displayMedium,
            color = AppColors.textPrimary,
        )
        Spacer(Modifier.height(Spacing.sm))
        Text(
            stringResource(R.string.auth_login_subtitle),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )

        Spacer(Modifier.height(Spacing.xl))

        OutlinedTextField(
            value = state.email,
            onValueChange = vm::onEmailChange,
            label = { Text(stringResource(R.string.auth_email_label)) },
            singleLine = true,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth(),
            colors = authTextFieldColors(),
        )

        Spacer(Modifier.height(Spacing.md))

        OutlinedTextField(
            value = state.password,
            onValueChange = vm::onPasswordChange,
            label = { Text(stringResource(R.string.auth_password_label)) },
            singleLine = true,
            visualTransformation = PasswordVisualTransformation(),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth(),
            colors = authTextFieldColors(),
        )

        if (state.error != null) {
            Spacer(Modifier.height(Spacing.md))
            Text(
                state.error.orEmpty(),
                color = AppColors.danger,
                style = MaterialTheme.typography.bodyMedium,
            )
        }

        Spacer(Modifier.height(Spacing.xl))

        AuthPrimaryButton(
            label = stringResource(R.string.auth_login_button),
            onClick = vm::login,
            loading = state.isLoading,
            icon = Icons.AutoMirrored.Filled.Login,
        )
    }
}

/**
 * Shared dark-fintech shell used by every step of the auth flow: the
 * full-bleed [AdminAnimatedBackground] canvas with the brand row pinned at the
 * top and the step content sitting in the centre-lower area. The whole thing
 * scrolls so small screens / the keyboard never clip the form.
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
                ) {
                    Spacer(Modifier.height(Spacing.xxl))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        TapizLogo(size = 40.dp)
                        Spacer(Modifier.width(Spacing.sm))
                        TapizAdminWordmark()
                    }
                    Spacer(Modifier.height(Spacing.xl))
                    // Flexible gaps: 1f above / 0.7f below drop the form into
                    // the centre-lower area of the viewport.
                    Spacer(Modifier.weight(1f))
                    content()
                    Spacer(Modifier.weight(0.7f))
                    Spacer(Modifier.height(Spacing.xxl))
                }
            }
        }
    }
}

/** Shared dark-filled text-field palette for every auth step. */
@Composable
internal fun authTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border,
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedContainerColor = AppColors.card,
    unfocusedContainerColor = AppColors.card,
    focusedTextColor = AppColors.textPrimary,
    unfocusedTextColor = AppColors.textPrimary,
    cursorColor = AppColors.hero,
)

/**
 * Full-width neon-lime primary CTA shared by every auth step. When [icon] is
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
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier
            .fillMaxWidth()
            .height(54.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = AppColors.hero,
            contentColor = AppColors.onHero,
            disabledContainerColor = AppColors.cardAlt,
            disabledContentColor = AppColors.textSecondary,
        ),
    ) {
        if (loading) {
            CircularProgressIndicator(
                color = AppColors.onHero,
                modifier = Modifier.size(20.dp),
                strokeWidth = 2.dp,
            )
        } else {
            if (icon != null) {
                Icon(icon, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(Spacing.sm))
            }
            Text(label, fontWeight = FontWeight.Bold)
        }
    }
}
