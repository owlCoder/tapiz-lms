package rs.tapizlabs.lms.ui.components

import rs.tapizlabs.lms.ui.theme.AppColors
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusDirection
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.i18n.LocalStrings

/**
 * Primary action in the inverse surface tone. Always pairs a leading [icon] with the
 * label (brand convention: no text-only buttons). Defaults to an arrow so callers
 * that don't pass one still get an icon.
 */
@Composable
fun GlassButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
    loadingText: String = LocalStrings.current.actionWait,
    icon: ImageVector = Icons.AutoMirrored.Filled.ArrowForward,
) {
    val c = AppColors
    // Shared control geometry: 44dp minimum, expanding only when the label wraps.
    val shape = RoundedCornerShape(12.dp)
    // Web btn-primary fill is the inverse-surface pair (ink on light, white on
    // dark) — NOT the purple `primary` accent, which is reserved for smaller
    // accents (icons, links, chips). Confirmed against theme.css's
    // --tapiz-bg-surface-inverse/--tapiz-text-inverse tokens.
    val onPrimary = c.textInverse
    // Disabled = an actually muted neutral fill (cardSubtle + muted content), not
    // the vivid fill dimmed via Modifier.alpha — that alpha blend made the
    // content's bounding box read as its own darker rectangle sitting on top of
    // the pill instead of a flat inactive button (reported 2026-07-04).
    val active = enabled && !loading
    val fill = if (active) c.surfaceInverse else c.cardSubtle
    val contentColor = if (active) onPrimary else c.textMuted
    Box(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            // 2.0 btn-primary is flat — no offset/glow shadow, even active.
            .clip(shape)
            .background(fill)
            .let { if (!active) it.border(1.dp, c.stroke, shape) else it }
            .buttonClick(active, onClick),
        contentAlignment = Alignment.Center,
    ) {
        // Loading and idle share the same icon+label layout, so the button keeps
        // its size; only the leading glyph swaps to a small spinner.
        Row(Modifier.padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
            if (loading) {
                CircularProgressIndicator(color = contentColor, strokeWidth = 2.dp, modifier = Modifier.size(16.dp))
            } else {
                Icon(icon, contentDescription = null, tint = contentColor, modifier = Modifier.size(18.dp))
            }
            Spacer(Modifier.width(8.dp))
            Text(
                if (loading) loadingText else text,
                color = contentColor,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center,
                modifier = Modifier.weight(1f, fill = false),
            )
        }
    }
}

/** Secondary action: a quiet surface and hairline border, with a leading icon. */
@Composable
fun GlassGhostButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: ImageVector = Icons.AutoMirrored.Filled.ArrowForward,
) {
    // Match GlassButton's geometry for a consistent button language.
    val shape = RoundedCornerShape(12.dp)
    // Web btn-secondary: `card` fill (not `cardSubtle`, which reads as a flat grey
    // box against the mostly-white screens this button sits on) + a subtle
    // `stroke` border — just enough definition to read as a distinct button.
    Box(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            .alpha(if (enabled) 1f else 0.55f)
            .clip(shape)
            .background(AppColors.card)
            .border(1.dp, AppColors.stroke, shape)
            .buttonClick(enabled, onClick),
        contentAlignment = Alignment.Center,
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center,
        ) {
            Icon(icon, contentDescription = null, tint = AppColors.textPrimary, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text(text, color = AppColors.textPrimary, style = MaterialTheme.typography.labelMedium, textAlign = TextAlign.Center, modifier = Modifier.weight(1f, fill = false))
        }
    }
}

/**
 * Text-only "load more" affordance for paginated lists (notifications, assistant
 * student rosters, …). Ink & Ember styling: primary-tinted icon/label, no
 * Material3 default ripple/colours — swaps to a small spinner while [loading].
 * Centered in whatever width the caller gives it (typically `fillMaxWidth()`
 * wrapping a centered Box), so it doesn't stretch like the full-width buttons.
 */
@Composable
fun LoadMoreButton(loading: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    Box(
        modifier = modifier
            .let { if (!loading) it.clickableNoRipple(onClick) else it }
            .padding(vertical = 8.dp, horizontal = 12.dp),
        contentAlignment = Alignment.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (loading) {
                CircularProgressIndicator(color = AppColors.primary, strokeWidth = 2.dp, modifier = Modifier.size(16.dp))
            } else {
                Icon(Icons.Outlined.ExpandMore, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
            }
            Spacer(Modifier.width(6.dp))
            Text(
                if (loading) strings.notificationsLoadingMoreLabel else strings.notificationsLoadMoreAction,
                style = MaterialTheme.typography.labelMedium,
                color = AppColors.primary,
            )
        }
    }
}

