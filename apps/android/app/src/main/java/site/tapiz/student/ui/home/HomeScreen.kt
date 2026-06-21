package site.tapiz.student.ui.home

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.togetherWith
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.background
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Campaign
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.EmojiEvents
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.QrCodeScanner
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.core.DateFormat
import site.tapiz.student.data.model.Subject
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.Refreshable
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.StatusChip
import java.time.LocalDate

@Composable
fun HomeScreen(
    displayName: String,
    notificationCount: Int,
    onOpenSubject: (Subject) -> Unit,
    onScan: () -> Unit,
    onGoSubjects: () -> Unit,
    onGoAttendance: () -> Unit,
    onNotifications: () -> Unit,
    onAvatar: () -> Unit,
    onOpenNews: () -> Unit,
    onGoScores: () -> Unit,
    onSearch: () -> Unit,
    vm: HomeViewModel = hiltViewModel(),
    newsVm: site.tapiz.student.ui.news.NewsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val newsState by newsVm.state.collectAsStateWithLifecycle()
    var selectedDay by remember { mutableStateOf(LocalDate.now()) }
    var monthExpanded by remember { mutableStateOf(false) }

    // Refresh whenever the screen comes back to the foreground (e.g. after a QR
    // check-in) so newly recorded attendance shows up without a manual reload.
    LifecycleResumeEffect(Unit) {
        vm.refresh()
        onPauseOrDispose { }
    }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::pullRefresh) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 50.dp, bottom = 116.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item {
            AppTopBar(
                userName = displayName,
                notificationCount = notificationCount,
                onSearch = onSearch,
                onNotifications = onNotifications,
                onAvatar = onAvatar,
            )
        }
        item {
            Column {
                Text("DOBRO DOŠAO", style = MaterialTheme.typography.labelSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(3.dp))
                Text(displayName, style = MaterialTheme.typography.headlineLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            }
        }

        // At-a-glance overview: attendance ring + key counts. Gives the dashboard
        // life and surfaces the student's standing without opening a subject.
        item {
            if (state.loading) {
                SkeletonList(count = 1)
            } else {
                OverviewCard(
                    ratio = state.attendanceRatio,
                    attended = state.attendedTotal,
                    sessions = state.sessionsTotal,
                    subjects = state.subjects.size,
                )
            }
        }

        // Quick shortcuts — Skener / Moji poeni / Predmeti / Prisustvo (2×2).
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    QuickAction("Skener", Icons.Outlined.QrCodeScanner, Modifier.weight(1f), onScan)
                    QuickAction("Moji poeni", Icons.Outlined.EmojiEvents, Modifier.weight(1f), onGoScores)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    QuickAction("Predmeti", Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f), onGoSubjects)
                    QuickAction("Prisustvo", Icons.Outlined.CheckCircle, Modifier.weight(1f), onGoAttendance)
                }
            }
        }

        // Calendar + agenda
        item {
            SectionHeader("Raspored", Icons.Outlined.CalendarMonth, modifier = Modifier.fillMaxWidth()) {
                ExpandToggle(expanded = monthExpanded, onToggle = { monthExpanded = !monthExpanded })
            }
        }
        item {
            val marked = remember(state.agenda) {
                state.agenda.mapNotNull { DateFormat.localDate(it.recordedAt) }.toSet()
            }
            // Smoothly cross-fade + expand between the week strip and the month grid.
            AnimatedContent(
                targetState = monthExpanded,
                transitionSpec = {
                    (fadeIn(tween(220)) + expandVertically(tween(260)))
                        .togetherWith(fadeOut(tween(160)) + shrinkVertically(tween(220)))
                },
                label = "calendarExpand",
            ) { expanded ->
                if (expanded) {
                    GlassCard(modifier = Modifier.fillMaxWidth()) {
                        MonthCalendar(selected = selectedDay, onSelect = { selectedDay = it }, markedDays = marked)
                    }
                } else {
                    CalendarStrip(selected = selectedDay, onSelect = { selectedDay = it })
                }
            }
        }

        when {
            state.loading -> item { SkeletonList(count = 2) }
            else -> {
                val dayAgenda = state.agenda.filter { sameDay(it.recordedAt, selectedDay) }
                if (dayAgenda.isEmpty()) {
                    item {
                        GlassCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                "Nema evidentiranih sesija za ovaj dan.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textMuted,
                            )
                        }
                    }
                } else {
                    items(dayAgenda, key = { "${it.subject.id}-${it.sessionId}" }) { item ->
                        AgendaCard(item) { onOpenSubject(item.subject) }
                    }
                }
            }
        }

        // Enrolled subjects shortcut list
        item {
            SectionHeader("Moji predmeti", Icons.AutoMirrored.Outlined.MenuBook)
        }
        when {
            state.loading -> item { SkeletonList(count = 3) }
            state.subjects.isEmpty() -> item { EmptyState("Nema upisanih predmeta") }
            else -> items(state.subjects, key = { it.id }) { subject ->
                SubjectRow(subject) { onOpenSubject(subject) }
            }
        }

        // Ecosystem news — latest post as a preview, tap-through to the full list.
        val latestNews = newsState.items.firstOrNull()
        if (latestNews != null) {
            item {
                SectionHeader("Novosti", Icons.Outlined.Campaign, modifier = Modifier.fillMaxWidth()) {
                    if (newsState.items.size > 1) {
                        Text(
                            "Sve",
                            style = MaterialTheme.typography.labelLarge,
                            color = AppColors.primary,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.clickableNoRipple(onOpenNews),
                        )
                    }
                }
            }
            item {
                site.tapiz.student.ui.news.NewsCard(latestNews, expanded = false, onClick = onOpenNews)
            }
        }
    }
    }
}

