package rs.tapizlabs.lms.ui.theme

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.tween
import androidx.compose.ui.unit.IntOffset

/** Shared durations and balanced easing for controls, navigation and sheets. */
object Motion {
    // Deliberate, balanced transitions without an abrupt initial jump.
    const val Fast = 180
    const val Normal = 320
    const val Slow = 420
    const val Emphasis = 520

    /** Emphasized "decelerate" — quick out, soft settle. Good for entering content. */
    val EmphasizedEasing: Easing = CubicBezierEasing(0.2f, 0.0f, 0.2f, 1.0f)

    /** Emphasized "accelerate" — gentle start, quick exit. Good for leaving content. */
    val EmphasizedAccelEasing: Easing = CubicBezierEasing(0.4f, 0.0f, 0.6f, 1.0f)

    /** Standard Material-ish ease for small, frequent state changes. */
    val StandardEasing: Easing = CubicBezierEasing(0.2f, 0.0f, 0.2f, 1.0f)

    /** A smooth transition for offset/size changes (panels, scale). */
    fun <T> spatialSpring(): FiniteAnimationSpec<T> =
        tween(durationMillis = Normal, easing = EmphasizedEasing)

    /** A snappier spring for press feedback / small affordances. */
    fun <T> snappySpring(): FiniteAnimationSpec<T> =
        tween(durationMillis = Fast, easing = EmphasizedEasing)

    /** Restrained press feedback without overshoot. */
    fun <T> pressSpring(): FiniteAnimationSpec<T> =
        tween(durationMillis = Fast, easing = EmphasizedEasing)

    /** Smooth transition for the bottom-bar active pill growing/shrinking its row share. */
    fun <T> tabPillSpring(): FiniteAnimationSpec<T> =
        tween(durationMillis = Normal, easing = EmphasizedEasing)

    /** Transition tuned for IntOffset slides (panels, sheets). */
    val offsetSpring: FiniteAnimationSpec<IntOffset> =
        tween(durationMillis = Normal, easing = EmphasizedEasing)

    // Convenience tweens with the emphasized curve baked in.
    fun <T> enterTween(durationMillis: Int = Normal): FiniteAnimationSpec<T> =
        tween(durationMillis = durationMillis, easing = EmphasizedEasing)

    fun <T> exitTween(durationMillis: Int = Fast): FiniteAnimationSpec<T> =
        tween(durationMillis = durationMillis, easing = EmphasizedAccelEasing)
}
