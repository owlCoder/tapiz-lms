package rs.tapizlms.app.ui.gating

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlms.app.ui.components.SheetOverlay
import rs.tapizlms.app.ui.theme.AppColors

/**
 * Upsell shown when a user taps a feature their plan doesn't include. Explains
 * what's locked and that upgrades happen on the web console (this app stays
 * read/light only). Driven by a nullable [featureKey] from the caller's state.
 */
@Composable
fun UpsellSheet(
    featureKey: String?,
    onDismiss: () -> Unit,
) {
    SheetOverlay(
        visible = featureKey != null,
        title = "Nije u tvom planu",
        onDismiss = onDismiss,
        heightFraction = null,
    ) {
        val feature = featureKey?.let { FeatureLabels.label(it) } ?: ""
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Box(
                modifier = Modifier.size(56.dp).clip(RoundedCornerShape(18.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Outlined.Lock, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(28.dp)) }

            Text(
                feature,
                style = MaterialTheme.typography.titleLarge,
                color = AppColors.textPrimary,
                textAlign = TextAlign.Center,
            )
            Text(
                "Ova funkcionalnost je dostupna na višem planu. Nadogradnja se obavlja na " +
                    "tapiz.site — kada se plan aktivira, otključaće se i ovde.",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
                textAlign = TextAlign.Center,
            )
        }
    }
}
