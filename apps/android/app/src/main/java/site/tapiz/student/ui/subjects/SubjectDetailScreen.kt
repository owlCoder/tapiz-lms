package site.tapiz.student.ui.subjects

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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.data.model.Material
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.EmptyState
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.SkeletonList
import site.tapiz.student.ui.theme.AppColors

@Composable
fun SubjectDetailScreen(
    subjectId: Int,
    subjectName: String,
    onBack: () -> Unit,
    vm: SubjectDetailViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    LaunchedEffect(subjectId) { vm.load(subjectId) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = subjectName) }

        state.error?.let { item { ErrorBanner(it) } }

        // Attendance summary
        item { SectionHeader("Prisustvo", Icons.Outlined.CheckCircle) }
        if (state.loading) {
            item { SkeletonList(count = 1) }
        } else {
            item {
                val att = state.attendance
                GlassCard(modifier = Modifier.fillMaxWidth()) {
                    if (att == null) {
                        Text("Nema podataka o prisustvu.", color = AppColors.textMuted, style = MaterialTheme.typography.bodyMedium)
                    } else {
                        Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Stat("Prisutan", att.attendedCount.toString(), AppColors.mint, Modifier.weight(1f))
                            Stat("Izostao", att.missedCount.toString(), AppColors.coral, Modifier.weight(1f))
                            Stat("Ukupno", att.totalSessions.toString(), AppColors.primary, Modifier.weight(1f))
                        }
                    }
                }
            }
        }

        // Materials
        item { SectionHeader("Materijali", Icons.Outlined.FolderOpen) }
        when {
            state.loading -> item { SkeletonList(count = 3) }
            state.materials.isEmpty() -> item { EmptyState("Još uvek nema materijala", "Asistent još nije objavio materijale za ovaj predmet.") }
            else -> items(state.materials, key = { it.id }) { MaterialRow(it) }
        }
    }
}

@Composable
private fun Stat(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, style = MaterialTheme.typography.headlineSmall, color = color, fontWeight = FontWeight.Bold)
        Text(label, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
    }
}

@Composable
private fun MaterialRow(material: Material) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Description, contentDescription = null, tint = AppColors.primary) }
            Column(Modifier.padding(start = 14.dp).weight(1f)) {
                Text(material.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                material.description?.takeIf { it.isNotBlank() }?.let {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 2)
                }
                if (material.attachments.isNotEmpty()) {
                    Text(
                        "${material.attachments.size} ${if (material.attachments.size == 1) "prilog" else "priloga"}",
                        style = MaterialTheme.typography.labelSmall,
                        color = AppColors.textMuted,
                        modifier = Modifier.padding(top = 2.dp),
                    )
                }
            }
        }
    }
}
