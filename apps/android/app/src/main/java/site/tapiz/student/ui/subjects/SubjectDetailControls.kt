

package site.tapiz.student.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import site.tapiz.student.core.DateFormat
import site.tapiz.student.data.model.Material
import site.tapiz.student.data.model.MaterialAttachment
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.AttendanceDonut
import site.tapiz.student.ui.components.ChartLegendRow
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.LocalToast
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.AppColors

@OptIn(ExperimentalFoundationApi::class, ExperimentalAnimationApi::class)
@Composable
internal fun SubjectTabBar(
    selected: SubjectTab,
    showQuizzes: Boolean,
    showSlots: Boolean,
    onSelect: (SubjectTab) -> Unit,
    modifier: Modifier = Modifier,
) {
    val tabs = SubjectTab.entries.filter {
        when (it) {
            SubjectTab.Kvizovi -> showQuizzes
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
            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(12.dp))
                    .background(if (active) AppColors.accentSoft else Color.Transparent)
                    .border(
                        width = if (active) 1.dp else 0.dp,
                        color = if (active) AppColors.primary.copy(alpha = 0.25f) else Color.Transparent,
                        shape = RoundedCornerShape(12.dp),
                    )
                    .clickableNoRipple { onSelect(t) }
                    .padding(vertical = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(3.dp),
            ) {
                Icon(
                    t.icon,
                    contentDescription = t.label,
                    tint = if (active) AppColors.primary else AppColors.textSecondary,
                    modifier = Modifier.size(18.dp),
                )
                Text(
                    t.label,
                    style = MaterialTheme.typography.labelSmall,
                    color = if (active) AppColors.primary else AppColors.textSecondary,
                    fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                    maxLines = 1,
                )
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

/**
 * Search + multi-select filter controls for the Termini list, pinned as a sticky
 * header: a free-text field and a single wrapped row of toggle chips (status +
 * session types). Sits on the canvas colour so list rows don't show through.
 */
@OptIn(ExperimentalLayoutApi::class)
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
    GlassCard(modifier = modifier.fillMaxWidth().padding(bottom = 4.dp)) {
        Column(
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            SearchField(value = query, onValueChange = onQuery, placeholder = "Pretraži termine…")
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                TerminStatus.entries.forEach { s ->
                    ToggleChip(s.label, s in statusFilters) { onToggleStatus(s) }
                }
                types.forEach { type ->
                    ToggleChip(type, type in typeFilters) { onToggleType(type) }
                }
                if (anyActive) {
                    ToggleChip("Poništi", selected = false, isClear = true) { onClear() }
                }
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
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(AppColors.cardSubtle)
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
                contentDescription = "Obriši",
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
