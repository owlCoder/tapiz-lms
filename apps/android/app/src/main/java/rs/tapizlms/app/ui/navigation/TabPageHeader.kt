package rs.tapizlms.app.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.chrisbanes.haze.HazeState
import rs.tapizlms.app.ui.components.HelpButton
import rs.tapizlms.app.ui.components.HelpInfo
import rs.tapizlms.app.ui.components.StickyPageHeader

/** Header chrome owned by the scaffold, outside the NavHost haze source. */
internal data class TabPageHeaderSpec(
    val title: String,
    val subtitle: String,
    val help: HelpInfo,
)

internal fun studentTabPageHeader(route: String?): TabPageHeaderSpec? = when (route) {
    Routes.SUBJECTS -> TabPageHeaderSpec(
        title = "Predmeti",
        subtitle = "Pregled podataka o predmetima",
        help = HelpInfo(
            "Kako se pojavljuju predmeti?",
            "Asistent te upisuje na predmet, pa se on automatski pojavi ovde. " +
                "Otvori predmet za materijale, prisustvo i kvizove.",
        ),
    )
    Routes.ATTENDANCE -> TabPageHeaderSpec(
        title = "Prisustvo",
        subtitle = "Check-in i pregled dolazaka",
        help = HelpInfo(
            "Prisustvo",
            "Skeniraj QR kod na času da evidentiraš dolazak. Ispod vidiš pregled " +
                "prisustva po predmetima i procenat dolazaka.",
        ),
    )
    Routes.SETTINGS -> TabPageHeaderSpec(
        title = "Postavke",
        subtitle = "Prilagodi aplikaciju svom ritmu",
        help = HelpInfo(
            "Postavke",
            "Ovde menjaš temu (svetla/tamna/sistemska) i prijavu QR kodom. " +
                "Lozinku i bezbednost naloga menjaš na profilu (avatar gore).",
        ),
    )
    else -> null
}

internal fun assistantTabPageHeader(route: String?): TabPageHeaderSpec? = when (route) {
    Routes.A_SUBJECTS -> TabPageHeaderSpec(
        title = "Predmeti",
        subtitle = "Tvoji predmeti i studenti",
        help = HelpInfo(
            "Predmeti",
            "Prebacuj između aktivnih i arhiviranih predmeta. Dodirni predmet za " +
                "roster, prisustvo, poene i analitiku. Koristi pretragu da brzo nađeš predmet.",
        ),
    )
    Routes.A_ATTENDANCE -> TabPageHeaderSpec(
        title = "Prisustvo",
        subtitle = "Izaberi predmet za sesije i QR",
        help = HelpInfo(
            "Prisustvo",
            "Izaberi predmet, pa generiši QR kod koji studenti skeniraju, ili ručno " +
                "evidentiraj prisustvo po sesiji. Prisustvo se vodi po predmetu.",
        ),
    )
    Routes.A_SETTINGS -> TabPageHeaderSpec(
        title = "Postavke",
        subtitle = "Izgled i licenca",
        help = HelpInfo(
            "Postavke",
            "Menjaš temu (svetla/tamna/sistemska) i vidiš svoju licencu. Lozinku, 2FA i " +
                "odjavu otvaraš na profilu (avatar gore desno na početnoj).",
        ),
    )
    else -> null
}

@Composable
internal fun ScaffoldTabPageHeader(
    spec: TabPageHeaderSpec,
    hazeState: HazeState,
    onShowHelp: (HelpInfo) -> Unit,
    modifier: Modifier = Modifier,
) {
    StickyPageHeader(
        title = spec.title,
        subtitle = spec.subtitle,
        hazeState = hazeState,
        modifier = modifier,
        trailing = { HelpButton(onClick = { onShowHelp(spec.help) }) },
    )
}
