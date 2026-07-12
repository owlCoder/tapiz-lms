package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import rs.tapizlabs.lms.admin.ui.theme.AppColors

/**
 * Shared admin controls — the Soft/iOS look shared across the Tapiz Android
 * ecosystem, ported 1:1 from `tapiz-cloud-status` `GlassControls`/`GlassSurfaces`
 * (the validated reference). Every control is theme- AND skin-aware (reads
 * `AppColors.*`) and deliberately *thin*: buttons are 44dp (not the Material3
 * default ~54dp), inputs ~44dp (not the ~56dp `OutlinedTextField` minimum),
 * with a 12dp radius and lighter font weights. Screens should use these instead
 * of raw Material3 `Button`/`OutlinedTextField` so weight/thickness/borders stay
 * consistent everywhere.
 */

/** Shared control radius (buttons, inputs, segmented). */
val AdminControlShape = RoundedCornerShape(12.dp)

/**
 * Filled primary CTA — 44dp, SemiBold. Optional [loading] spinner.
 *
 * Fill defaults to the inverse-surface pair (ink on light, white on dark) —
 * matching the web `btn-primary` token and the student app's `GlassButton`
 * — not the skin accent, which is reserved for smaller accents (icons,
 * links, chips). Disabled state is a real muted neutral fill, not the accent
 * dimmed via alpha, so it reads as flat/inactive rather than a darker tint
 * of the active color.
 */
