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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.History
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import site.tapiz.student.BuildConfig
import site.tapiz.student.ui.components.AppTopBar
import site.tapiz.student.ui.components.ChipTone
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.StatusChip
import site.tapiz.student.ui.theme.AppColors

/** One released version with its highlights, newest first. */
private data class Release(val version: String, val date: String, val current: Boolean, val changes: List<String>)

private val releases = listOf(
    Release(
        version = "1.0.0", date = "2026-06", current = true,
        changes = listOf(
            "Prva verzija studentske aplikacije",
            "Prijava i registracija (LMS nalog)",
            "Početna sa rasporedom i kalendarom sesija",
            "Predmeti, materijali i pregled prisustva",
            "Termini sa filterima po tipu i prisustvu",
            "Moji poeni — bodovi po predmetima",
            "QR check-in na čas",
            "Svetla i tamna tema",
        ),
    ),
)

/**
 * "O aplikaciji" — app identity + build info, followed by the "Šta je novo"
 * changelog. Mirrors the web settings AboutSection; opens as its own screen
 * from Settings (like the change-password flow) instead of an inline card.
 */
@Composable
fun AboutScreen(onBack: () -> Unit) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 52.dp, bottom = 40.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { AppTopBar(onBack = onBack, title = "O aplikaciji") }

        // App identity card.
        item {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column(
                    Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Box(
                        modifier = Modifier.size(64.dp).clip(RoundedCornerShape(18.dp)).background(AppColors.primary),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            "T",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Bold,
                            color = if (AppColors.isDark) Color.Black else Color.White,
                        )
                    }
                    Text("Tapiz LMS", style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                    Text(
                        "Studentska aplikacija Tapiz LMS ekosistema — raspored, prisustvo, materijali i bodovi na jednom mestu.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textMuted,
                        textAlign = TextAlign.Center,
                    )
                    Text(
                        "v${BuildConfig.VERSION_NAME} · RELEASE",
                        style = MaterialTheme.typography.labelMedium,
                        color = AppColors.primary,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier
                            .clip(RoundedCornerShape(50))
                            .background(AppColors.accentSoft)
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                    )
                }
            }
        }

        // Build / environment info.
        item {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column {
                    InfoLine("Verzija", "v${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})")
                    InfoLine("Okruženje", "Production")
                    InfoLine("Platforma", "Android (Kotlin + Compose)")
                    InfoLine("API", "api.tapiz.site")
                    InfoLine("Autor", "Tapiz Labs", last = true)
                }
            }
        }

        // What's new.
        item { SectionHeader("Šta je novo", Icons.Outlined.History) }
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

        item {
            Text(
                "© ${java.time.Year.now().value} Tapiz Labs. Sva prava zadržana.",
                style = MaterialTheme.typography.labelSmall,
                color = AppColors.textMuted,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun InfoLine(label: String, value: String, last: Boolean = false) {
    Column {
        Row(modifier = Modifier.fillMaxWidth().padding(vertical = 10.dp), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            Text(value, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
        }
        if (!last) Box(Modifier.fillMaxWidth().height(1.dp).background(AppColors.stroke))
    }
}
