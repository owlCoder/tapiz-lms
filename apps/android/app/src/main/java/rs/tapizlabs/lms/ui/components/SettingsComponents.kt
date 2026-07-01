package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Brightness6
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.local.ThemePref
import rs.tapizlabs.lms.ui.i18n.AppLanguage
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Shared settings primitives so the student and assistant settings screens render
 * identically — same theme picker (icon + label), same nav rows. Keeping one
 * source of truth means a polish tweak lands on both roles at once.
 */

val ThemePref.label: String
    get() = when (this) {
        ThemePref.System -> "Auto"
        ThemePref.Light -> "Svetla"
        ThemePref.Dark -> "Tamna"
    }

val ThemePref.icon: ImageVector
    get() = when (this) {
        ThemePref.System -> Icons.Outlined.Brightness6
        ThemePref.Light -> Icons.Outlined.LightMode
        ThemePref.Dark -> Icons.Outlined.DarkMode
    }

/** The three-up theme picker card (icon + label), shared by both settings screens. */
@Composable
fun ThemePickerCard(selected: ThemePref, onSelect: (ThemePref) -> Unit, modifier: Modifier = Modifier) {
    GlassCard(modifier = modifier.fillMaxWidth()) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            ThemePref.entries.forEach { mode ->
                ThemeOption(
                    mode = mode,
                    selected = selected == mode,
                    modifier = Modifier.weight(1f),
                    onClick = { onSelect(mode) },
                )
            }
        }
    }
}

@Composable
private fun ThemeOption(
    mode: ThemePref,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) AppColors.accentSoft else AppColors.cardSubtle)
            .clickableNoRipple(onClick)
            .padding(vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(mode.icon, contentDescription = mode.label, tint = if (selected) AppColors.primary else AppColors.textMuted)
        Spacer(Modifier.height(8.dp))
        Text(
            mode.label,
            style = MaterialTheme.typography.labelLarge,
            color = if (selected) AppColors.primary else AppColors.textPrimary,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
        )
    }
}

/** Two-up language picker card (Serbian / English), shared by both settings screens. */
@Composable
fun LanguagePickerCard(selected: AppLanguage, onSelect: (AppLanguage) -> Unit, modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    GlassCard(modifier = modifier.fillMaxWidth()) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            LanguageOption(strings.languageSerbian, selected == AppLanguage.SR, Modifier.weight(1f)) { onSelect(AppLanguage.SR) }
            LanguageOption(strings.languageEnglish, selected == AppLanguage.EN, Modifier.weight(1f)) { onSelect(AppLanguage.EN) }
        }
    }
}

@Composable
private fun LanguageOption(label: String, selected: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) AppColors.accentSoft else AppColors.cardSubtle)
            .clickableNoRipple(onClick)
            .padding(vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(Icons.Outlined.Language, contentDescription = label, tint = if (selected) AppColors.primary else AppColors.textMuted)
        Spacer(Modifier.height(8.dp))
        Text(
            label,
            style = MaterialTheme.typography.labelLarge,
            color = if (selected) AppColors.primary else AppColors.textPrimary,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
        )
    }
}

/** A tappable settings row: tinted icon chip + title/subtitle + chevron. */
@Composable
fun SettingsNavRow(icon: ImageVector, title: String, subtitle: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
    GlassCard(modifier = modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
        }
    }
}
