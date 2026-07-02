package rs.tapizlabs.lms.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.chrisbanes.haze.HazeState
import rs.tapizlabs.lms.ui.components.StickyPageHeader
import rs.tapizlabs.lms.ui.i18n.Strings

/** Header chrome owned by the scaffold, outside the NavHost haze source. */
internal data class TabPageHeaderSpec(
    val title: String,
)

internal fun studentTabPageHeader(route: String?, strings: Strings): TabPageHeaderSpec? = when (route) {
    Routes.SUBJECTS -> TabPageHeaderSpec(title = strings.navSubjectsTitle)
    Routes.ATTENDANCE -> TabPageHeaderSpec(title = strings.navAttendanceTitle)
    Routes.SETTINGS -> TabPageHeaderSpec(title = strings.navSettingsTitle)
    else -> null
}

internal fun assistantTabPageHeader(route: String?, strings: Strings): TabPageHeaderSpec? = when (route) {
    Routes.A_SUBJECTS -> TabPageHeaderSpec(title = strings.navSubjectsTitle)
    Routes.A_ATTENDANCE -> TabPageHeaderSpec(title = strings.navAttendanceTitle)
    Routes.A_SETTINGS -> TabPageHeaderSpec(title = strings.navSettingsTitle)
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
