package rs.tapizlabs.lms.ui.theme

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.ui.unit.IntOffset

/**
 * Central motion tokens — one source of truth for durations, easing curves and
 * spring specs across the app. Prefer these over hardcoded `tween(...)` so
 * transitions feel consistent and intentionally "soft" (the iOS-ish language).
 *
 * Durations follow a small scale; easing defaults to an emphasized curve that
 * starts fast and settles gently (no flat linear feel).
 */
object Motion {
    // Durations (ms). Matched to Tapiz Boards' snappier feel — quick enough to
    // read as fluid/responsive rather than soft-and-slow. Raise these to slow the
    // whole app's feel in one place.
    const val Fast = 120
    const val Normal = 220
    const val Slow = 380
    const val Emphasis = 480

    /** Emphasized "decelerate" — quick out, soft settle. Good for entering content. */
    val EmphasizedEasing: Easing = CubicBezierEasing(0.22f, 1.0f, 0.36f, 1.0f)

    /** Emphasized "accelerate" — gentle start, quick exit. Good for leaving content. */
    val EmphasizedAccelEasing: Easing = CubicBezierEasing(0.3f, 0.0f, 0.8f, 0.15f)

    /** Standard Material-ish ease for small, frequent state changes. */
    val StandardEasing: Easing = CubicBezierEasing(0.22f, 1.0f, 0.36f, 1.0f)

    /** A soft, lightly-damped spring for offset/size changes (panels, scale). */
    fun <T> spatialSpring(): FiniteAnimationSpec<T> =
        tween(durationMillis = Normal, easing = EmphasizedEasing)

    /** A snappier spring for press feedback / small affordances. */
    fun <T> snappySpring(): FiniteAnimationSpec<T> =
        tween(durationMillis = Fast, easing = EmphasizedEasing)

    /** Lively press-feedback spring — low damping, high stiffness for a quick scale pop. */
    fun <T> pressSpring(): FiniteAnimationSpec<T> =
        tween(durationMillis = Fast, easing = EmphasizedEasing)

    /** Weighty spring for the bottom-bar active pill growing/shrinking its row share. */
    fun <T> tabPillSpring(): FiniteAnimationSpec<T> =
        tween(durationMillis = Normal, easing = EmphasizedEasing)

    /** Spring tuned for IntOffset slides (panels, sheets). */
    val offsetSpring: FiniteAnimationSpec<IntOffset> =
        tween(durationMillis = Normal, easing = EmphasizedEasing)

    // Convenience tweens with the emphasized curve baked in.
    fun <T> enterTween(durationMillis: Int = Normal): FiniteAnimationSpec<T> =
        tween(durationMillis = durationMillis, easing = EmphasizedEasing)

    fun <T> exitTween(durationMillis: Int = Fast): FiniteAnimationSpec<T> =
        tween(durationMillis = durationMillis, easing = EmphasizedAccelEasing)
}