/**
 * Dashboard hero: an animated attendance ring on the left and a small stat
 * column on the right. The ring fills to the overall present/total ratio across
 * all enrolled subjects, giving the screen a clear, lively focal point.
 */
@Composable
private fun OverviewCard(ratio: Float, attended: Int, sessions: Int, subjects: Int) {
    val animated by animateFloatAsState(
        targetValue = ratio,
        animationSpec = tween(900),
        label = "attendanceRing",
    )
    val pct = (ratio * 100).toInt()
    val c = AppColors
    GlassCard(modifier = Modifier.fillMaxWidth(), strong = true) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(modifier = Modifier.size(108.dp), contentAlignment = Alignment.Center) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val stroke = 12.dp.toPx()
                    val inset = stroke / 2
                    val arcSize = androidx.compose.ui.geometry.Size(size.width - stroke, size.height - stroke)
                    val topLeft = androidx.compose.ui.geometry.Offset(inset, inset)
                    // Track + filled sweep, rounded caps for the Soft look.
                    drawArc(
                        color = c.cardSubtle,
                        startAngle = -90f, sweepAngle = 360f, useCenter = false,
                        topLeft = topLeft, size = arcSize,
                        style = Stroke(width = stroke, cap = StrokeCap.Round),
                    )
                    drawArc(
                        color = c.primary,
                        startAngle = -90f, sweepAngle = 360f * animated, useCenter = false,
                        topLeft = topLeft, size = arcSize,
                        style = Stroke(width = stroke, cap = StrokeCap.Round),
                    )
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("$pct%", style = MaterialTheme.typography.headlineSmall, color = c.textPrimary, fontWeight = FontWeight.Bold)
                    Text("prisustvo", style = MaterialTheme.typography.labelSmall, color = c.textMuted)
                }
            }
            Column(Modifier.padding(start = 18.dp).weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                MiniStat(Icons.Outlined.CheckCircle, "$attended / $sessions", "Evidentirano", c.primary)
                MiniStat(Icons.AutoMirrored.Outlined.MenuBook, subjects.toString(), "Predmeta", c.mint)
            }
        }
    }
}

@Composable
private fun MiniStat(icon: ImageVector, value: String, label: String, tint: Color) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier.size(34.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) { Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(18.dp)) }
        Column(Modifier.padding(start = 10.dp)) {
            Text(value, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
        }
    }
}

@Composable
private fun QuickAction(label: String, icon: ImageVector, modifier: Modifier = Modifier, onClick: () -> Unit) {
    GlassCard(modifier = modifier, onClick = onClick, contentPadding = androidx.compose.foundation.layout.PaddingValues(vertical = 16.dp)) {
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier.size(42.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = label, tint = AppColors.primary) }
            Spacer(Modifier.height(9.dp))
            Text(label, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary)
        }
    }
}

@Composable
private fun AgendaCard(item: AgendaItem, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(46.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) {
                Text("#${item.sessionNumber}", color = AppColors.primary, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(item.subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                // Session type + the time it was recorded — concrete evidence.
                val time = DateFormat.time(item.recordedAt)
                Text(
                    listOfNotNull(item.sessionType, time.takeIf { it.isNotBlank() })
                        .joinToString(" · ").ifBlank { item.subject.code },
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            // Every agenda entry is an attended session.
            StatusChip("Prisutan", ChipTone.Success)
        }
    }
}

@Composable
fun SubjectRow(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(2.dp))
                Text(
                    listOfNotNull(subject.code.ifBlank { null }, subject.academicYear.ifBlank { null }).joinToString(" · "),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.size(22.dp),
            )
        }
    }
}

/** The ISO timestamp may be null; match it to a calendar day by its date prefix. */
private fun sameDay(iso: String?, day: LocalDate): Boolean =
    DateFormat.localDate(iso) == day

/** Small pill toggle that expands/collapses the month view. */
@Composable
private fun ExpandToggle(expanded: Boolean, onToggle: () -> Unit) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(AppColors.accentSoft)
            .clickableNoRipple(onToggle)
            .padding(horizontal = 12.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            if (expanded) "Sažmi" else "Mesec",
            style = MaterialTheme.typography.labelSmall,
            color = AppColors.primary,
            fontWeight = FontWeight.SemiBold,
        )
        Icon(
            if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
            contentDescription = null,
            tint = AppColors.primary,
            modifier = Modifier.size(16.dp),
        )
    }
}
