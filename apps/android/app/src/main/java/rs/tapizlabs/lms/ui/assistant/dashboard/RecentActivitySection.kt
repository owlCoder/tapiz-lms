package rs.tapizlabs.lms.ui.assistant.dashboard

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
import androidx.compose.material.icons.automirrored.outlined.Article
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Grade
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material.icons.outlined.Quiz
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
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.ActivityLogEntry
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.PageStepButton
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * "04 Nedavna aktivnost" — server-paginated activity feed. Unlike [AttendanceSubjectsSection]/
 * [MonthlyAtRiskSection]'s [rs.tapizlabs.lms.ui.components.PagedTable] (client-side re-slice
 * of an already-loaded list), [entries] here is already just the current server page — turning
 * the page triggers a real `AssistantDashboardViewModel.setActivityPage` network call, so this
 * section renders its own footer (visually matching PagedTable's) rather than reusing the
 * generic component, which assumes the full dataset is in memory to slice.
 */
@Composable
fun RecentActivitySection(
    entries: List<ActivityLogEntry>,
    page: Int,
    totalPages: Int,
    onPageChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val strings = LocalStrings.current
    if (entries.isEmpty()) {
        EmptyState(
            strings.assistantActivityEmptyTitle,
            strings.assistantActivityEmptySubtitle,
            icon = Icons.Outlined.History,
        )
        return
    }

    GlassCard(modifier = modifier.fillMaxWidth()) {
        Column {
            entries.forEachIndexed { index, entry ->
                ActivityRow(entry)
                if (index < entries.lastIndex) Spacer(Modifier.height(12.dp))
            }

            if (totalPages > 1) {
                Spacer(Modifier.height(16.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    PageStepButton(
                        icon = Icons.AutoMirrored.Outlined.KeyboardArrowLeft,
                        enabled = page > 1,
                        contentDescription = strings.pagedTablePreviousDescription,
                        onClick = { onPageChange(page - 1) },
                    )
                    Text(
                        strings.pagedTablePageOfFormat(page, totalPages),
                        style = MaterialTheme.typography.labelLarge,
                        color = AppColors.textPrimary,
                        fontWeight = FontWeight.SemiBold,
                    )
                    PageStepButton(
                        icon = Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                        enabled = page < totalPages,
                        contentDescription = strings.pagedTableNextDescription,
                        onClick = { onPageChange(page + 1) },
                    )
                }
            }
        }
    }
}

@Composable
private fun ActivityRow(entry: ActivityLogEntry) {
    val strings = LocalStrings.current
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) {
            Icon(iconForEntity(entry.entity), contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp))
        }
        Column(Modifier.padding(start = 12.dp).weight(1f)) {
            Text(
                activityLabel(entry, strings),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.SemiBold,
                maxLines = 2,
            )
            Text(
                "${DateFormat.date(entry.createdAt)} · ${DateFormat.time(entry.createdAt)}",
                style = MaterialTheme.typography.bodySmall,
                color = AppColors.textMuted,
            )
        }
    }
}

/** Icon per activity entity — an else-fallback keeps this forward-compatible with new entity types. */
private fun iconForEntity(entity: String): ImageVector = when (entity) {
    "post" -> Icons.AutoMirrored.Outlined.Article
    "material" -> Icons.Outlined.Description
    "quiz" -> Icons.Outlined.Quiz
    "form" -> Icons.AutoMirrored.Outlined.Assignment
    "session" -> Icons.Outlined.QrCode2
    "scoresheet" -> Icons.Outlined.Grade
    "practical" -> Icons.Outlined.CheckCircle
    else -> Icons.Outlined.History
}

/** "Kreirano: {entityTitle}" style label — an else-fallback for unrecognized future action values. */
private fun activityLabel(entry: ActivityLogEntry, strings: rs.tapizlabs.lms.ui.i18n.Strings): String {
    val actionLabel = when (entry.action) {
        "created" -> strings.assistantActivityActionCreated
        "updated" -> strings.assistantActivityActionUpdated
        "deleted" -> strings.assistantActivityActionDeleted
        "published" -> strings.assistantActivityActionPublished
        "unpublished" -> strings.assistantActivityActionUnpublished
        "locked" -> strings.assistantActivityActionLocked
        "graded" -> strings.assistantActivityActionGraded
        "submitted" -> strings.assistantActivityActionSubmitted
        else -> entry.action.replaceFirstChar { it.uppercase() }
    }
    return strings.assistantActivityLabelFormat(actionLabel, entry.entityTitle)
}
