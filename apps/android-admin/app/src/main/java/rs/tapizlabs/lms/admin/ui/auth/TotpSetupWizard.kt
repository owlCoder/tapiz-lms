package rs.tapizlabs.lms.admin.ui.auth

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/**
 * Forced first-time TOTP setup wizard: renders the `otpauthUrl` as a local QR
 * code (zxing), shows the raw secret as a selectable fallback for manual
 * entry, then collects the 6-digit confirmation code.
 */
@Composable
internal fun TotpSetupWizard(vm: LoginViewModel) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val otpauthUrl = state.otpauthUrl
    val secret = state.secret

    AuthScaffold {
        Text(
            stringResource(R.string.auth_totp_setup_title),
            style = MaterialTheme.typography.displayMedium,
            color = AppColors.textPrimary,
        )
        Spacer(Modifier.height(Spacing.sm))
        Text(
            stringResource(R.string.auth_totp_setup_subtitle),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )

        Spacer(Modifier.height(Spacing.xl))

        if (otpauthUrl == null) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = Spacing.xxl),
                contentAlignment = Alignment.Center,
            ) {
                if (state.isSettingUp) {
                    CircularProgressIndicator(color = AppColors.hero)
                } else if (state.setupError != null) {
                    // Fetching the QR/secret failed — never leave the admin
                    // stranded on a dead screen: offer retry or a way back.
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            state.setupError.orEmpty(),
                            color = AppColors.danger,
                            style = MaterialTheme.typography.bodyMedium,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(Modifier.height(Spacing.lg))
                        Button(
                            onClick = vm::retryTotpSetup,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth().height(50.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
                        ) {
                            Icon(Icons.Filled.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(Spacing.sm))
                            Text(stringResource(R.string.auth_totp_setup_retry), fontWeight = FontWeight.Bold)
                        }
                        Spacer(Modifier.height(Spacing.sm))
                        TextButton(
                            onClick = vm::cancelTotpSetup,
                            colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                        ) {
                            Text(stringResource(R.string.auth_totp_setup_cancel))
                        }
                    }
                }
            }
            return@AuthScaffold
        }

        // QR pixels stay black-on-white inside a white card so any
        // authenticator camera can scan them, regardless of theme.
        val qrBitmap = rememberQrBitmap(
            content = otpauthUrl,
            size = 480,
            dark = Color.Black,
            light = Color.White,
        )
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = Spacing.sm),
            contentAlignment = Alignment.Center,
        ) {
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(20.dp))
                    .background(Color.White)
                    .padding(Spacing.md),
            ) {
                Image(
                    bitmap = qrBitmap.asImageBitmap(),
                    contentDescription = stringResource(R.string.auth_totp_setup_qr_description),
                    modifier = Modifier
                        .size(200.dp)
                        .clip(RoundedCornerShape(12.dp)),
                )
            }
        }

        if (secret != null) {
            Spacer(Modifier.height(Spacing.sm))
            Text(
                stringResource(R.string.auth_totp_setup_manual_key_hint),
                style = MaterialTheme.typography.bodySmall,
                color = AppColors.textSecondary,
            )
            Spacer(Modifier.height(Spacing.xs))
            Text(
                secret,
                style = MaterialTheme.typography.bodyMedium.copy(fontFamily = FontFamily.Monospace),
                color = AppColors.hero,
                modifier = Modifier
                    .clip(RoundedCornerShape(12.dp))
                    .background(AppColors.card)
                    .padding(horizontal = Spacing.md, vertical = Spacing.sm),
            )
        }

        Spacer(Modifier.height(Spacing.xl))

        OutlinedTextField(
            value = state.setupCode,
            onValueChange = { if (it.length <= 6 && it.all(Char::isDigit)) vm.onSetupCodeChange(it) },
            label = { Text(stringResource(R.string.auth_totp_setup_code_label)) },
            singleLine = true,
            shape = RoundedCornerShape(16.dp),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
            modifier = Modifier.fillMaxWidth(),
            colors = authTextFieldColors(),
        )

        if (state.setupError != null) {
            Spacer(Modifier.height(Spacing.md))
            Text(
                state.setupError.orEmpty(),
                color = AppColors.danger,
                style = MaterialTheme.typography.bodyMedium,
            )
        }

        Spacer(Modifier.height(Spacing.xl))

        AuthPrimaryButton(
            label = stringResource(R.string.auth_totp_confirm_button),
            onClick = vm::confirmTotpSetup,
            loading = state.isSettingUp,
            icon = Icons.Filled.Check,
        )
    }
}
