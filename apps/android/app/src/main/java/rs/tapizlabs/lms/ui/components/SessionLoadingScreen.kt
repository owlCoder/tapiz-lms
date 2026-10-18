package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.layout.*
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Same quiet brand/loading hierarchy as web, with one animation instead of a full-screen loop. */
@Composable
fun SessionLoadingScreen(modifier: Modifier = Modifier) {
    GradientBackground(modifier) {
        Column(
            Modifier.fillMaxSize().padding(28.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            TapizLogo(size = 52.dp, tile = false, mono = true, glyphColor = AppColors.textPrimary)
            Spacer(Modifier.height(24.dp))
            Text(
                LocalStrings.current.sessionLoadingTitle,
                style = MaterialTheme.typography.headlineMedium,
                color = AppColors.textPrimary,
            )
            Spacer(Modifier.height(8.dp))
            Text(
                LocalStrings.current.sessionLoadingEyebrow,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
            )
            Spacer(Modifier.height(24.dp))
            CircularProgressIndicator(
                Modifier.size(24.dp),
                color = AppColors.textMuted,
                strokeWidth = 2.dp,
            )
        }
    }
}
