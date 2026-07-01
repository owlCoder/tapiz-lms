package rs.tapizlabs.lms.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.chrisbanes.haze.HazeState
import rs.tapizlabs.lms.ui.components.StickyPageHeader

/** Header chrome owned by the scaffold, outside the NavHost haze source. */
internal data class TabPageHeaderSpec(
    val title: String,
    val subtitle: String,
)

internal fun studentTabPageHeader(route: String?): TabPageHeaderSpec? = when (route) {
    Routes.SUBJECTS -> TabPageHeaderSpec(
        title = "Predmeti",
        subtitle = "Pregled podataka o predmetima",
    )
    Routes.ATTENDANCE -> TabPageHeaderSpec(
        title = "Prisustvo",
        subtitle = "Check-in i pregled dolazaka",
    )
    Routes.SETTINGS -> TabPageHeaderSpec(
        title = "Postavke",
        subtitle = "Prilagodi aplikaciju svom ritmu",
    )
    else -> null
}

internal fun assistantTabPageHeader(route: String?): TabPageHeaderSpec? = when (route) {
    Routes.A_SUBJECTS -> TabPageHeaderSpec(
        title = "Predmeti",
        subtitle = "Tvoji predmeti i studenti",
    )
    Routes.A_ATTENDANCE -> TabPageHeaderSpec(
        title = "Prisustvo",
        subtitle = "Izaberi predmet za sesije i QR",
    )
    Routes.A_SETTINGS -> TabPageHeaderSpec(
        title = "Postavke",
        subtitle = "Izgled i licenca",
    )
    else -> null
}

@Composable
internal fun ScaffoldTabPageHeader(
    spec: TabPageHeaderSpec,
    hazeState: HazeState,
    modifier: Modifier = Modifier,
) {
    StickyPageHeader(
        title = spec.title,
        subtitle = spec.subtitle,
        hazeState = hazeState,
        modifier = modifier,
    )
}
