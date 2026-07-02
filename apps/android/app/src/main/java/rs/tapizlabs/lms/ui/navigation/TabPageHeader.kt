package rs.tapizlabs.lms.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.chrisbanes.haze.HazeState
import rs.tapizlabs.lms.ui.components.StickyPageHeader

/** Header chrome owned by the scaffold, outside the NavHost haze source. */
internal data class TabPageHeaderSpec(
    val title: String,
)

internal fun studentTabPageHeader(route: String?): TabPageHeaderSpec? = when (route) {
    Routes.SUBJECTS -> TabPageHeaderSpec(title = "Predmeti")
    Routes.ATTENDANCE -> TabPageHeaderSpec(title = "Prisustvo")
    Routes.SETTINGS -> TabPageHeaderSpec(title = "Postavke")
    else -> null
}

internal fun assistantTabPageHeader(route: String?): TabPageHeaderSpec? = when (route) {
    Routes.A_SUBJECTS -> TabPageHeaderSpec(title = "Predmeti")
    Routes.A_ATTENDANCE -> TabPageHeaderSpec(title = "Prisustvo")
    Routes.A_SETTINGS -> TabPageHeaderSpec(title = "Postavke")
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
        hazeState = hazeState,
        modifier = modifier,
    )
}
