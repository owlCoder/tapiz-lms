package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Editorial

/** Native composition of the web PageHeader: ink tile, serif heading and quiet supporting copy. */
@Composable
fun EditorialHeader(
    title: String,
    subtitle: String?,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
) {
    GlassCard(modifier.fillMaxWidth(), contentPadding = PaddingValues(20.dp)) {
        Row(
            verticalAlignment = Alignment.Top,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            if (icon != null) {
                Box(
                    Modifier.size(42.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(AppColors.surfaceInverse),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(icon, null, Modifier.size(21.dp), tint = AppColors.textInverse)
                }
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                Text(
                    title,
                    style = MaterialTheme.typography.headlineMedium,
                    fontFamily = Editorial,
                    fontWeight = FontWeight.Normal,
                    color = AppColors.textPrimary,
                )
                if (!subtitle.isNullOrBlank())
                    Text(
                        subtitle,
                        style = MaterialTheme.typography.bodyMedium,
                        color = AppColors.textSecondary,
                    )
            }
        }
    }
}

/** The dashboard keeps the web greeting hierarchy and metadata strip, without a second toolbar. */
@Composable
fun DashboardHero(
    greeting: String,
    name: String,
    date: String,
    modifier: Modifier = Modifier,
    institution: String? = null,
) {
    GlassCard(
        modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        contentPadding = PaddingValues(22.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Box(Modifier.size(width = 18.dp, height = 1.dp).background(AppColors.textMuted))
                Text(date, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
            }
            Text(
                "${greeting.lowercase().replaceFirstChar { it.titlecase() }},\n$name.",
                style = MaterialTheme.typography.headlineLarge,
                fontFamily = Editorial,
                color = AppColors.textPrimary,
            )
            if (!institution.isNullOrBlank()) {
                Box(Modifier.fillMaxWidth().height(1.dp).background(AppColors.stroke))
                Text(
                    institution,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                )
            }
        }
    }
}
