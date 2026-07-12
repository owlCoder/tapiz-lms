package rs.tapizlabs.lms.ui.assistant.attendance

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.QrCode2
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.assistant.subjects.AssistantSubjectsViewModel
import rs.tapizlabs.lms.ui.assistant.subjects.LiveSession
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.InlineSearchField
import rs.tapizlabs.lms.ui.components.Refreshable
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.components.StatusStylePageHeader
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * The Attendance tab: pick a subject to manage its sessions/QR/attendance. All
 * attendance endpoints are per-subject, so this list is the entry point. Shares
 * [AssistantSubjectsViewModel] with the dashboard (same cached lists + live-session
 * state), so the KPI/CTA/live-sessions header above the list costs no extra
 * network round trip — it's the same aggregate the dashboard already computes.
 */
@Composable
fun AssistantAttendancePickerScreen(
    onOpenSubject: (Subject) -> Unit,
    vm: AssistantSubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val strings = LocalStrings.current
    var query by remember { mutableStateOf("") }
    val filtered = remember(state.active, query) {
        if (query.isBlank()) state.active
        else state.active.filter {
            it.name.contains(query, ignoreCase = true) || it.code.contains(query, ignoreCase = true)
        }
    }
    // Newest academic year first, then by subject name — groups long lists into
    // scannable sections instead of one flat, unordered list.
    val grouped = remember(filtered) {
        filtered
            .groupBy { it.academicYear.ifBlank { strings.assistantNoAcademicYearLabel } }
            .toList()
            .sortedByDescending { (year, _) -> year }
            .map { (year, subjects) -> year to subjects.sortedBy { it.name } }
    }

    // Blur the list behind the "Kreiraj QR"/live-sessions overlays — same
    // pattern as the dashboard's backdropBlur, so opening either sheet here
    // doesn't leave the content behind sharp (the scrim-only blur previously
    // missing on this screen was a bug, not a style choice).
    val anyOverlayOpen = state.qrCreateOpen || state.liveSessionsOpen
    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (anyOverlayOpen) 14.dp else 0.dp,
        animationSpec = rs.tapizlabs.lms.ui.theme.Motion.enterTween(200),
        label = "attendancePickerBackdropBlur",
    )

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh, modifier = Modifier.blur(backdropBlur).systemBarsPadding()) {
      Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item("header") {
                StatusStylePageHeader(
                    title = strings.navAttendanceTitle,
                    subtitle = strings.navAttendanceSubtitleAssistant,
                    modifier = Modifier.padding(bottom = 8.dp),
                )
            }

            state.error?.let { item { ErrorBanner(it) } }

            // The "start a session" CTA already lives on the dashboard — repeating it
            // here duplicated the same action; this screen only surfaces sessions
            // that are already live (nothing shown when there are none).
            if (!state.loading && state.liveSessionCount > 0) {
                item { LiveSessionsStrip(state.liveSessionCount, onClick = vm::openLiveSessions) }
            }

            if (state.active.size > 4) {
                item {
                    InlineSearchField(
                        value = query,
                        onValueChange = { query = it },
                        placeholder = strings.assistantSearchPlaceholder,
                    )
                }
            }

            if (state.loading) {
                item { SkeletonList(count = 4) }
            } else if (state.active.isEmpty()) {
                item {
                    EmptyState(
                        strings.assistantNoActiveSubjectsTitle,
                        strings.assistantNoActiveSubjectsSubtitle,
                        icon = Icons.Outlined.QrCode2,
                    )
                }
            } else if (filtered.isEmpty()) {
                item {
                    EmptyState(
                        strings.searchNoResultsTitle,
                        strings.assistantNoResultsSubjectFormat(query),
                        icon = Icons.Outlined.QrCode2,
                    )
                }
            } else {
                grouped.forEach { (year, subjects) ->
                    item(key = "header:$year") {
                        Text(
                            year,
                            style = MaterialTheme.typography.labelLarge,
                            color = AppColors.textMuted,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(start = 4.dp),
                        )
                    }
                    items(subjects, key = { it.id }) { subject ->
                        SubjectPickerCard(subject) { onOpenSubject(subject) }
                    }
                }
            }
        }
      }
    }

    // "Kreiraj QR" quick-create overlay: pick subject + type + number -> QR.
    rs.tapizlabs.lms.ui.assistant.dashboard.CreateQrOverlay(
        visible = state.qrCreateOpen,
        subjects = state.active,
        creating = state.qrCreating,
        createdQr = state.createdQr,
        busy = state.qrBusy,
        qrSubject = state.createdQrSubject,
        onCreate = vm::createQr,
        onRotate = vm::rotateQr,
        onInvalidate = vm::closeQrSession,
        onDismiss = vm::backFromQr,
    )

    // Live-sessions picker: tap a subject to open its rotating QR right here.
    LiveSessionsOverlay(
        visible = state.liveSessionsOpen,
        sessions = state.liveSessions,
        onPick = vm::showLiveSession,
        onDismiss = vm::closeLiveSessions,
    )
}

@Composable
private fun SubjectPickerCard(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    subject.smer.ifBlank { subject.code }.take(2).uppercase().ifBlank { "PR" },
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.primary,
                    fontWeight = FontWeight.Bold,
                )
            }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(
                    subject.name,
                    style = MaterialTheme.typography.bodyLarge,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
        }
    }
}

@Composable
private fun LiveSessionsStrip(count: Int, onClick: () -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.mint.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.mint, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(
                    strings.assistantLiveSessionsCountFormat(count),
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(strings.assistantLiveSessionsHint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Box(modifier = Modifier.size(10.dp).clip(RoundedCornerShape(50)).background(AppColors.mint))
        }
    }
}


@Composable
private fun LiveSessionsOverlay(
    visible: Boolean,
    sessions: List<LiveSession>,
    onPick: (LiveSession) -> Unit,
    onDismiss: () -> Unit,
) {
    val strings = LocalStrings.current
    SheetOverlay(
        visible = visible,
        title = strings.assistantActiveSessionsLabel,
        onDismiss = onDismiss,
        heightFraction = null,
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (sessions.isEmpty()) {
                EmptyState(strings.assistantLiveSessionsEmptyTitle, strings.assistantLiveSessionsEmptySubtitle, icon = Icons.Outlined.QrCode2)
            } else {
                sessions.forEach { session ->
                    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = { onPick(session) }) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.mint.copy(alpha = 0.16f)),
                                contentAlignment = Alignment.Center,
                            ) { Icon(Icons.Outlined.QrCode2, contentDescription = null, tint = AppColors.mint, modifier = Modifier.size(20.dp)) }
                            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                                Text(
                                    session.qr.sessionType.ifBlank { null }?.let { strings.sessionTypeLabel(it) } ?: strings.assistantSessionNumberFormat(session.qr.sessionNumber),
                                    style = MaterialTheme.typography.titleMedium,
                                    color = AppColors.textPrimary,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                )
                                Text(
                                    listOfNotNull(
                                        session.subject.name.ifBlank { null },
                                        strings.assistantSessionNumberFormat(session.qr.sessionNumber).takeIf { session.qr.sessionNumber > 0 },
                                    ).joinToString(" · "),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = AppColors.textMuted,
                                    maxLines = 1,
                                )
                            }
                            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
                        }
                    }
                }
            }
        }
    }
}
