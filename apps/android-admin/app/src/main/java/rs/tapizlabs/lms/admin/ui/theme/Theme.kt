package rs.tapizlabs.lms.admin.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider

/**
 * Root theme for the Tapiz Admin app. Provides [LocalAdminColors] (the Brand 2.0
 * semantic tokens screens should read via [AppColors]) and a Material3
 * [MaterialTheme] whose ColorScheme is derived from the same tokens, so
 * components that fall back to Material3 defaults (e.g. from
 * material-icons-extended) still land on-brand. The active [skin] + [darkTheme]
 * fully determine the palette, so the whole UI restyles when either changes.
 */
@Composable
fun AdminTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    skin: AdminSkin = AdminSkin.Forest,
    content: @Composable () -> Unit,
) {
    val tokens = adminColors(skin, darkTheme)

    val colorScheme = if (darkTheme) {
        darkColorScheme(
            primary = tokens.primary,
            onPrimary = tokens.canvas,
            secondary = tokens.variant,
            background = tokens.canvas,
            onBackground = tokens.textPrimary,
            surface = tokens.card,
            onSurface = tokens.textPrimary,
            surfaceVariant = tokens.mintTint,
            onSurfaceVariant = tokens.textSecondary,
            outline = tokens.border,
            error = tokens.danger,
            onError = tokens.canvas,
        )
    } else {
        lightColorScheme(
            primary = tokens.primary,
            onPrimary = tokens.hero,
            secondary = tokens.variant,
            background = tokens.canvas,
            onBackground = tokens.textPrimary,
            surface = tokens.card,
            onSurface = tokens.textPrimary,
            surfaceVariant = tokens.mintTint,
            onSurfaceVariant = tokens.textSecondary,
            outline = tokens.border,
            error = tokens.danger,
            onError = tokens.card,
        )
    }

    CompositionLocalProvider(LocalAdminColors provides tokens) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = AdminTypography,
            content = content,
        )
    }
}
