

package rs.tapizlabs.lms.ui.subjects

import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Localized display label for a [SubjectTab]. */
private fun subjectTabLabel(tab: SubjectTab, strings: Strings): String = when (tab) {
    SubjectTab.Termini -> strings.subjectTabTermini
    SubjectTab.Objave -> strings.subjectTabPosts
    SubjectTab.Materijali -> strings.subjectTabMaterials
    SubjectTab.Kvizovi -> strings.subjectTabQuizzes
    SubjectTab.Forme -> strings.subjectTabForms
    SubjectTab.Konsultacije -> strings.subjectTabOfficeHours
    SubjectTab.Prakticni -> strings.practical.title
    SubjectTab.Ispiti -> strings.learning.exams
    SubjectTab.Program -> strings.learning.syllabus
    SubjectTab.Tim -> strings.learning.team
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
            SubjectTab.Kvizovi -> showQuizzes || selected == it
            SubjectTab.Forme -> showForms || selected == it
            SubjectTab.Konsultacije -> showSlots || selected == it
            else -> true
        }
    }
    Row(
        modifier = modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        tabs.forEach { tab ->
            val bringIntoView = androidx.compose.runtime.remember { androidx.compose.foundation.relocation.BringIntoViewRequester() }
            LaunchedEffect(selected) { if (tab == selected) bringIntoView.bringIntoView() }
            val active = tab == selected
            Row(
                Modifier.bringIntoViewRequester(bringIntoView).heightIn(min = 44.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(if (active) AppColors.surfaceInverse else AppColors.card)
                    .border(1.dp, if (active) AppColors.surfaceInverse else AppColors.stroke, RoundedCornerShape(12.dp))
                    .selectable(selected = active, onClick = { onSelect(tab) }, role = androidx.compose.ui.semantics.Role.Tab)
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                val tint = if (active) AppColors.textInverse else AppColors.textSecondary
                Icon(tab.icon, null, tint = tint, modifier = Modifier.size(18.dp))
                Text(subjectTabLabel(tab, strings), style = MaterialTheme.typography.labelLarge, color = tint)
            }
        }
    }
}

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
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.cardSubtle)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(12.dp))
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