@Composable
fun AdminButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    loading: Boolean = false,
    loadingText: String? = null,
    enabled: Boolean = true,
    containerColor: Color? = null,
    contentColor: Color? = null,
) {
    val colors = AppColors
    val active = enabled && !loading
    val resolved = containerColor ?: colors.surfaceInverse
    val resolvedContent = contentColor ?: colors.textInverse
    Button(
        onClick = { if (!loading) onClick() },
        modifier = modifier.height(44.dp),
        shape = AdminControlShape,
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        enabled = active,
        colors = ButtonDefaults.buttonColors(
            containerColor = resolved,
            contentColor = resolvedContent,
            disabledContainerColor = colors.cardAlt,
            disabledContentColor = colors.textSecondary,
        ),
    ) {
        if (loading) {
            CircularProgressIndicator(modifier = Modifier.size(18.dp), color = resolvedContent, strokeWidth = 2.dp)
            if (loadingText != null) {
                Spacer(Modifier.width(8.dp))
                Text(loadingText, fontWeight = FontWeight.SemiBold)
            }
        } else {
            if (icon != null) {
                Icon(icon, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
            }
            Text(text, fontWeight = FontWeight.SemiBold)
        }
    }
}

/** Outlined secondary/ghost button — 44dp, accent hairline border, Medium weight. */
@Composable
fun AdminGhostButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    enabled: Boolean = true,
    contentColor: Color? = null,
) {
    val colors = AppColors
    val fg = contentColor ?: colors.hero
    OutlinedButton(
        onClick = onClick,
        modifier = modifier.height(44.dp),
        shape = AdminControlShape,
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        enabled = enabled,
        colors = ButtonDefaults.outlinedButtonColors(
            contentColor = fg,
            disabledContentColor = fg.copy(alpha = 0.4f),
        ),
        border = BorderStroke(1.dp, if (enabled) fg else fg.copy(alpha = 0.4f)),
    ) {
        if (icon != null) {
            Icon(icon, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
        }
        Text(text, fontWeight = FontWeight.Medium)
    }
}

/**
 * Thin outlined text field (~44dp) — `BasicTextField` + `DecorationBox` with
 * compact padding, since a plain `OutlinedTextField` enforces a ~56dp minimum.
 * The [label] doubles as the placeholder so the control stays single-line-thin.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    keyboardType: KeyboardType = KeyboardType.Text,
    imeAction: ImeAction = ImeAction.Next,
    onImeAction: (() -> Unit)? = null,
    isPassword: Boolean = false,
    enabled: Boolean = true,
    supportingText: String? = null,
    singleLine: Boolean = true,
    trailingIcon: (@Composable () -> Unit)? = null,
) {
    val colors = AppColors
    val interactionSource = remember { MutableInteractionSource() }
    var focused by remember { mutableStateOf(false) }

    // Animate the focus affordance: border thickens and warms to hero, same
    // as the student app's GlassTextField, instead of Material3's fixed width.
    val borderWidth by animateDpAsState(if (focused) 1.8.dp else 1.dp, label = "adminFieldBorder")
    val borderColor by animateColorAsState(
        if (focused) colors.hero else colors.border,
        label = "adminFieldBorderColor",
    )
    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = Color.Transparent,
        unfocusedBorderColor = Color.Transparent,
        cursorColor = colors.hero,
        focusedTextColor = colors.textPrimary,
        unfocusedTextColor = colors.textPrimary,
        focusedContainerColor = colors.cardAlt,
        unfocusedContainerColor = colors.cardAlt,
        disabledBorderColor = Color.Transparent,
        disabledTextColor = colors.textSecondary,
        disabledContainerColor = colors.cardAlt.copy(alpha = 0.5f),
    )

    Column(modifier = modifier.fillMaxWidth()) {
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            modifier = Modifier
                .fillMaxWidth()
                .border(borderWidth, if (enabled) borderColor else borderColor.copy(alpha = 0.5f), AdminControlShape)
                .onFocusChanged { focused = it.isFocused },
            enabled = enabled,
            singleLine = singleLine,
            textStyle = LocalTextStyle.current.copy(color = colors.textPrimary, fontSize = 14.sp),
            cursorBrush = SolidColor(colors.hero),
            visualTransformation = if (isPassword) PasswordVisualTransformation() else VisualTransformation.None,
            keyboardOptions = KeyboardOptions(keyboardType = keyboardType, imeAction = imeAction),
            keyboardActions = KeyboardActions(onAny = { onImeAction?.invoke() }),
            interactionSource = interactionSource,
        ) { innerTextField ->
            OutlinedTextFieldDefaults.DecorationBox(
                value = value,
                innerTextField = innerTextField,
                enabled = enabled,
                singleLine = singleLine,
                visualTransformation = if (isPassword) PasswordVisualTransformation() else VisualTransformation.None,
                interactionSource = interactionSource,
                placeholder = { Text(label, color = colors.textSecondary, fontSize = 14.sp) },
                trailingIcon = trailingIcon,
                colors = fieldColors,
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
                container = {
                    OutlinedTextFieldDefaults.Container(
                        enabled = enabled,
                        isError = false,
                        interactionSource = interactionSource,
                        colors = fieldColors,
                        shape = AdminControlShape,
                    )
                },
            )
        }
        if (supportingText != null) {
            Spacer(Modifier.height(4.dp))
            Text(supportingText, color = colors.textSecondary, fontSize = 12.sp, modifier = Modifier.padding(start = 4.dp))
        }
    }
}

/** Segmented picker (2–3 options) — 40dp, accent fill on the selected cell. */
data class AdminSegmentedOption<T>(val value: T, val label: String, val icon: ImageVector? = null)

@Composable
fun <T> AdminSegmentedPicker(
    options: List<AdminSegmentedOption<T>>,
    selected: T,
    onSelect: (T) -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = AppColors
    val interactionSource = remember { MutableInteractionSource() }
    Row(modifier = modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { option ->
            val isSelected = option.value == selected
            val bg by animateColorAsState(if (isSelected) colors.hero else colors.cardAlt, label = "segmentBg")
            val border by animateColorAsState(if (isSelected) colors.hero else colors.border.copy(alpha = 0.6f), label = "segmentBorder")
            val fg by animateColorAsState(if (isSelected) colors.onHero else colors.textSecondary, label = "segmentFg")
            Box(
                modifier = Modifier
                    .weight(1f)
                    .height(40.dp)
                    .background(bg, AdminControlShape)
                    .border(1.dp, border, AdminControlShape)
                    .clickable(interactionSource = interactionSource, indication = null) { onSelect(option.value) },
                contentAlignment = Alignment.Center,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                    if (option.icon != null) {
                        Icon(option.icon, contentDescription = null, tint = fg, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(6.dp))
                    }
                    Text(
                        option.label,
                        color = fg,
                        fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Medium,
                        fontSize = 13.sp,
                        textAlign = TextAlign.Center,
                    )
                }
            }
        }
    }
}

/** Bordered surface card (16dp radius + hairline border) — the app's standard card frame. */
@Composable
fun AdminCard(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    val colors = AppColors
    val shape = RoundedCornerShape(16.dp)
    Box(
        modifier = modifier
            .background(colors.card, shape)
            .border(1.dp, colors.border, shape),
    ) { content() }
}
