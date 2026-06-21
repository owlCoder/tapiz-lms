package site.tapiz.student.ui.settings

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Brightness6
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Password
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import site.tapiz.student.BuildConfig
import site.tapiz.student.data.local.ThemePref
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.SectionHeader
import site.tapiz.student.ui.components.PageHeader
import site.tapiz.student.ui.components.clickableNoRipple
import site.tapiz.student.ui.theme.ThemeViewModel

private val ThemePref.label: String
    get() = when (this) {
        ThemePref.System -> "Auto"
        ThemePref.Light -> "Svetla"
        ThemePref.Dark -> "Tamna"
    }

private val ThemePref.icon: ImageVector
    get() = when (this) {
        ThemePref.System -> Icons.Outlined.Brightness6
        ThemePref.Light -> Icons.Outlined.LightMode
        ThemePref.Dark -> Icons.Outlined.DarkMode
    }

@Composable
fun SettingsScreen(
    onOpenChangelog: () -> Unit,
    onChangePassword: () -> Unit,
    onOpenSecurity: () -> Unit,
    themeVm: ThemeViewModel = hiltViewModel(),
) {
    val theme by themeVm.theme.collectAsState()

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(
            start = 20.dp, end = 20.dp, top = 56.dp, bottom = 120.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        item { PageHeader("Postavke", "Prilagodi aplikaciju svom ritmu") }

        // Appearance / theme
        item { SectionHeader("Izgled", Icons.Outlined.Palette) }
        item {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    ThemePref.entries.forEach { mode ->
                        ThemeOption(
                            mode = mode,
                            selected = theme == mode,
                            modifier = Modifier.weight(1f),
                            onClick = { themeVm.setTheme(mode) },
                        )
                    }
                }
            }
        }

        // Security
        item { SectionHeader("Sigurnost", Icons.Outlined.Lock) }
        item {
            NavRow(
                icon = Icons.Outlined.Password,
                title = "Promena lozinke",
                subtitle = "Ažuriraj lozinku svog naloga",
                onClick = onChangePassword,
            )
        }
        item {
            NavRow(
                icon = Icons.Outlined.Security,
                title = "2FA i nalog",
                subtitle = "Dvofaktorska zaštita i deaktivacija",
                onClick = onOpenSecurity,
            )
        }

        // About
        item { SectionHeader("O aplikaciji", Icons.Outlined.Info) }
        item {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        // App icon: stylised "T" on the brand square, themed contrast.
                        Box(
                            modifier = Modifier.size(50.dp).clip(RoundedCornerShape(14.dp)).background(AppColors.primary),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                "T",
                                style = MaterialTheme.typography.headlineSmall,
                                fontWeight = FontWeight.Bold,
                                color = if (AppColors.isDark) Color.Black else Color.White,
                            )
                        }
                        Column(Modifier.padding(start = 14.dp)) {
                            Text("Tapiz LMS", style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.Bold)
                            Text("Studentska aplikacija", style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                        }
                    }
                    InfoLine("Verzija", "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})")
                    InfoLine("API", "api.tapiz.site")
                }
            }
        }

        // Changelog
        item {
            NavRow(
                icon = Icons.Outlined.History,
                title = "Šta je novo",
                subtitle = "Changelog i istorija verzija",
                onClick = onOpenChangelog,
            )
        }
    }
}

@Composable
private fun ThemeOption(
    mode: ThemePref,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) AppColors.accentSoft else AppColors.cardSubtle)
            .clickableNoRipple(onClick)
            .padding(vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(mode.icon, contentDescription = mode.label, tint = if (selected) AppColors.primary else AppColors.textMuted)
        Spacer(Modifier.height(8.dp))
        Text(
            mode.label,
            style = MaterialTheme.typography.labelLarge,
            color = if (selected) AppColors.primary else AppColors.textPrimary,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
        )
    }
}

@Composable
private fun InfoLine(label: String, value: String) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
        Text(value, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary)
    }
}

@Composable
private fun NavRow(icon: ImageVector, title: String, subtitle: String, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(40.dp).clip(RoundedCornerShape(11.dp)).background(AppColors.accentSoft),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp)) }
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
                Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
            }
            Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
        }
    }
}
