package site.tapiz.student.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.outlined.MarkEmailRead
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassTextField
import site.tapiz.student.ui.components.SheetOverlay
import site.tapiz.student.ui.theme.AppColors

/**
 * Forgot-password as a bottom-sheet overlay sharing the canonical [SheetOverlay]
 * chrome (back arrow + title, wrap-to-content height, dimmed scrim). The app only
 * triggers the reset email; the reset itself is completed on the web client
 * (tapiz.site) via the link in the email.
 */
@Composable
fun ForgotPasswordOverlay(
    visible: Boolean,
    onDismiss: () -> Unit,
    vm: PasswordViewModel = hiltViewModel(key = "reset-request"),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var email by remember { mutableStateOf("") }

    // Reset the form each time it (re)opens so a previous success doesn't linger.
    LaunchedEffect(visible) {
        if (visible) {
            email = ""
            vm.reset()
        }
    }

    SheetOverlay(visible = visible, title = "Reset lozinke", onDismiss = onDismiss, heightFraction = null) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .imePadding()
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // Smooth transition between the email-entry step and the "sent"
            // confirmation — slide + fade, like the overlays.
            AnimatedContent(
                targetState = state.done,
                transitionSpec = {
                    (fadeIn() + slideInVertically { it / 3 })
                        .togetherWith(fadeOut() + slideOutVertically { -it / 3 })
                },
                label = "resetStep",
            ) { done ->
                if (done) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Outlined.MarkEmailRead, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(22.dp))
                        Spacer(Modifier.size(10.dp))
                        Text(
                            "Ako nalog sa tim email-om postoji, poslali smo link za reset lozinke. " +
                                "Otvori ga na telefonu ili računaru da postaviš novu lozinku, pa se vrati i prijavi.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textSecondary,
                        )
                    }
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Text(
                            "Unesi email svog naloga. Poslaćemo ti link za reset lozinke na email.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = AppColors.textMuted,
                        )
                        GlassTextField(email, { email = it; vm.clearError() }, "Email", keyboardType = KeyboardType.Email)
                        state.error?.let { ErrorBanner(it) }
                        GlassButton(
                            text = "Pošalji link",
                            onClick = { vm.requestReset(email) },
                            loading = state.loading,
                            loadingText = "Slanje…",
                            icon = Icons.AutoMirrored.Outlined.Send,
                        )
                    }
                }
            }
        }
    }
}
