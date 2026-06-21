package site.tapiz.student.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import site.tapiz.student.data.local.ThemePref
import site.tapiz.student.ui.components.LocalToast
import site.tapiz.student.ui.components.ToastController
import site.tapiz.student.ui.components.ToastHost

/**
 * Light frosted-glass theme or a pitch-black dark theme, chosen by [pref]. All
 * screens read semantic colours from [AppColors], so flipping this swaps the
 * whole UI. System bar icon contrast is updated to match.
 */
@Composable
fun TapizStudentTheme(
    pref: ThemePref = ThemePref.System,
    content: @Composable () -> Unit,
) {
    val systemDark = isSystemInDarkTheme()
    val dark = when (pref) {
        ThemePref.System -> systemDark
        ThemePref.Light -> false
        ThemePref.Dark -> true
    }
    val colors = if (dark) DarkColors else LightColors

    val materialScheme = if (dark) {
        darkColorScheme(
            primary = colors.primary,
            onPrimary = Color.Black,
            background = colors.canvasTop,
            onBackground = colors.textPrimary,
            surface = colors.card,
            onSurface = colors.textPrimary,
            error = colors.coral,
        )
    } else {
        lightColorScheme(
            primary = colors.primary,
            onPrimary = Color.White,
            background = colors.canvasTop,
            onBackground = colors.textPrimary,
            surface = colors.card,
            onSurface = colors.textPrimary,
            error = colors.coral,
        )
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            WindowCompat.setDecorFitsSystemWindows(window, false)
            val controller = WindowCompat.getInsetsController(window, view)
            // Dark icons on the light canvas; light icons on the pitch-black one.
            controller.isAppearanceLightStatusBars = !dark
            controller.isAppearanceLightNavigationBars = !dark
        }
    }

    val toast = remember { ToastController() }
    CompositionLocalProvider(
        LocalTapizColors provides colors,
        LocalToast provides toast,
    ) {
        MaterialTheme(
            colorScheme = materialScheme,
            typography = AppTypography,
        ) {
            ToastHost(controller = toast, content = content)
        }
    }
}
