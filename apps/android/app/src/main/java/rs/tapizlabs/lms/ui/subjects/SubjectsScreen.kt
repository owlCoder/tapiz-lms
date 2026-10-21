package rs.tapizlabs.lms.ui.subjects

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusStylePageHeaderRow
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.components.ConfirmActionOverlay
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

private enum class SubjectsTab { Enrolled, Available }

@Composable
fun SubjectsScreen(
    onOpenSubject: (Subject) -> Unit,
    onBack: () -> Unit,
    vm: SubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val available = state.browsable.filter { it.allowSelfEnrollment }
    var tab by rememberSaveable { mutableStateOf(SubjectsTab.Enrolled) }
    val strings = LocalStrings.current
    // Self-enroll asks for confirmation first (the subject the student tapped).
    var pendingEnroll by remember { mutableStateOf<Subject?>(null) }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh, modifier = Modifier.systemBarsPadding()) {
    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 4.dp, bottom = 40.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item("header") {
            StatusStylePageHeaderRow(
                onBack = onBack,
                title = strings.navSubjectsTitle,
                subtitle = strings.navSubjectsSubtitle,
                modifier = Modifier.padding(bottom = 8.dp),
            )
        }

        state.error?.let { item { ErrorBanner(it) } }

        // Two tabs with live counts; switching swaps the list below.
        item {
            SubjectsTabs(
                selected = tab,
                enrolledCount = state.enrolled.size,
                availableCount = available.size,
                onSelect = { tab = it },
            )
        }

        // The whole tab body lives in one item that cross-fades + slides when the
        // tab changes, so switching Upisano↔Dostupno animates as a unit.
        item {
            AnimatedContent(
                targetState = tab,
                transitionSpec = {
                    val forward = targetState == SubjectsTab.Available
                    val dir = if (forward) 1 else -1
                    (slideInHorizontally(Motion.enterTween()) { full -> dir * full / 4 } +
                        fadeIn(tween(Motion.Normal)))
                        .togetherWith(
                            slideOutHorizontally(Motion.exitTween()) { full -> -dir * full / 4 } +
                                fadeOut(tween(Motion.Fast)),
                        )
                },
                label = "subjectsTab",
            ) { current ->
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    when (current) {
                        SubjectsTab.Enrolled -> when {
                            state.loading -> SkeletonList(count = 3)
                            state.enrolled.isEmpty() ->
                                EmptyState(
                                    strings.subjectsEmptyEnrolledTitle,
                                    strings.subjectsEmptyEnrolledSubtitle,
                                    icon = Icons.Outlined.Info,
                                )
                            else -> state.enrolled.forEach { subject ->
                                SubjectCard(subject) { onOpenSubject(subject) }
                            }
                        }
                        SubjectsTab.Available -> when {
                            state.loading -> SkeletonList(count = 3)
                            available.isEmpty() ->
                                EmptyState(
                                    strings.subjectsEmptyAvailableTitle,
                                    strings.subjectsEmptyAvailableSubtitle,
                                    icon = Icons.Outlined.Info,
                                )
                            else -> available.forEach { subject ->
                                EnrollableRow(subject) { pendingEnroll = subject }
                            }
                        }
                    }
                }
            }
        }
    }

    val enrolling = pendingEnroll
    ConfirmActionOverlay(
        visible = enrolling != null,
        title = strings.subjectsEnrollConfirmTitle,
        message = enrolling?.let { strings.subjectsEnrollConfirmMessage(it.name) } ?: "",
        confirmText = strings.subjectsEnrollConfirmAction,
        icon = Icons.Outlined.Add,
        onConfirm = {
            enrolling?.let { vm.selfEnroll(it.id) }
            pendingEnroll = null
        },
        onDismiss = { pendingEnroll = null },
    )
    }
    }
}

/**
 * Two-tab control (Upisano / Dostupno) matching the subject-detail tab style:
 * a `card` container with a hairline border, each tab an icon + label, and the
 * active tab filled with the soft accent + a thin primary ring so it reads
 * clearly instead of blending in. A count badge sits next to the label.
 */
@Composable
private fun SubjectsTabs(
    selected: SubjectsTab,
    enrolledCount: Int,
    availableCount: Int,
    onSelect: (SubjectsTab) -> Unit,
) {
    val strings = LocalStrings.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.stroke, RoundedCornerShape(12.dp))
            .padding(4.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        TabSegment(
            label = strings.subjectsTabEnrolled,
            count = enrolledCount,
            icon = Icons.AutoMirrored.Outlined.MenuBook,
            selected = selected == SubjectsTab.Enrolled,
            modifier = Modifier.weight(1f),
        ) { onSelect(SubjectsTab.Enrolled) }
        TabSegment(
            label = strings.subjectsTabAvailable,
            count = availableCount,
            icon = Icons.Outlined.Add,
            selected = selected == SubjectsTab.Available,
            modifier = Modifier.weight(1f),
        ) { onSelect(SubjectsTab.Available) }
    }
}

@Composable
private fun TabSegment(
    label: String,
    count: Int,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val content = if (selected) AppColors.primary else AppColors.textSecondary
    // Icon + label + count badge all on one row, with breathing room between.
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) AppColors.accentSoft else Color.Transparent)
            .border(
                width = if (selected) 1.dp else 0.dp,
                color = if (selected) AppColors.primary.copy(alpha = 0.25f) else Color.Transparent,
                shape = RoundedCornerShape(12.dp),
            )
            .clickableNoRipple(onClick)
            .padding(vertical = 10.dp, horizontal = 12.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = label, tint = content, modifier = Modifier.size(18.dp))
        Spacer(Modifier.size(8.dp))
        Text(
            label,
            style = MaterialTheme.typography.labelLarge,
            color = content,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
            maxLines = 1,
        )
        Spacer(Modifier.size(8.dp))
        // Count badge.
        Box(
            modifier = Modifier
                .clip(RoundedCornerShape(50))
                .background(if (selected) AppColors.primary else AppColors.stroke)
                .padding(horizontal = 8.dp, vertical = 1.dp),
        ) {
            Text(
                count.toString(),
                style = MaterialTheme.typography.labelMedium,
                color = if (selected) AppColors.onPrimary else AppColors.textMuted,
                fontWeight = FontWeight.Bold,
            )
        }
    }
}

@Composable
private fun SubjectCard(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    subject.code.take(2).uppercase().ifBlank { "PR" },
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.primary,
                    fontWeight = FontWeight.Bold,
                )
            }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(
                    subject.name,
                    style = MaterialTheme.typography.bodyLarge,
                    color = AppColors.textPrimary,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    fontWeight = FontWeight.SemiBold,
                )
                // Subtitle: academic year only (subject code & smer intentionally omitted).
                subject.academicYear.ifBlank { null }?.let { year ->
                    Text(
                        year,
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            Spacer(Modifier.size(8.dp))
            val strings = LocalStrings.current
            if (subject.isActive) StatusChip(strings.subjectStatusActive, ChipTone.Success)
            else StatusChip(strings.subjectStatusInactive, ChipTone.Muted)
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.padding(start = 6.dp).size(20.dp),
            )
        }
    }
}

@Composable
private fun EnrollableRow(subject: Subject, onEnroll: () -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                Text(
                    subject.academicYear.ifBlank { "" },
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
            Row(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(AppColors.accentSoft)
                    .clickableNoRipple(onEnroll)
                    .padding(horizontal = 14.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Outlined.Add, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(16.dp))
                Spacer(Modifier.size(4.dp))
                Text(strings.subjectsEnrollAction, color = AppColors.primary, style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}
