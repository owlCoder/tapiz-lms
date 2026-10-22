package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Brightness6
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.local.ThemePref
import rs.tapizlabs.lms.ui.i18n.AppLanguage
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Shared settings primitives so the student and assistant settings screens render identically —
 * same theme picker (icon + label), same nav rows. Keeping one source of truth means a polish tweak
 * lands on both roles at once.
 */
val ThemePref.icon: ImageVector
    get() =
        when (this) {
            ThemePref.System -> Icons.Outlined.Brightness6
            ThemePref.Light -> Icons.Outlined.LightMode
            ThemePref.Dark -> Icons.Outlined.DarkMode
        }

/** One option of a [SegmentedPickerCard]: an icon and a label on the same row. */
data class SegmentedOption(val icon: ImageVector, val label: String)

/**
 * Settings use the same neutral segmented geometry as screen tabs, with radio selection semantics.
 * Labels wrap and every option in a row shares the tallest measured height.
 */
@Composable
fun SegmentedPickerCard(
    options: List<SegmentedOption>,
    selectedIndex: Int,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    SegmentedTabs(
        tabs = options.map { SegmentTab(it.label, it.icon) },
        selectedIndex = selectedIndex,
        onSelect = onSelect,
        modifier = modifier,
        role = androidx.compose.ui.semantics.Role.RadioButton,
    )
}

/** The three-up theme picker card (icon + label in one row), shared by both settings screens. */
@Composable
fun ThemePickerCard(
    selected: ThemePref,
    onSelect: (ThemePref) -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current
    SegmentedPickerCard(
        options = ThemePref.entries.map { SegmentedOption(it.icon, when (it) {
            ThemePref.System -> strings.themeAuto
            ThemePref.Light -> strings.themeLight
            ThemePref.Dark -> strings.themeDark
        }) },
        selectedIndex = ThemePref.entries.indexOf(selected),
        onSelect = { onSelect(ThemePref.entries[it]) },
        modifier = modifier,
    )
}

/** Two-up language picker card (Serbian / English), shared by both settings screens. */
@Composable
fun LanguagePickerCard(
    selected: AppLanguage,
    onSelect: (AppLanguage) -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current
    val languages = listOf(AppLanguage.SR, AppLanguage.EN)
    SegmentedPickerCard(
        options =
            listOf(
                SegmentedOption(Icons.Outlined.Language, strings.languageSerbian),
                SegmentedOption(Icons.Outlined.Language, strings.languageEnglish),
            ),
        selectedIndex = languages.indexOf(selected),
        onSelect = { onSelect(languages[it]) },
        modifier = modifier,
    )
}

/** A single calm surface for related preferences and navigation rows. */
@Composable
fun SettingsGroup(title: String, icon: ImageVector, modifier: Modifier = Modifier, subtitle: String? = null, content: @Composable ColumnScope.() -> Unit) {
    GlassCard(modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            SectionHeader(title, icon)
            if (!subtitle.isNullOrBlank()) Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
            content()
        }
    }
}

@Composable
fun SettingsDivider() = HorizontalDivider(color = AppColors.stroke.copy(alpha = 0.65f))

/** Framed standalone row or a quiet row inside [SettingsGroup], shared by both roles. */
@Composable
fun SettingsNavRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    inGroup: Boolean = false,
) {
    if (inGroup) {
        SettingsRowContent(icon, title, subtitle, modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickableNoRipple(onClick).padding(vertical = 10.dp), inGroup = true)
    } else GlassCard(modifier = modifier.fillMaxWidth(), withBorder = true, onClick = onClick) {
        SettingsRowContent(icon, title, subtitle, Modifier.fillMaxWidth(), inGroup = false)
    }
}

@Composable
private fun SettingsRowContent(icon: ImageVector, title: String, subtitle: String, modifier: Modifier, inGroup: Boolean) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        if (inGroup) Icon(icon, contentDescription = null, tint = AppColors.textSecondary, modifier = Modifier.size(22.dp))
        else Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.selectedSoft), contentAlignment = Alignment.Center) {
            Icon(icon, contentDescription = null, tint = AppColors.textPrimary, modifier = Modifier.size(20.dp))
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(title, style = if (inGroup) MaterialTheme.typography.titleSmall else MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
            if (subtitle.isNotBlank()) Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
        }
        Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(if (inGroup) 18.dp else 24.dp))
    }
}
