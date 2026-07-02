package rs.tapizlabs.lms.ui.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import rs.tapizlabs.lms.BuildConfig
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.TapizLogo
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * "O aplikaciji" — direct port of the Boards AboutScreen structure: a
 * transparent Material3 [TopAppBar] (52dp) over the shared gradient canvas, with
 * identity + build-info cards below. The per-version changelog lives on the Play
 * Store listing (and CHANGELOG.md), not in-app.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AboutScreen(onBack: () -> Unit) {
    val strings = LocalStrings.current
    Scaffold(
        containerColor = Color.Transparent,
        topBar = {
            TopAppBar(
                expandedHeight = 52.dp,
                title = {
                    Text(
                        strings.aboutTopBarTitle,
                        style = MaterialTheme.typography.titleLarge.copy(fontSize = 22.sp, lineHeight = 28.sp),
                        fontWeight = FontWeight.SemiBold,
                        color = AppColors.textPrimary,
                    )
                },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(
                            Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = strings.navBackDescription,
                            tint = AppColors.textPrimary,
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
            )
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 8.dp),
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
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(4.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            TapizLogo(size = 48.dp, tile = false)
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
                text = "v${BuildConfig.VERSION_NAME} · RELEASE",
                style = MaterialTheme.typography.labelMedium,
                color = AppColors.primary,
                fontWeight = FontWeight.Bold,
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(AppColors.accentSoft)
                    .padding(horizontal = 12.dp, vertical = 6.dp),
            )
        }
    }
}

@Composable
private fun BuildInfoCard() {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            // Environment derived from the actual build config (no API host shown —
            // we don't advertise endpoints), so an internal-test build pointed at
            // the dev API can't claim Production.
            val production = BuildConfig.API_BASE_URL.startsWith("https://api.tapiz.site")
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
                modifier = Modifier.padding(start = 16.dp),
            )
        }
        if (!last) Box(Modifier.fillMaxWidth().height(1.dp).background(AppColors.stroke.copy(alpha = 0.5f)))
    }
}
