package rs.tapizlabs.lms.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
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
import androidx.compose.runtime.getValue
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
import rs.tapizlabs.lms.ui.theme.Motion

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
 * Segmented picker with a sliding highlight: options render as icon + label on a single row, and
 * the accent pill *slides* between options instead of snapping. Shared by the theme and language
 * pickers in all Tapiz Android apps.
 */
@Composable
fun SegmentedPickerCard(
    options: List<SegmentedOption>,
    selectedIndex: Int,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val rowHeight = 40.dp
    GlassCard(
        modifier = modifier.fillMaxWidth(),
        withBorder = true,
        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
    ) {
        BoxWithConstraints(Modifier.fillMaxWidth().height(rowHeight)) {
            val gap = 8.dp
            val optionWidth = (maxWidth - gap * (options.size - 1)) / options.size
            val pillOffset by
                animateDpAsState(
                    targetValue = (optionWidth + gap) * selectedIndex,
                    animationSpec = Motion.tabPillSpring(),
                    label = "segmented_pill",
                )
            // Sliding highlight behind the selected option.
            Box(
                Modifier.offset(x = pillOffset)
                    .size(optionWidth, rowHeight)
                    .clip(RoundedCornerShape(12.dp))
                    .background(AppColors.selectedSoft)
            )
            Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
                options.forEachIndexed { index, option ->
                    val selected = index == selectedIndex
                    val tint by
                        animateColorAsState(
                            if (selected) AppColors.textPrimary else AppColors.textMuted,
                            Motion.enterTween(Motion.Normal),
                            label = "segmented_tint",
                        )
                    Row(
                        modifier =
                            Modifier.weight(1f)
                                .height(rowHeight)
                                .clip(RoundedCornerShape(12.dp))
                                .clickableNoRipple { onSelect(index) },
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                    ) {
                        Icon(
                            option.icon,
                            contentDescription = option.label,
                            tint = tint,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(Modifier.width(7.dp))
                        Text(
                            option.label,
                            style = MaterialTheme.typography.labelLarge,
                            color = tint,
                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                            maxLines = 1,
                        )
                    }
                }
            }
        }
    }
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

/** A tappable settings row: tinted icon chip + title/subtitle + chevron. */
@Composable
fun SettingsNavRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    GlassCard(modifier = modifier.fillMaxWidth(), withBorder = true, onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier =
                    Modifier.size(40.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(AppColors.selectedSoft),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    icon,
                    contentDescription = null,
                    tint = AppColors.textPrimary,
                    modifier = Modifier.size(20.dp),
                )
            }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(
                    title,
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                )
                Text(
                    subtitle,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
            )
        }
    }
}
