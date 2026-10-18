package rs.tapizlabs.lms.ui.theme

import android.app.Activity
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import kotlinx.coroutines.delay
import rs.tapizlabs.lms.data.local.ThemePref
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.ToastController
import rs.tapizlabs.lms.ui.components.ToastHost

/**
 * Cross-fades every semantic token between the two themes so flipping
 * Light↔Dark glides instead of snapping. Each field animates independently with
 * the same emphasized duration.
 */
@Composable
private fun rememberAnimatedColors(target: TapizColors): TapizColors {
    val spec = tween<Color>(Motion.Slow, easing = Motion.EmphasizedEasing)
    @Composable fun c(value: Color) = animateColorAsState(value, spec, label = "themeColor").value
    return target.copy(
        canvasTop = c(target.canvasTop),
        canvasBottom = c(target.canvasBottom),
        card = c(target.card),
        surfaceSolid = c(target.surfaceSolid),
        cardSubtle = c(target.cardSubtle),
        stroke = c(target.stroke),
        strokeStrong = c(target.strokeStrong),
        shadow = c(target.shadow),
        primary = c(target.primary),
        link = c(target.link),
        primaryBright = c(target.primaryBright),
        onPrimary = c(target.onPrimary),
        surfaceInverse = c(target.surfaceInverse),
        textInverse = c(target.textInverse),
        accentSoft = c(target.accentSoft),
        coral = c(target.coral),
        selectedDay = c(target.selectedDay),
        onSelectedDay = c(target.onSelectedDay),
        textPrimary = c(target.textPrimary),
        textSecondary = c(target.textSecondary),
        textMuted = c(target.textMuted),
        mint = c(target.mint),
        selectedSoft = c(target.selectedSoft),
        warning = c(target.warning),
        signal = c(target.signal),
    )
}

/**
 * Light frosted-glass theme or a pitch-black dark theme, chosen by [pref]. All
 * screens read semantic colours from [AppColors], so flipping this swaps the
 * whole UI. System bar icon contrast is updated to match.
 */
@Composable
fun TapizStudentTheme(
    pref: ThemePref = ThemePref.System,
    skin: TapizSkin = TapizSkin.DEFAULT,
    experience: rs.tapizlabs.lms.data.local.ExperiencePreferences = rs.tapizlabs.lms.data.local.ExperiencePreferences(),
    content: @Composable () -> Unit,
) {
    val systemDark = isSystemInDarkTheme()
    val dark = when (pref) {
        ThemePref.System -> systemDark
        ThemePref.Light -> false
        ThemePref.Dark -> true
    }
    val base = SkinPalettes.get(skin, dark)
    val colors = if (experience.highContrast) base.copy(
        textMuted = if (dark) Color(0xFFD4D4D8) else Color(0xFF3F3F46),
        textSecondary = if (dark) Color(0xFFE4E4E7) else Color(0xFF27272A),
        stroke = if (dark) Color(0xFF71717A) else Color(0xFF71717A),
        strokeStrong = if (dark) Color(0xFFA1A1AA) else Color(0xFF52525B),
    ) else base

    // Animate semantic tokens first, then feed those same in-flight colours to
    // Material. This keeps Material surfaces in lockstep with custom surfaces.
    val animatedColors = rememberAnimatedColors(colors)

    val materialScheme = if (dark) {
        darkColorScheme(
            primary = animatedColors.surfaceInverse,
            secondary = animatedColors.surfaceInverse,
            tertiary = animatedColors.surfaceInverse,
            onSecondary = animatedColors.textInverse,
            onTertiary = animatedColors.textInverse,
            primaryContainer = animatedColors.selectedSoft,
            secondaryContainer = animatedColors.selectedSoft,
            tertiaryContainer = animatedColors.selectedSoft,
            onPrimaryContainer = animatedColors.textPrimary,
            onSecondaryContainer = animatedColors.textPrimary,
            onTertiaryContainer = animatedColors.textPrimary,
            surfaceTint = Color.Transparent,
            outline = animatedColors.strokeStrong,
            surfaceVariant = animatedColors.cardSubtle,
            onSurfaceVariant = animatedColors.textSecondary,
            onPrimary = animatedColors.textInverse,
            background = animatedColors.canvasTop,
            onBackground = animatedColors.textPrimary,
            surface = animatedColors.card,
            onSurface = animatedColors.textPrimary,
            error = animatedColors.coral,
        )
    } else {
        lightColorScheme(
            primary = animatedColors.surfaceInverse,
            secondary = animatedColors.surfaceInverse,
            tertiary = animatedColors.surfaceInverse,
            onSecondary = animatedColors.textInverse,
            onTertiary = animatedColors.textInverse,
            primaryContainer = animatedColors.selectedSoft,
            secondaryContainer = animatedColors.selectedSoft,
            tertiaryContainer = animatedColors.selectedSoft,
            onPrimaryContainer = animatedColors.textPrimary,
            onSecondaryContainer = animatedColors.textPrimary,
            onTertiaryContainer = animatedColors.textPrimary,
            surfaceTint = Color.Transparent,
            outline = animatedColors.strokeStrong,
            surfaceVariant = animatedColors.cardSubtle,
            onSurfaceVariant = animatedColors.textSecondary,
            onPrimary = animatedColors.textInverse,
            background = animatedColors.canvasTop,
            onBackground = animatedColors.textPrimary,
            surface = animatedColors.card,
            onSurface = animatedColors.textPrimary,
            error = animatedColors.coral,
        )
    }

    val view = LocalView.current
    var useDarkSystemBars by remember { mutableStateOf(dark) }
    LaunchedEffect(dark) {
        delay((Motion.Slow / 2).toLong())
        useDarkSystemBars = dark
    }
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            WindowCompat.setDecorFitsSystemWindows(window, false)
            val controller = WindowCompat.getInsetsController(window, view)
            // Dark icons on the light canvas; light icons on the pitch-black one.
            controller.isAppearanceLightStatusBars = !useDarkSystemBars
            controller.isAppearanceLightNavigationBars = !useDarkSystemBars
        }
    }

    // Animate the semantic tokens so screens cross-fade between themes; the
    // Material scheme + system-bar contrast still swap instantly (they're not
    // read per-frame and a mid-fade bar icon looks worse than a clean switch).
    val toast = remember { ToastController() }
    CompositionLocalProvider(
        LocalTapizColors provides animatedColors,
        LocalExperience provides experience,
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

/** Shared spacing preference; text and touch targets keep their native accessible size. */
val LocalExperience = androidx.compose.runtime.staticCompositionLocalOf { rs.tapizlabs.lms.data.local.ExperiencePreferences() }
