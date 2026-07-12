package rs.tapizlabs.lms.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Brightness6
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.foundation.layout.PaddingValues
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
import rs.tapizlabs.lms.ui.theme.TapizSkin
import rs.tapizlabs.lms.ui.theme.swatchFor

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

/** One option of a [SegmentedPickerCard]: an icon and a label on the same row. */
data class SegmentedOption(val icon: ImageVector, val label: String)

/**
 * Segmented picker with a sliding highlight: options render as icon + label on a
 * single row, and the accent pill *slides* between options instead of snapping.
 * Shared by the theme and language pickers in all Tapiz Android apps.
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
            val pillOffset by animateDpAsState(
                targetValue = (optionWidth + gap) * selectedIndex,
                animationSpec = Motion.tabPillSpring(),
                label = "segmented_pill",
            )
            // Sliding highlight behind the selected option.
            Box(
                Modifier
                    .offset(x = pillOffset)
                    .size(optionWidth, rowHeight)
                    .clip(RoundedCornerShape(12.dp))
                    .background(AppColors.accentSoft),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(gap)) {
                options.forEachIndexed { index, option ->
                    val selected = index == selectedIndex
                    val tint by animateColorAsState(
                        if (selected) AppColors.primary else AppColors.textMuted,
                        Motion.enterTween(Motion.Normal),
                        label = "segmented_tint",
                    )
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .height(rowHeight)
                            .clip(RoundedCornerShape(12.dp))
                            .clickableNoRipple { onSelect(index) },
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                    ) {
                        Icon(option.icon, contentDescription = option.label, tint = tint, modifier = Modifier.size(18.dp))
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
fun ThemePickerCard(selected: ThemePref, onSelect: (ThemePref) -> Unit, modifier: Modifier = Modifier) {
    SegmentedPickerCard(
        options = ThemePref.entries.map { SegmentedOption(it.icon, it.label) },
        selectedIndex = ThemePref.entries.indexOf(selected),
        onSelect = { onSelect(ThemePref.entries[it]) },
        modifier = modifier,
    )
}

/** Two-up language picker card (Serbian / English), shared by both settings screens. */
@Composable
fun LanguagePickerCard(selected: AppLanguage, onSelect: (AppLanguage) -> Unit, modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    val languages = listOf(AppLanguage.SR, AppLanguage.EN)
    SegmentedPickerCard(
        options = listOf(
            SegmentedOption(Icons.Outlined.Language, strings.languageSerbian),
            SegmentedOption(Icons.Outlined.Language, strings.languageEnglish),
        ),
        selectedIndex = languages.indexOf(selected),
        onSelect = { onSelect(languages[it]) },
        modifier = modifier,
    )
}

/** "Default" is localized, the rest are brand nouns (same as web ids). */
val TapizSkin.label: String
    get() = when (this) {
        TapizSkin.DEFAULT -> "Ink"
        TapizSkin.OCEAN -> "Ocean"
        TapizSkin.FOREST -> "Forest"
        TapizSkin.ROSE -> "Rose"
        TapizSkin.GRAPHITE -> "Graphite"
        TapizSkin.SAND -> "Sand"
        TapizSkin.CRIMSON -> "Crimson"
        TapizSkin.AURORA -> "Aurora"
    }

/**
 * One labeled skin row — a surface square holding two *vertical* accent/signal
 * pills, the skin name, and a check when active. Ported 1:1 from
 * tapiz-cloud-status/android's `SkinTile` (same design source: web
 * AppearanceSection skin chooser in `@tapizlabs/ui`).
 */
@Composable
private fun SkinTile(skin: TapizSkin, selected: Boolean, onSelect: () -> Unit, modifier: Modifier = Modifier) {
    val colors = AppColors
    val swatch = swatchFor(skin, colors.isDark)
    val ring by animateColorAsState(
        if (selected) colors.primary else colors.stroke,
        Motion.enterTween(Motion.Normal),
        label = "skin_ring",
    )
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .border(width = if (selected) 2.dp else 1.dp, color = ring, shape = RoundedCornerShape(12.dp))
            .background(if (selected) colors.accentSoft else colors.cardSubtle)
            .clickableNoRipple(onSelect)
            .padding(10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        // Surface square with two vertical color pills (accent + signal).
        Box(
            modifier = Modifier
                .size(36.dp)
                .clip(RoundedCornerShape(9.dp))
                .border(1.dp, colors.stroke, RoundedCornerShape(9.dp))
                .background(swatch.surface),
            contentAlignment = Alignment.Center,
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                Box(Modifier.size(width = 6.dp, height = 12.dp).clip(RoundedCornerShape(50)).background(swatch.accent))
                Box(Modifier.size(width = 6.dp, height = 12.dp).clip(RoundedCornerShape(50)).background(swatch.signal))
            }
        }
        Spacer(Modifier.width(10.dp))
        Text(
            skin.label,
            style = MaterialTheme.typography.titleSmall,
            color = if (selected) colors.primary else colors.textPrimary,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            modifier = Modifier.weight(1f),
        )
        if (selected) {
            Spacer(Modifier.width(6.dp))
            Icon(Icons.Outlined.Check, contentDescription = null, tint = colors.primary, modifier = Modifier.size(16.dp))
        }
    }
}

/**
 * Skin picker — a 2-column grid of labeled [SkinTile]s, one per [TapizSkin],
 * each previewing the skin's surface + accent/signal in the *current*
 * light/dark mode. Mirrors tapiz-cloud-status/android's `SkinPickerCard`.
 */
@Composable
fun SkinPickerCard(selected: TapizSkin, onSelect: (TapizSkin) -> Unit, modifier: Modifier = Modifier) {
    GlassCard(modifier = modifier.fillMaxWidth(), withBorder = true, contentPadding = PaddingValues(12.dp)) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            TapizSkin.entries.chunked(2).forEach { pair ->
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    pair.forEach { skin ->
                        SkinTile(
                            skin = skin,
                            selected = skin == selected,
                            onSelect = { onSelect(skin) },
                            modifier = Modifier.weight(1f),
                        )
                    }
                    if (pair.size == 1) Spacer(Modifier.weight(1f))
                }
            }
        }
    }
}

/** A tappable settings row: tinted icon chip + title/subtitle + chevron. */
@Composable
fun SettingsNavRow(icon: ImageVector, title: String, subtitle: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
    GlassCard(modifier = modifier.fillMaxWidth(), withBorder = true, onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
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
