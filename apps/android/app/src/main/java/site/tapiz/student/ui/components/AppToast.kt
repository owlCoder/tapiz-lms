package site.tapiz.student.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import android.view.HapticFeedbackConstants
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import site.tapiz.student.ui.theme.AppColors
import site.tapiz.student.ui.theme.Motion

/** Visual intent of a toast — drives its icon and accent tint. */
enum class ToastTone { Info, Success, Error }

@Immutable
data class ToastData(val id: Long, val message: String, val tone: ToastTone)

/**
 * App-styled toast controller. Replaces raw `android.widget.Toast` so messages
 * ("2FA isključen", "Sačuvano", …) match the Soft/iOS language: a rounded card
 * that drops in from the top with a tinted icon chip, auto-dismissing.
 *
 * Provided once at the app root via [LocalToast]; call it from any screen:
 * `LocalToast.current.success("2FA isključen")`.
 */
class ToastController {
    var current by mutableStateOf<ToastData?>(null)
        private set

    private var counter = 0L

    fun show(message: String, tone: ToastTone = ToastTone.Info) {
        if (message.isBlank()) return
        current = ToastData(id = ++counter, message = message.trim(), tone = tone)
    }

    fun info(message: String) = show(message, ToastTone.Info)
    fun success(message: String) = show(message, ToastTone.Success)
    fun error(message: String) = show(message, ToastTone.Error)

    fun dismiss() { current = null }
}

/** No-op fallback so the local always has a value. */
val LocalToast = compositionLocalOf { ToastController() }

/**
 * Renders the active toast over [content]. Anchored just below the status bar,
 * slides down + fades in, then auto-dismisses after a short delay.
 */
@Composable
fun ToastHost(
    controller: ToastController,
    content: @Composable () -> Unit,
) {
    val view = LocalView.current
    Box(Modifier.fillMaxSize()) {
        content()

        val data = controller.current
        // Re-arm the auto-dismiss timer whenever a new toast id appears, and give
        // a light confirm/reject buzz so the toast is felt, not just seen.
        LaunchedEffect(data?.id) {
            if (data != null) {
                view.performHapticFeedback(
                    if (data.tone == ToastTone.Error) HapticFeedbackConstants.REJECT
                    else HapticFeedbackConstants.CONFIRM
                )
                delay(2600)
                if (controller.current?.id == data.id) controller.dismiss()
            }
        }

        Box(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .padding(top = 8.dp, start = 16.dp, end = 16.dp),
            contentAlignment = Alignment.TopCenter,
        ) {
            AnimatedVisibility(
                visible = data != null,
                enter = slideInVertically(Motion.offsetSpring) { -it } +
                    fadeIn(Motion.enterTween(Motion.Normal)),
                exit = slideOutVertically(Motion.exitTween(Motion.Normal)) { -it } +
                    fadeOut(Motion.exitTween(Motion.Fast)),
            ) {
                // Keep the last non-null payload during the exit animation.
                val shown = data ?: controller.current
                if (shown != null) ToastCard(shown) { controller.dismiss() }
            }
        }
    }
}

@Composable
private fun ToastCard(data: ToastData, onClick: () -> Unit) {
    val accent: Color = when (data.tone) {
        ToastTone.Info -> AppColors.primary
        ToastTone.Success -> AppColors.mint
        ToastTone.Error -> AppColors.coral
    }
    val icon: ImageVector = when (data.tone) {
        ToastTone.Info -> Icons.Outlined.Info
        ToastTone.Success -> Icons.Outlined.CheckCircle
        ToastTone.Error -> Icons.Outlined.ErrorOutline
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .widthIn(max = 460.dp)
            .shadow(14.dp, RoundedCornerShape(20.dp), spotColor = AppColors.shadow)
            .clip(RoundedCornerShape(20.dp))
            .background(if (AppColors.isDark) Color(0xFF1B1E24) else Color.White)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(20.dp))
            .clickableNoRipple(onClick)
            .padding(horizontal = 14.dp, vertical = 13.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        // Tinted icon chip — the same accentSoft-square language as the rest of the app.
        Box(
            modifier = Modifier
                .size(34.dp)
                .clip(RoundedCornerShape(11.dp))
                .background(accent.copy(alpha = 0.14f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(19.dp))
        }
        Spacer(Modifier.size(12.dp))
        Text(
            data.message,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textPrimary,
            fontWeight = FontWeight.Medium,
            modifier = Modifier.fillMaxWidth(),
        )
    }
}
