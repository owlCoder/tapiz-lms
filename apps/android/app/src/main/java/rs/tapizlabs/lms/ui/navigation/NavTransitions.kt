package rs.tapizlabs.lms.ui.navigation

import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.navigation.NavBackStackEntry
import rs.tapizlabs.lms.ui.theme.Motion

/**
 * iOS-style push/pop transitions for detail destinations, shared by both scaffolds
 * so navigation feels identical everywhere — and, crucially, so **going back**
 * actually animates: the screen slides back off to the right instead of cutting.
 *
 * Important nuance: these screens are **translucent** (they share one
 * [GradientBackground] underneath rather than painting an opaque surface). A long
 * slide would let the outgoing screen's text show *through* the incoming one for a
 * moment ("ghosting" on back). So the OUTGOING screen always **fades out quickly**
 * (it's gone before it has slid far), while the INCOMING screen leads with its own
 * fade — the slide is just flavour on top, not what hides the old content.
 */
private const val ParallaxDivisor = 6  // how far the underlying screen drifts (1/6 of width)

/** Push: detail enters from the right and fades in. */
fun AnimatedContentTransitionScope<NavBackStackEntry>.detailEnter(): EnterTransition =
    slideInHorizontally(Motion.enterTween(Motion.Normal)) { it } +
        fadeIn(Motion.enterTween(Motion.Fast))

/** Push: the screen left behind drifts left a touch and fades out fast. */
fun AnimatedContentTransitionScope<NavBackStackEntry>.detailExit(): ExitTransition =
    slideOutHorizontally(Motion.enterTween(Motion.Normal)) { -it / ParallaxDivisor } +
        fadeOut(Motion.exitTween(Motion.Fast))

/** Pop: the revealed screen eases back from its parallax offset, leading with a fade. */
fun AnimatedContentTransitionScope<NavBackStackEntry>.detailPopEnter(): EnterTransition =
    slideInHorizontally(Motion.enterTween(Motion.Normal)) { -it / ParallaxDivisor } +
        fadeIn(Motion.enterTween(Motion.Fast))

/** Pop: the top screen slides back out to the right and fades out fast (no ghosting). */
fun AnimatedContentTransitionScope<NavBackStackEntry>.detailPopExit(): ExitTransition =
    slideOutHorizontally(Motion.exitTween(Motion.Normal)) { it } +
        fadeOut(Motion.exitTween(Motion.Fast))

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
