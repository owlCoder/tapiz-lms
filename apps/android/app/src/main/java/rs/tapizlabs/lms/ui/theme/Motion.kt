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
    // Durations (ms). Tuned a touch slower/softer than Material defaults so motion
    // settles gently (iOS-ish) rather than snapping — raise these to slow the whole
    // app's feel in one place.
    const val Fast = 200
    const val Normal = 320
    const val Slow = 440
    const val Emphasis = 560

    /** Emphasized "decelerate" — quick out, soft settle. Good for entering content. */
    val EmphasizedEasing: Easing = CubicBezierEasing(0.2f, 0.0f, 0.0f, 1.0f)

    /** Emphasized "accelerate" — gentle start, quick exit. Good for leaving content. */
    val EmphasizedAccelEasing: Easing = CubicBezierEasing(0.3f, 0.0f, 0.8f, 0.15f)

    /** Standard Material-ish ease for small, frequent state changes. */
    val StandardEasing: Easing = CubicBezierEasing(0.2f, 0.0f, 0.0f, 1.0f)

    /** A soft, lightly-damped spring for offset/size changes (panels, scale). */
    fun <T> spatialSpring(): FiniteAnimationSpec<T> =
        spring(dampingRatio = 0.85f, stiffness = Spring.StiffnessMediumLow)

    /** A snappier spring for press feedback / small affordances. */
    fun <T> snappySpring(): FiniteAnimationSpec<T> =
        spring(dampingRatio = 0.7f, stiffness = Spring.StiffnessMedium)

    /** Lively press-feedback spring — low damping, high stiffness for a quick scale pop. */
    fun <T> pressSpring(): FiniteAnimationSpec<T> =
        spring(dampingRatio = 0.45f, stiffness = 600f)

    /** Weighty spring for the bottom-bar active pill growing/shrinking its row share. */
    fun <T> tabPillSpring(): FiniteAnimationSpec<T> =
        spring(dampingRatio = 0.78f, stiffness = 420f)

    /** Spring tuned for IntOffset slides (panels, sheets). */
    val offsetSpring: FiniteAnimationSpec<IntOffset> =
        spring(dampingRatio = 0.85f, stiffness = Spring.StiffnessMediumLow)

    // Convenience tweens with the emphasized curve baked in.
    fun <T> enterTween(durationMillis: Int = Normal): FiniteAnimationSpec<T> =
        tween(durationMillis = durationMillis, easing = EmphasizedEasing)

    fun <T> exitTween(durationMillis: Int = Fast): FiniteAnimationSpec<T> =
        tween(durationMillis = durationMillis, easing = EmphasizedAccelEasing)
}
