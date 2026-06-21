package site.tapiz.student.ui.subjects

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.data.model.Subject
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.PageHeader
import site.tapiz.student.ui.components.Refreshable
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.AppColors

@Composable
fun SubjectsScreen(
    onOpenSubject: (Subject) -> Unit,
    vm: SubjectsViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val available = state.browsable.filter { it.allowSelfEnrollment }

    Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 56.dp, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { PageHeader("Predmeti", "Tvoja nastava i dostupni kursevi") }

        // Summary cards
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                StatCard("Upisano", state.enrolled.size.toString(), Icons.AutoMirrored.Outlined.MenuBook, Modifier.weight(1f))
                StatCard("Dostupno", available.size.toString(), Icons.Outlined.Add, Modifier.weight(1f))
            }
        }

        state.error?.let { item { ErrorBanner(it) } }

        item { SectionHeader("Upisani", Icons.AutoMirrored.Outlined.MenuBook) }

        when {
            state.loading -> item { SkeletonList(count = 3) }
            state.enrolled.isEmpty() -> item { EmptyState("Nema upisanih predmeta", "Predmeti će se pojaviti čim te asistent upiše.") }
            else -> items(state.enrolled, key = { "e${it.id}" }) { subject ->
                SubjectCard(subject) { onOpenSubject(subject) }
            }
        }

        if (available.isNotEmpty()) {
            item { SectionHeader("Dostupni za upis", Icons.Outlined.Add) }
            items(available, key = { "b${it.id}" }) { subject ->
                EnrollableRow(subject) { vm.selfEnroll(subject.id) }
            }
        }

        // Calm closing hint so the screen never reads as a half-empty list — and
        // it tells the student how new subjects actually show up.
        if (!state.loading && state.error == null) {
            item { Spacer(Modifier.height(2.dp)) }
            item { HintCard() }
        }
    }
    }
}

/** A small mint dot that gently breathes — a low-key "live"/active indicator. */
@Composable
private fun LivePulseDot(modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "livePulse")
    val alpha by transition.animateFloat(
        initialValue = 0.35f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(900), RepeatMode.Reverse),
        label = "livePulseAlpha",
    )
    Box(
        modifier = modifier
            .size(9.dp)
            .clip(CircleShape)
            .background(AppColors.mint.copy(alpha = alpha)),
    )
}

/**
 * A soft informational card explaining how enrollment works, used to round off
 * the Predmeti list. Same surface language as the rest of the screen.
 */
@Composable
private fun HintCard() {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Info, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(
                    "Kako se pojavljuju predmeti?",
                    style = MaterialTheme.typography.titleSmall,
                    color = AppColors.textPrimary,
                    fontWeight = FontWeight.SemiBold,
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    "Asistent te upisuje na predmet, pa se on automatski pojavi ovde. " +
                        "Otvori predmet za materijale, prisustvo i kvizove.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
        }
    }
}

@Composable
private fun StatCard(
    label: String,
    value: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    modifier: Modifier = Modifier,
) {
    GlassCard(modifier = modifier) {
        Column {
            Box(
                modifier = Modifier.size(36.dp).clip(RoundedCornerShape(10.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }
            Spacer(Modifier.size(10.dp))
            Text(value, style = MaterialTheme.typography.headlineSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
            Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
        }
    }
}

@Composable
private fun SubjectCard(subject: Subject, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(contentAlignment = Alignment.TopEnd) {
                Box(
                    modifier = Modifier.size(48.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        subject.code.take(2).uppercase().ifBlank { "PR" },
                        style = MaterialTheme.typography.titleMedium,
                        color = AppColors.primary,
                        fontWeight = FontWeight.Bold,
                    )
                }
                // A soft live pulse marks an active subject — a calm sign of life
                // rather than a static badge.
                if (subject.isActive) LivePulseDot(modifier = Modifier.padding(top = 3.dp, end = 3.dp))
            }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1, fontWeight = FontWeight.SemiBold)
                // Richer subtitle: code · year · smer when present.
                Text(
                    listOfNotNull(
                        subject.code.ifBlank { null },
                        subject.academicYear.ifBlank { null },
                        subject.smer.ifBlank { null },
                    ).joinToString(" · "),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                    maxLines = 1,
                )
            }
            Spacer(Modifier.size(8.dp))
            if (subject.isActive) StatusChip("Aktivan", ChipTone.Success)
            else StatusChip("Neaktivan", ChipTone.Muted)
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
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                Text(
                    listOfNotNull(subject.code.ifBlank { null }, subject.academicYear.ifBlank { null }).joinToString(" · "),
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
                Text("Upiši se", color = AppColors.primary, style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}
