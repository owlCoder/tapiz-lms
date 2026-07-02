package rs.tapizlabs.lms.admin.ui.auth

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/** Six-digit TOTP verification step for admins who already completed setup. */
@Composable
internal fun TotpVerifyScreen(vm: LoginViewModel) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    AuthScaffold {
        Text(
            stringResource(R.string.auth_totp_verify_title),
            style = MaterialTheme.typography.displayMedium,
            color = AppColors.textPrimary,
        )
        Spacer(Modifier.height(Spacing.sm))
        Text(
            stringResource(R.string.auth_totp_verify_subtitle),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )

        Spacer(Modifier.height(Spacing.xl))

        OutlinedTextField(
            value = state.verifyCode,
            onValueChange = { if (it.length <= 6 && it.all(Char::isDigit)) vm.onVerifyCodeChange(it) },
            label = { Text(stringResource(R.string.auth_totp_code_label)) },
            singleLine = true,
            shape = RoundedCornerShape(16.dp),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
            modifier = Modifier.fillMaxWidth(),
            colors = authTextFieldColors(),
        )

        if (state.verifyError != null) {
            Spacer(Modifier.height(Spacing.md))
            Text(
                state.verifyError.orEmpty(),
                color = AppColors.danger,
                style = MaterialTheme.typography.bodyMedium,
            )
        }

        Spacer(Modifier.height(Spacing.xl))

        AuthPrimaryButton(
            label = stringResource(R.string.auth_totp_confirm_button),
            onClick = vm::verify2fa,
            loading = state.isVerifying,
            icon = Icons.Filled.Check,
        )
    }
}
