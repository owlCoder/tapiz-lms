package rs.tapizlms.app.ui.navigation

import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.navigation.NavBackStackEntry
import rs.tapizlms.app.ui.theme.Motion

/**
 * iOS-style push/pop transitions for detail destinations, shared by both scaffolds
 * so navigation feels identical everywhere — and, crucially, so **going back**
 * actually animates: the screen slides back off to the right instead of cutting.
 *
 * Forward (push): incoming slides in from the right while the screen underneath
 * parallaxes slightly left. Back (pop): the mirror — the top screen slides out to
 * the right and the one underneath eases back from its parallax. All on the slower
 * emphasized curves so it reads soft, not snappy.
 */
private const val ParallaxDivisor = 5  // how far the underlying screen drifts (1/5 of width)

/** Push: detail enters from the right. */
fun AnimatedContentTransitionScope<NavBackStackEntry>.detailEnter(): EnterTransition =
    slideInHorizontally(Motion.enterTween(Motion.Slow)) { it } +
        fadeIn(Motion.enterTween(Motion.Slow))

/** Push: the screen left behind drifts left a touch (parallax depth). */
fun AnimatedContentTransitionScope<NavBackStackEntry>.detailExit(): ExitTransition =
    slideOutHorizontally(Motion.enterTween(Motion.Slow)) { -it / ParallaxDivisor } +
        fadeOut(Motion.exitTween(Motion.Normal))

/** Pop: the revealed screen eases back from its parallax offset. */
fun AnimatedContentTransitionScope<NavBackStackEntry>.detailPopEnter(): EnterTransition =
    slideInHorizontally(Motion.enterTween(Motion.Slow)) { -it / ParallaxDivisor } +
        fadeIn(Motion.enterTween(Motion.Slow))

/** Pop: the top screen slides back out to the right — the back animation. */
fun AnimatedContentTransitionScope<NavBackStackEntry>.detailPopExit(): ExitTransition =
    slideOutHorizontally(Motion.exitTween(Motion.Slow)) { it } +
        fadeOut(Motion.exitTween(Motion.Slow))

/** Tab switch: gentle cross-fade + slight upward rise (no horizontal slide). */
fun AnimatedContentTransitionScope<NavBackStackEntry>.tabEnter(): EnterTransition =
    fadeIn(Motion.enterTween(Motion.Normal)) +
        androidx.compose.animation.slideInVertically(Motion.enterTween(Motion.Normal)) { it / 16 } +
        androidx.compose.animation.scaleIn(Motion.enterTween(Motion.Normal), initialScale = 0.99f)

/** Tab switch: outgoing tab fades out (kept brief so the incoming fade leads). */
fun AnimatedContentTransitionScope<NavBackStackEntry>.tabExit(): ExitTransition =
    fadeOut(Motion.exitTween(Motion.Fast))

/** Convenience for `transitionSpec` callers that want the tab pair together. */
fun AnimatedContentTransitionScope<NavBackStackEntry>.tabSwitch() = tabEnter() togetherWith tabExit()
