package rs.tapizlabs.lms.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.PageHeader
import rs.tapizlabs.lms.ui.i18n.Strings

/** Header chrome owned by the scaffold, outside the NavHost haze source. */
internal data class TabPageHeaderSpec(
    val title: String,
    val subtitle: String,
)

internal fun studentTabPageHeader(route: String?, strings: Strings): TabPageHeaderSpec? = when (route) {
    Routes.SUBJECTS -> TabPageHeaderSpec(title = strings.navSubjectsTitle, subtitle = strings.navSubjectsSubtitle)
    Routes.ATTENDANCE -> TabPageHeaderSpec(title = strings.navAttendanceTitle, subtitle = strings.navAttendanceSubtitle)
    Routes.SETTINGS -> TabPageHeaderSpec(title = strings.navSettingsTitle, subtitle = strings.navSettingsSubtitle)
    else -> null
}

internal fun assistantTabPageHeader(route: String?, strings: Strings): TabPageHeaderSpec? = when (route) {
    Routes.A_SUBJECTS -> TabPageHeaderSpec(title = strings.navSubjectsTitle, subtitle = strings.navSubjectsSubtitleAssistant)
    Routes.A_ATTENDANCE -> TabPageHeaderSpec(title = strings.navAttendanceTitle, subtitle = strings.navAttendanceSubtitleAssistant)
    Routes.A_SETTINGS -> TabPageHeaderSpec(title = strings.navSettingsTitle, subtitle = strings.navSettingsSubtitleAssistant)
    else -> null
}

/**
 * Real measured height of the current tab-root header (status bar inset +
 * title/subtitle body), published by [ScaffoldTabPageHeader] via
 * `onGloballyPositioned` so the tab screens below can pad their scrolling
 * content by the header's *actual* size — the same Scaffold-measures-topBar
 * approach used by the dashboard's `Scaffold` + `FrostedTopBar`, instead of a
 * hand-guessed constant that drifts from the real rendered height.
 */
internal val LocalTabPageHeaderHeight = compositionLocalOf { 0.dp }

@Composable
internal fun ScaffoldTabPageHeader(
    spec: TabPageHeaderSpec,
    hazeState: HazeState,
    modifier: Modifier = Modifier,
    onHeightMeasured: (Dp) -> Unit = {},
) {
    val density = androidx.compose.ui.platform.LocalDensity.current
    FrostedTopBar(
        hazeState = hazeState,
        modifier = modifier.onGloballyPositioned { coords ->
            onHeightMeasured(with(density) { coords.size.height.toDp() })
        },
    ) {
        PageHeader(
            title = spec.title,
            subtitle = spec.subtitle,
            modifier = Modifier
                .statusBarsPadding()
                .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 6.dp),
        )
    }
}
