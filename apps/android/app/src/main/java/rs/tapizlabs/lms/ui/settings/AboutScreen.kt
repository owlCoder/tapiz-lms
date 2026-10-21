package rs.tapizlabs.lms.ui.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.BuildConfig
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.SheetOverlay
import rs.tapizlabs.lms.ui.components.TapizLogo
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * "O aplikaciji" — a bottom-sheet overlay (not a full route/destination) with
 * identity + build-info cards. The per-version changelog lives on the Play
 * Store listing (and CHANGELOG.md), not in-app.
 */
@Composable
fun AboutOverlay(visible: Boolean, onDismiss: () -> Unit) {
    val strings = LocalStrings.current
    SheetOverlay(
        visible = visible,
        title = strings.aboutTopBarTitle,
        onDismiss = onDismiss,
        heightFraction = null,
        icon = Icons.Outlined.Info,
    ) {
        Column(
            modifier = Modifier.weight(1f, fill = false).fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            IdentityCard()

            BuildInfoCard()

            Text(
                text = strings.aboutCopyrightFormat(java.time.Year.now().value),
                style = MaterialTheme.typography.labelSmall,
                color = AppColors.textMuted,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
            )
        }
    }
}

@Composable
private fun IdentityCard() {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), withBorder = true) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(4.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            TapizLogo(size = 48.dp, tile = false, mono = true, glyphColor = AppColors.textPrimary)
            Text(
                text = strings.aboutAppName,
                style = MaterialTheme.typography.titleLarge,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = strings.aboutAppDescription,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textMuted,
                textAlign = TextAlign.Center,
            )
            Text(
                text = "v${BuildConfig.VERSION_NAME} · ${if (BuildConfig.DEBUG) "DEBUG" else "RELEASE"}",
                style = MaterialTheme.typography.labelMedium,
                color = AppColors.primary,
                fontWeight = FontWeight.Bold,
                modifier = Modifier
                    .clip(RoundedCornerShape(4.dp))
                    .background(AppColors.accentSoft)
                    .padding(horizontal = 12.dp, vertical = 6.dp),
            )
        }
    }
}

@Composable
private fun BuildInfoCard() {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth(), withBorder = true) {
        Column {
            // Environment derived from the actual build config (no API host shown —
            // we don't advertise endpoints), so an internal-test build pointed at
            // the dev API can't claim Production.
            val production = BuildConfig.API_BASE_URL.startsWith("https://tapiz-api-prod.vercel.app")
            InfoLine(strings.aboutVersionLabel, "v${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})")
            InfoLine(strings.aboutEnvironmentLabel, if (production) strings.aboutEnvironmentProduction else strings.aboutEnvironmentDevelopment)
            InfoLine(strings.aboutPlatformLabel, strings.aboutPlatformValue)
            InfoLine(strings.aboutAuthorLabel, strings.aboutAuthorValue, last = true)
        }
    }
}

@Composable
private fun InfoLine(label: String, value: String, last: Boolean = false) {
    Column {
        Row(
            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            // Single line, end-aligned; a long dev API host ellipsizes instead of
            // wrapping into the label.
            Text(
                value,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                textAlign = TextAlign.End,
                modifier = Modifier.weight(1f).padding(start = 16.dp),
            )
        }
        if (!last) Box(Modifier.fillMaxWidth().height(1.dp).background(AppColors.stroke.copy(alpha = 0.5f)))
    }
}
