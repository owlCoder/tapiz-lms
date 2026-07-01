package rs.tapizlabs.lms.ui.settings

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.History
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.BuildConfig
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.ChipTone
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.SectionHeader
import rs.tapizlabs.lms.ui.components.StatusChip
import rs.tapizlabs.lms.ui.components.TapizLogo
import rs.tapizlabs.lms.ui.components.TopBarScrim
import rs.tapizlabs.lms.ui.theme.AppColors
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource

/** One released version with its highlights, newest first. */
private data class Release(val version: String, val date: String, val current: Boolean, val changes: List<String>)

private val releases = listOf(
    Release(
        version = "3.0.5", date = "2026-06-30", current = true,
        changes = listOf(
            "Asistent: forme zaključane za Starter plan (upsell sheet)",
            "Asistent: početna — top predmeti iznad brzih akcija",
            "O aplikaciji: verzije kao sklopivi akordeon",
            "Ispravke grešaka i poboljšanja stabilnosti",
        ),
    ),
    Release(
        version = "3.0.4", date = "2026-06-26", current = false,
        changes = listOf(
            "Asistent: detalji licence kao zatamnjeni panel",
            "Asistent: lista predmeta se osvežava po povratku",
            "Asistent: preuređena početna sa brzim akcijama na vrhu",
            "Skeleton učitavanje za celu početnu asistenta",
        ),
    ),
    Release(
        version = "3.0.3", date = "2026-06-26", current = false,
        changes = listOf(
            "Prisustvo: novi izgled sa Skeniraj i Pregled tabovima",
            "Početna: prisustvo po predmetu sa animiranim trakama",
            "Animirani vodič za QR check-in i saveti za skeniranje",
            "Skeleton učitavanje za celu početnu stranicu",
            "Asistent: prijava QR kodom i sažeta kartica licence",
        ),
    ),
    Release(
        version = "3.0.0", date = "2026-06-26", current = false,
        changes = listOf(
            "Redizajn prijave i registracije (hero + animacije)",
            "Glatke iOS-stil tranzicije i animacija povratka",
            "Skeleton učitavanja umesto kružnih indikatora",
            "Kopiranje koda za authenticator i rezervnih kodova",
            "Potvrda pri samostalnom upisu na predmet",
        ),
    ),
    Release(
        version = "2.5.4", date = "2026-06-23", current = false,
        changes = listOf(
            "Odgovori na forme direktno iz detalja forme",
            "Akcije za dokumente i objave predmeta",
            "Unapređen tajmer, izlazak i nastavak kviza",
            "Pravi blur fiksnih headera pri skrolovanju",
            "Kompaktniji headeri sa ujednačenim razmakom sadržaja",
        ),
    ),
    Release(
        version = "2.0.0", date = "2026-06", current = false,
        changes = listOf(
            "Spojena aplikacija za studente i asistente",
            "Asistent: predmeti, upis studenata i upravljanje",
            "Asistent: sesije, QR kod i ručno prisustvo",
            "Asistent: pregled poena, formi i analitike prisustva",
            "Licenca i plan u postavkama (asistenti)",
            "Zaključavanje funkcionalnosti po planu (kao na vebu)",
        ),
    ),
    Release(
        version = "1.0.0", date = "2026-06", current = false,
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
    val headerHazeState = remember { HazeState() }
    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 116.dp, bottom = 40.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        // App identity card.
        item {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column(
                    Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    TapizLogo(size = 64.dp, tile = true)
                    Text("Tapiz LMS", style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                    Text(
                        "Aplikacija Tapiz LMS ekosistema za studente i asistente — raspored, prisustvo, materijali, bodovi i upravljanje predmetima na jednom mestu.",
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

        // What's new — accordion: current version expanded, older collapsed.
        item { SectionHeader("Šta je novo", Icons.Outlined.History) }
        items(releases, key = { it.version }) { release ->
            ReleaseAccordionCard(release = release)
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
    TopBarScrim(Modifier.align(Alignment.TopCenter), height = 104.dp, hazeState = headerHazeState)
    AppTopBar(
        onBack = onBack,
        title = "O aplikaciji",
        insetTop = true,
        modifier = Modifier.padding(horizontal = 20.dp),
    )
    }
}

@Composable
private fun ReleaseAccordionCard(release: Release) {
    var expanded by rememberSaveable { mutableStateOf(release.current) }
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { expanded = !expanded }
                    .padding(bottom = if (expanded) 12.dp else 0.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("v${release.version}", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                Spacer(Modifier.size(8.dp))
                if (release.current) StatusChip("Trenutna", ChipTone.Success)
                Spacer(Modifier.weight(1f))
                Text(release.date, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
                Spacer(Modifier.size(6.dp))
                Icon(
                    if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                    contentDescription = if (expanded) "Skupi" else "Proširi",
                    tint = AppColors.textMuted,
                    modifier = Modifier.size(18.dp),
                )
            }
            AnimatedVisibility(visible = expanded) {
                Column {
                    release.changes.forEach { change ->
                        Row(modifier = Modifier.padding(vertical = 4.dp)) {
                            Box(modifier = Modifier.padding(top = 7.dp).size(6.dp).clip(CircleShape).background(AppColors.primary))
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
