package site.tapiz.student.ui.components

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp

/** AppColors.primary action — solid Tapiz-cyan pill. */
@Composable
fun GlassButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    loading: Boolean = false,
) {
    val shape = RoundedCornerShape(18.dp)
    // On the bright dark-theme cyan, black text reads far better than white.
    val onPrimary = if (AppColors.isDark) Color.Black else Color.White
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(54.dp)
            .pressScale(0.985f)
            .shadow(8.dp, shape, spotColor = AppColors.primary.copy(alpha = 0.24f))
            .clip(shape)
            .alpha(if (enabled && !loading) 1f else 0.55f)
            .background(AppColors.primary)
            .let { if (enabled && !loading) it.clickableNoRipple(onClick) else it },
        contentAlignment = Alignment.Center,
    ) {
        if (loading) {
            CircularProgressIndicator(color = onPrimary, strokeWidth = 2.dp, modifier = Modifier.height(22.dp))
        } else {
            Text(text, color = onPrimary, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
        }
    }
}

/** Secondary action — neutral frosted-glass pill, no colour. */
@Composable
fun GlassGhostButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val shape = RoundedCornerShape(18.dp)
    GlassSurface(modifier = modifier.fillMaxWidth().height(54.dp).clickableNoRipple(onClick), shape = shape) {
        Box(Modifier.fillMaxWidth().height(54.dp), contentAlignment = Alignment.Center) {
            Text(text, color = AppColors.textPrimary, style = MaterialTheme.typography.labelLarge)
        }
    }
}

/** Frosted input field on the light canvas. */
@Composable
fun GlassTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    isPassword: Boolean = false,
    keyboardType: KeyboardType = KeyboardType.Text,
    singleLine: Boolean = true,
) {
    var visible by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(18.dp)

    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label, color = AppColors.textMuted) },
        singleLine = singleLine,
        textStyle = LocalTextStyle.current.copy(color = AppColors.textPrimary),
        visualTransformation = if (isPassword && !visible) PasswordVisualTransformation() else VisualTransformation.None,
        keyboardOptions = KeyboardOptions(keyboardType = if (isPassword) KeyboardType.Password else keyboardType),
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
        shape = shape,
        colors = OutlinedTextFieldDefaults.colors(
            focusedContainerColor = AppColors.cardSubtle,
            unfocusedContainerColor = AppColors.cardSubtle.copy(alpha = 0.82f),
            focusedBorderColor = AppColors.primary,
            unfocusedBorderColor = AppColors.stroke,
            cursorColor = AppColors.primary,
            focusedTextColor = AppColors.textPrimary,
            unfocusedTextColor = AppColors.textPrimary,
        ),
        modifier = modifier.fillMaxWidth(),
    )
}
