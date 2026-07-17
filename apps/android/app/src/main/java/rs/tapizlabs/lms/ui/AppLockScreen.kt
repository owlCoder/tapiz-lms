package rs.tapizlabs.lms.ui

import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Backspace
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GradientBackground
import rs.tapizlabs.lms.ui.components.TapizLogo
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Full-screen gate shown in place of `MainScaffold` (see [RootNavigation]) while
 * the app lock is enabled and not yet unlocked this process lifetime. Mirrors
 * [rs.tapizlabs.lms.ui.auth.AuthScaffold]'s centered-card layout: brand mark,
 * title/subtitle, and either an auto-triggered biometric prompt or a numeric PIN
 * pad, depending on what's configured.
 */
@Composable
fun AppLockScreen(vm: AppLockViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    val context = LocalContext.current
    val activity = context as? FragmentActivity

    val biometricAvailable = remember(state.biometricEnabled) {
        state.biometricEnabled && activity != null &&
            BiometricManager.from(context).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) ==
            BiometricManager.BIOMETRIC_SUCCESS
    }
    // Once the user explicitly falls back to PIN, don't re-trigger the biometric
    // prompt automatically on the same screen instance.
    var useBiometric by remember(biometricAvailable) { mutableStateOf(biometricAvailable) }
    // Bumped by "try again" so the DisposableEffect key changes and the prompt
    // re-shows even though useBiometric was already true.
    var retryTick by remember { mutableStateOf(0) }

    val onSuccess = rememberUpdatedState(vm::onBiometricSuccess)
    val onFailure = rememberUpdatedState(vm::onBiometricFailed)

    if (activity != null && useBiometric) {
        DisposableEffect(activity, retryTick) {
            val executor = ContextCompat.getMainExecutor(context)
            val prompt = BiometricPrompt(
                activity,
                executor,
                object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                        onSuccess.value.invoke()
                    }

                    override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                        onFailure.value.invoke(errString.toString())
                    }

                    override fun onAuthenticationFailed() {
                        onFailure.value.invoke(null)
                    }
                },
            )
            val promptInfo = BiometricPrompt.PromptInfo.Builder()
                .setTitle(strings.appLockScreenTitle)
                .setSubtitle(strings.appLockScreenSubtitle)
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK)
                .setNegativeButtonText(strings.appLockUsePinInsteadAction)
                .build()
            prompt.authenticate(promptInfo)
            onDispose { prompt.cancelAuthentication() }
        }
    }

    GradientBackground {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .padding(horizontal = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            TapizLogo(size = 44.dp, tile = false, mono = true, glyphColor = AppColors.textPrimary)
            Spacer(Modifier.height(16.dp))
            Text(
                strings.appLockScreenTitle,
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
                textAlign = TextAlign.Center,
            )
            Text(
                strings.appLockScreenSubtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = 6.dp, bottom = 28.dp),
            )

            state.error?.let {
                ErrorBanner(it, modifier = Modifier.widthIn(max = 360.dp).padding(bottom = 16.dp))
            }

            if (useBiometric) {
                GlassCard(
                    modifier = Modifier.widthIn(max = 360.dp).fillMaxWidth(),
                    strong = true,
                    contentPadding = PaddingValues(24.dp),
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Box(
                            modifier = Modifier.size(56.dp).background(AppColors.accentSoft, CircleShape),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(Icons.Outlined.Fingerprint, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(28.dp))
                        }
                        Spacer(Modifier.height(16.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                            GlassGhostButton(
                                strings.appLockTryBiometricAgainAction,
                                onClick = { retryTick++ },
                                icon = Icons.Outlined.Fingerprint,
                                modifier = Modifier.weight(1f),
                            )
                            if (state.hasPinSet) {
                                GlassButton(
                                    strings.appLockUsePinInsteadAction,
                                    onClick = { useBiometric = false },
                                    icon = Icons.Outlined.Lock,
                                    modifier = Modifier.weight(1f),
                                )
                            }
                        }
                    }
                }
            } else {
                PinPad(
                    pinInput = state.pinInput,
                    pinLength = state.pinLength,
                    onDigit = vm::onPinDigit,
                    onBackspace = vm::onPinBackspace,
                    onSubmit = vm::submitPin,
                )
                if (biometricAvailable) {
                    Spacer(Modifier.height(16.dp))
                    Text(
                        strings.appLockTryBiometricAgainAction,
                        style = MaterialTheme.typography.labelLarge,
                        color = AppColors.primary,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.clickableNoRipple { useBiometric = true }.padding(8.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun PinPad(
    pinInput: String,
    pinLength: Int,
    onDigit: (Char) -> Unit,
    onBackspace: () -> Unit,
    onSubmit: () -> Unit,
) {
    val strings = LocalStrings.current
    GlassCard(
        modifier = Modifier.widthIn(max = 360.dp).fillMaxWidth(),
        strong = true,
        contentPadding = PaddingValues(24.dp),
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                repeat(pinLength) { i ->
                    val filled = i < pinInput.length
                    Box(
                        modifier = Modifier
                            .size(14.dp)
                            .background(if (filled) AppColors.primary else AppColors.cardSubtle, CircleShape),
                    )
                }
            }
            Spacer(Modifier.height(24.dp))
            val rows = listOf("123", "456", "789", ".0<")
            rows.forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    row.forEach { ch ->
                        when (ch) {
                            '.' -> Spacer(Modifier.size(56.dp))
                            '<' -> KeyButton(icon = Icons.AutoMirrored.Outlined.Backspace, onClick = onBackspace)
                            else -> KeyButton(label = ch.toString(), onClick = { onDigit(ch) })
                        }
                    }
                }
                Spacer(Modifier.height(12.dp))
            }
            Spacer(Modifier.height(8.dp))
            GlassButton(
                strings.appLockUnlockAction,
                onClick = onSubmit,
                enabled = pinInput.length >= pinLength,
                icon = Icons.Outlined.Lock,
            )
        }
    }
}

@Composable
private fun KeyButton(
    onClick: () -> Unit,
    label: String? = null,
    icon: ImageVector? = null,
) {
    Box(
        modifier = Modifier
            .size(56.dp)
            .background(AppColors.cardSubtle, RoundedCornerShape(16.dp))
            .clickableNoRipple(onClick),
        contentAlignment = Alignment.Center,
    ) {
        if (label != null) {
            Text(label, style = MaterialTheme.typography.headlineSmall, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
        } else if (icon != null) {
            Icon(icon, contentDescription = null, tint = AppColors.textMuted)
        }
    }
}