/** Destructive secondary action: a soft danger surface, border and matching icon/label. */
@Composable
fun GlassDangerButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
    loadingText: String = LocalStrings.current.actionWait,
    icon: ImageVector = Icons.AutoMirrored.Filled.ArrowForward,
) {
    val c = AppColors
    val shape = RoundedCornerShape(12.dp)
    val active = enabled && !loading
    Box(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            .alpha(if (active) 1f else 0.55f)
            .clip(shape)
            .background(c.coral.copy(alpha = 0.07f))
            .border(1.dp, c.coral.copy(alpha = 0.35f), shape)
            .buttonClick(active, onClick),
        contentAlignment = Alignment.Center,
    ) {
        Row(Modifier.padding(horizontal = 16.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
            if (loading) {
                CircularProgressIndicator(color = c.coral, strokeWidth = 2.dp, modifier = Modifier.size(16.dp))
            } else {
                Icon(icon, contentDescription = null, tint = c.coral, modifier = Modifier.size(18.dp))
            }
            Spacer(Modifier.width(8.dp))
            Text(if (loading) loadingText else text, color = c.coral, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center, modifier = Modifier.weight(1f, fill = false))
        }
    }
}

/**
 * Full Ink & Ember theming for [androidx.compose.material3.Switch] — the default
 * `SwitchDefaults.colors()` only gets overridden for the checked state at most
 * call sites, so unchecked/disabled thumbs and tracks fall back to stock
 * Material3 purple. Use this everywhere instead of a partial override.
 */
@Composable
fun tapizSwitchColors(): androidx.compose.material3.SwitchColors {
    val c = AppColors
    return SwitchDefaults.colors(
        checkedThumbColor = c.textInverse,
        checkedTrackColor = c.surfaceInverse,
        checkedBorderColor = c.primary,
        uncheckedThumbColor = c.card,
        uncheckedTrackColor = c.cardSubtle,
        uncheckedBorderColor = c.stroke,
        disabledCheckedThumbColor = c.onPrimary.copy(alpha = 0.55f),
        disabledCheckedTrackColor = c.primary.copy(alpha = 0.35f),
        disabledUncheckedThumbColor = c.textMuted.copy(alpha = 0.55f),
        disabledUncheckedTrackColor = c.cardSubtle,
    )
}

/**
 * A small 3-segment password-strength meter (0 = empty, 1 weak … 3 strong).
 * Segments fill and warm from coral → primary as the score rises.
 */
@Composable
fun PasswordStrengthMeter(strength: Int, modifier: Modifier = Modifier) {
    val strings = LocalStrings.current
    val label = when (strength) {
        0 -> ""
        1 -> strings.passwordStrengthWeak
        2 -> strings.passwordStrengthFair
        else -> strings.passwordStrengthStrong
    }
    val tint = when (strength) {
        0, 1 -> AppColors.coral
        2 -> AppColors.primary.copy(alpha = 0.7f)
        else -> AppColors.primary
    }
    Row(modifier = modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Row(
            modifier = Modifier.weight(1f),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            repeat(3) { i ->
                val filled = i < strength
                val c by animateColorAsState(if (filled) tint else AppColors.stroke, label = "pwSeg")
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(4.dp)
                        .clip(RoundedCornerShape(2.dp))
                        .background(c),
                )
            }
        }
        if (label.isNotEmpty()) {
            Spacer(Modifier.width(10.dp))
            Text(label, style = MaterialTheme.typography.labelSmall, color = tint, fontWeight = FontWeight.SemiBold)
        }
    }
}

/**
 * Frosted input field on the light canvas.
 *
 * Thin geometry: `BasicTextField` + `DecorationBox` with a compact
 * `contentPadding`, mirroring tapiz-cloud-status/android's `GlassTextField` —
 * a plain `OutlinedTextField` enforces a ~56dp min height, which read as too
 * tall next to the rest of the Ink & Ember control set. A focus border still
 * animates thicker + to primary, and IME-action wiring ([imeAction] +
 * [onImeAction]) lets callers chain fields with "Next" and submit with "Done".
 */
@OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
@Composable
fun GlassTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    isPassword: Boolean = false,
    keyboardType: KeyboardType = KeyboardType.Text,
    singleLine: Boolean = true,
    imeAction: ImeAction = ImeAction.Default,
    onImeAction: (() -> Unit)? = null,
    enabled: Boolean = true,
    leadingIcon: ImageVector? = null,
) {
    var visible by remember { mutableStateOf(false) }
    var focused by remember { mutableStateOf(false) }
    // Web input-field: radius-sm (4dp), border-strong at rest — inputs read
    // one contrast step higher than cards, which use the subtle border.
    val shape = RoundedCornerShape(8.dp)
    val focus = LocalFocusManager.current
    val interactionSource = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }

    // A neutral ink/white outline stays visible in both themes without adding a blue ring.
    val borderWidth by animateDpAsState(if (focused) 1.8.dp else 1.dp, label = "fieldBorder")
    val borderColor by animateColorAsState(
        if (focused) AppColors.primary else AppColors.strokeStrong,
        label = "fieldBorderColor",
    )
    val textFieldColors = OutlinedTextFieldDefaults.colors(
        focusedContainerColor = AppColors.cardSubtle,
        unfocusedContainerColor = AppColors.cardSubtle,
        disabledContainerColor = AppColors.cardSubtle,
        // Border is drawn by our animated overlay; keep the field's own
        // border transparent so the two don't double up.
        focusedBorderColor = Color.Transparent,
        unfocusedBorderColor = Color.Transparent,
        disabledBorderColor = Color.Transparent,
        cursorColor = AppColors.primary,
    )

    Row(
        modifier = modifier
            .fillMaxWidth()
            .border(borderWidth, borderColor, shape)
            .onFocusChanged { focused = it.hasFocus },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        androidx.compose.runtime.CompositionLocalProvider(
            androidx.compose.foundation.text.selection.LocalTextSelectionColors provides
                androidx.compose.foundation.text.selection.TextSelectionColors(
                    handleColor = AppColors.primary, backgroundColor = AppColors.primary.copy(alpha = 0.18f),
                ),
        ) {
            androidx.compose.foundation.text.BasicTextField(
                value = value,
                onValueChange = onValueChange,
                enabled = enabled,
                singleLine = singleLine,
                textStyle = MaterialTheme.typography.bodyMedium.copy(color = AppColors.textPrimary),
                cursorBrush = androidx.compose.ui.graphics.SolidColor(AppColors.primary),
                visualTransformation = if (isPassword && !visible) PasswordVisualTransformation() else VisualTransformation.None,
                keyboardOptions = KeyboardOptions(
                    keyboardType = if (isPassword) KeyboardType.Password else keyboardType,
                    imeAction = imeAction,
                ),
                keyboardActions = KeyboardActions(
                    onNext = { focus.moveFocus(FocusDirection.Down) },
                    onDone = { focus.clearFocus(); onImeAction?.invoke() },
                    onGo = { onImeAction?.invoke() },
                    onSend = { onImeAction?.invoke() },
                ),
                interactionSource = interactionSource,
                modifier = Modifier.weight(1f),
            ) { innerTextField ->
                OutlinedTextFieldDefaults.DecorationBox(
                    value = value,
                    innerTextField = innerTextField,
                    enabled = enabled,
                    singleLine = singleLine,
                    visualTransformation = if (isPassword && !visible) PasswordVisualTransformation() else VisualTransformation.None,
                    interactionSource = interactionSource,
                    placeholder = { Text(label, color = AppColors.textMuted, style = MaterialTheme.typography.bodyMedium) },
                    leadingIcon = leadingIcon?.let {
                        { Icon(imageVector = it, contentDescription = null, tint = AppColors.textMuted) }
                    },
                    trailingIcon = if (isPassword) {
                        {
                            IconButton(onClick = { visible = !visible }) {
                                Icon(
                                    imageVector = if (visible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                    contentDescription = null,
                                    tint = AppColors.textMuted,
                                )
                            }
                        }
                    } else null,
                    colors = textFieldColors,
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
                    container = {
                        OutlinedTextFieldDefaults.Container(
                            enabled = enabled,
                            isError = false,
                            interactionSource = interactionSource,
                            colors = textFieldColors,
                            shape = shape,
                        )
                    },
                )
            }
        }
    }
}
