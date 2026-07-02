package rs.tapizlabs.lms.admin.ui.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/**
 * One-time recovery codes screen shown right after TOTP setup is confirmed.
 * The admin must acknowledge they've saved the codes before continuing —
 * these codes are never shown again.
 */
@Composable
internal fun RecoveryCodesScreen(vm: LoginViewModel) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val clipboard = LocalClipboardManager.current

    AuthScaffold {
        Text(
            stringResource(R.string.auth_recovery_title),
            style = MaterialTheme.typography.displayMedium,
            color = AppColors.textPrimary,
        )
        Spacer(Modifier.height(Spacing.sm))
        Text(
            stringResource(R.string.auth_recovery_subtitle),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )

        Spacer(Modifier.height(Spacing.lg))

        // Plain two-column grid (not lazy: the scaffold already scrolls, and
        // there are only ever ~10 codes).
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(20.dp))
                .background(AppColors.card)
                .padding(Spacing.lg),
            verticalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            state.recoveryCodes.chunked(2).forEach { rowCodes ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
                ) {
                    rowCodes.forEach { code ->
                        Text(
                            code,
                            style = MaterialTheme.typography.bodyMedium.copy(fontFamily = FontFamily.Monospace),
                            color = AppColors.hero,
                            modifier = Modifier.weight(1f),
                        )
                    }
                    if (rowCodes.size == 1) Spacer(Modifier.weight(1f))
                }
            }
        }

        Spacer(Modifier.height(Spacing.md))

        Button(
            onClick = { clipboard.setText(AnnotatedString(state.recoveryCodes.joinToString("\n"))) },
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = AppColors.cardAlt,
                contentColor = AppColors.textPrimary,
            ),
        ) {
            Icon(Icons.Filled.ContentCopy, contentDescription = null, modifier = Modifier.padding(end = Spacing.sm))
            Text(stringResource(R.string.auth_recovery_copy_all))
        }

        Spacer(Modifier.height(Spacing.lg))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Checkbox(
                checked = state.recoveryCodesSaved,
                onCheckedChange = vm::onRecoveryCodesSavedChange,
                colors = CheckboxDefaults.colors(
                    checkedColor = AppColors.hero,
                    checkmarkColor = AppColors.onHero,
                    uncheckedColor = AppColors.border,
                ),
            )
            Text(
                stringResource(R.string.auth_recovery_saved_checkbox),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
            )
        }

        Spacer(Modifier.height(Spacing.md))

        AuthPrimaryButton(
            label = stringResource(R.string.auth_recovery_continue_button),
            onClick = vm::finishRecoveryCodes,
            enabled = state.recoveryCodesSaved,
        )
    }
}
