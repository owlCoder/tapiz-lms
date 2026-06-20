package site.tapiz.student.ui.settings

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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.theme.AppColors

private data class Release(val version: String, val date: String, val current: Boolean, val changes: List<String>)

private val releases = listOf(
    Release(
        version = "1.0.0", date = "2026-06", current = true,
        changes = listOf(
            "Prva verzija studentske aplikacije",
            "Prijava i registracija (LMS nalog)",
            "Početna sa rasporedom i kalendarom sesija",
            "Predmeti, materijali i pregled prisustva",
            "QR check-in na čas",
            "Svetla i tamna tema",
        ),
    ),
)

@Composable
fun ChangelogScreen(onBack: () -> Unit) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = "Šta je novo") }
        items(releases, key = { it.version }) { release ->
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("v${release.version}", style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.size(10.dp))
                        if (release.current) StatusChip("Trenutna", ChipTone.Success)
                        Spacer(Modifier.weight(1f))
                        Text(release.date, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
                    }
                    Spacer(Modifier.height(12.dp))
                    release.changes.forEach { change ->
                        Row(modifier = Modifier.padding(vertical = 4.dp)) {
                            Box(
                                modifier = Modifier.padding(top = 7.dp).size(6.dp).clip(CircleShape).background(AppColors.primary),
                            )
                            Text(
                                change,
                                style = MaterialTheme.typography.bodyMedium,
                                color = AppColors.textSecondary,
                                modifier = Modifier.padding(start = 12.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}
