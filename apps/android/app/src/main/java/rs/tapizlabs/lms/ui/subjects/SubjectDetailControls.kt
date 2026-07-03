

package rs.tapizlabs.lms.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.Material
import rs.tapizlabs.lms.data.model.MaterialAttachment
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.AttendanceDonut
import rs.tapizlabs.lms.ui.components.ChartLegendRow
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

/** Localized display label for a [SubjectTab]. */
private fun subjectTabLabel(tab: SubjectTab, strings: Strings): String = when (tab) {
    SubjectTab.Termini -> strings.subjectTabTermini
    SubjectTab.Objave -> strings.subjectTabPosts
    SubjectTab.Materijali -> strings.subjectTabMaterials
    SubjectTab.Kvizovi -> strings.subjectTabQuizzes
    SubjectTab.Forme -> strings.subjectTabForms
    SubjectTab.Konsultacije -> strings.subjectTabOfficeHours
}

@OptIn(ExperimentalFoundationApi::class, ExperimentalAnimationApi::class)
@Composable
internal fun SubjectTabBar(
    selected: SubjectTab,
    showQuizzes: Boolean,
    showForms: Boolean,
    showSlots: Boolean,
    onSelect: (SubjectTab) -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current
    val tabs = SubjectTab.entries.filter {
        when (it) {
            SubjectTab.Kvizovi -> showQuizzes
            SubjectTab.Forme -> showForms
            SubjectTab.Konsultacije -> showSlots
            else -> true
        }
    }
    Row(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(16.dp))
            .padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        tabs.forEach { t ->
            val active = t == selected
            val content = if (active) AppColors.primary else AppColors.textSecondary
            // The active tab expands to show its label; inactive tabs are icon-only.
            // This is the same pattern as the bottom nav pill, and it guarantees the
            // label never clips regardless of tab count or screen density (the old
            // "icon + label in every cell" overflowed "Materijali"/"Konsultacije" on
            // narrow / high-dpi devices).
            val weight by animateFloatAsState(
                targetValue = if (active) 1.7f else 1f,
                animationSpec = Motion.tabPillSpring(),
                label = "subjectTabWeight",
            )
            Row(
                modifier = Modifier
                    .weight(weight)
                    .clip(RoundedCornerShape(12.dp))
                    .background(if (active) AppColors.accentSoft else Color.Transparent)
                    .border(
                        width = if (active) 1.dp else 0.dp,
                        color = if (active) AppColors.primary.copy(alpha = 0.25f) else Color.Transparent,
                        shape = RoundedCornerShape(12.dp),
                    )
                    .clickableNoRipple { onSelect(t) }
                    .padding(vertical = 9.dp, horizontal = 6.dp),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                val tabLabel = subjectTabLabel(t, strings)
                Icon(
                    t.icon,
                    contentDescription = tabLabel,
                    tint = content,
                    modifier = Modifier.size(16.dp),
                )
                AnimatedVisibility(visible = active) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Spacer(Modifier.size(6.dp))
                        Text(
                            tabLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = content,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                            softWrap = false,
                        )
                    }
                }
            }
        }
    }
}

/** A month group header inside the Termini timeline. */
@Composable
internal fun MonthHeader(month: String, count: Int, modifier: Modifier = Modifier) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = modifier.padding(top = 2.dp, bottom = 2.dp)) {
        Text(
            month.replaceFirstChar { it.uppercase() },
            style = MaterialTheme.typography.labelLarge,
            color = AppColors.textSecondary,
            fontWeight = FontWeight.SemiBold,
        )
        Spacer(Modifier.size(8.dp))
        Box(modifier = Modifier.size(4.dp).clip(RoundedCornerShape(50)).background(AppColors.textMuted))
        Spacer(Modifier.size(8.dp))
        Text("$count", style = MaterialTheme.typography.labelMedium, color = AppColors.textMuted)
    }
}

@Composable
internal fun TerminControls(
    query: String,
    onQuery: (String) -> Unit,
    types: List<String>,
    typeFilters: Set<String>,
    statusFilters: Set<TerminStatus>,
    onToggleType: (String) -> Unit,
    onToggleStatus: (TerminStatus) -> Unit,
    onClear: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val anyActive = typeFilters.isNotEmpty() || statusFilters.isNotEmpty()
    val scrollState = rememberScrollState()
    val strings = LocalStrings.current
    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        SearchField(value = query, onValueChange = onQuery, placeholder = strings.terminSearchPlaceholder)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(scrollState),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            TerminStatus.entries.forEach { s ->
                val label = when (s) {
                    TerminStatus.Present -> strings.attendancePresent
                    TerminStatus.Absent -> strings.attendanceAbsent
                }
                ToggleChip(label, s in statusFilters) { onToggleStatus(s) }
            }
            types.forEach { type ->
                ToggleChip(strings.sessionTypeLabel(type), type in typeFilters) { onToggleType(type) }
            }
            if (anyActive) {
                ToggleChip(strings.terminClearFilters, selected = false, isClear = true) { onClear() }
            }
        }
    }
}

/** A toggle filter pill (multi-select). Selected = filled accent; clear = subtle. */
@Composable
internal fun ToggleChip(label: String, selected: Boolean, isClear: Boolean = false, onClick: () -> Unit) {
    val c = AppColors
    val bg = when {
        isClear -> Color.Transparent
        selected -> c.primary
        else -> c.cardSubtle
    }
    val fg = when {
        isClear -> c.textMuted
        selected -> c.onPrimary
        else -> c.textSecondary
    }
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(bg)
            .then(if (!selected || isClear) Modifier.border(1.dp, c.stroke, RoundedCornerShape(50)) else Modifier)
            .clickableNoRipple(onClick)
            .padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (selected && !isClear) {
            Icon(Icons.Outlined.Check, contentDescription = null, tint = fg, modifier = Modifier.size(14.dp))
            Spacer(Modifier.size(5.dp))
        }
        Text(label, color = fg, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
    }
}

/** Compact rounded search input used by the Termini sticky header. */
@Composable
internal fun SearchField(value: String, onValueChange: (String) -> Unit, placeholder: String) {
    val strings = LocalStrings.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(AppColors.cardSubtle)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(14.dp))
            .padding(horizontal = 12.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.Search, contentDescription = null, tint = AppColors.textMuted, modifier = Modifier.size(18.dp))
        Spacer(Modifier.size(8.dp))
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            singleLine = true,
            textStyle = MaterialTheme.typography.bodyMedium.copy(color = AppColors.textPrimary),
            cursorBrush = SolidColor(AppColors.primary),
            modifier = Modifier.weight(1f).padding(vertical = 10.dp),
            decorationBox = { inner ->
                if (value.isEmpty()) {
                    Text(placeholder, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                }
                inner()
            },
        )
        if (value.isNotEmpty()) {
            Icon(
                Icons.Outlined.Close,
                contentDescription = strings.searchClearDescription,
                tint = AppColors.textMuted,
                modifier = Modifier.size(18.dp).clickableNoRipple { onValueChange("") },
            )
        }
    }
}

/**
 * One Termini entry as a timeline row: a left rail with a node dot (mint=present,
 * coral=absent) and a connector line spanning the row, then the session card.
 * The Row uses IntrinsicSize.Min so the rail stretches to the card's height.
 */
