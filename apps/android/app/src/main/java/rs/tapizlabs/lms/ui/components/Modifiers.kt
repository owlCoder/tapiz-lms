package rs.tapizlabs.lms.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import rs.tapizlabs.lms.ui.theme.Motion

/** Click without the default Material ripple — keeps the glass look clean. */
fun Modifier.clickableNoRipple(onClick: () -> Unit): Modifier = composed {
    val interactionSource = remember { MutableInteractionSource() }
    clickable(
        interactionSource = interactionSource,
        indication = null,
        onClick = onClick,
    )
}

/** One click target owns both press feedback and accessibility, including disabled state. */
fun Modifier.buttonClick(enabled: Boolean = true, onClick: () -> Unit): Modifier = composed {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        if (pressed && enabled) 0.985f else 1f,
        animationSpec = Motion.enterTween(Motion.Fast), label = "buttonPress",
    )
    graphicsLayer { scaleX = scale; scaleY = scale }
        .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
}

/**
 * Press feedback: the element scales down slightly while pressed and eases back
 * on release. Matches Tapiz Boards' tween-based feel (no spring bounce) so the
 * two apps' tappable surfaces read the same (aligned 2026-07-04).
 */
fun Modifier.pressScale(pressedScale: Float = 0.97f): Modifier = composed {
    val interactionSource = remember { MutableInteractionSource() }
    val isPressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (isPressed) pressedScale else 1f,
        animationSpec = Motion.enterTween(Motion.Fast),
        label = "pressScale",
    )
    this
        .clickable(
            interactionSource = interactionSource,
            indication = null,
            onClick = {},
        )
        .graphicsLayer { scaleX = scale; scaleY = scale }
}
