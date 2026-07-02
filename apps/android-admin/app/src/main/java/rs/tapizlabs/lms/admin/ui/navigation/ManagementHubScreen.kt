package rs.tapizlabs.lms.admin.ui.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Article
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.History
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
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

private data class HubItem(
    val label: String,
    val subtitle: String,
    val icon: ImageVector,
    val route: String,
    /** When true the icon chip uses the sparing magenta accent instead of lime. */
    val accented: Boolean = false,
)

private val hubItems = listOf(
    HubItem("Institucije", "Univerziteti, fakulteti, departmani, katedre", Icons.Filled.AccountBalance, "institutions"),
    HubItem("Korisnici", "Asistenti, studenti, menadžeri", Icons.Filled.Group, "users"),
    HubItem("Vesti", "Sistemska obaveštenja", Icons.AutoMirrored.Filled.Article, "news"),
    HubItem("Audit", "Istorija radnji na platformi", Icons.Filled.History, "audit"),
    HubItem("Održavanje", "Status i kontrola sistemskog održavanja", Icons.Filled.Build, "maintenance", accented = true),
)

/** Hub landing screen for the "Upravljanje" bottom-nav tab — lists the remaining admin domains. */
@Composable
fun ManagementHubScreen(onNavigate: (String) -> Unit) {
    AdminGlowBackground {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .padding(horizontal = Spacing.xxl),
            verticalArrangement = Arrangement.spacedBy(Spacing.md),
        ) {
            item {
                Spacer(Modifier.height(Spacing.xxl))
                Text(
                    "Upravljanje",
                    style = MaterialTheme.typography.displayMedium,
                    color = AppColors.textPrimary,
                )
                Spacer(Modifier.height(Spacing.xs))
                Text(
                    "Administracija platforme",
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                )
                Spacer(Modifier.height(Spacing.md))
            }
            items(hubItems, key = { it.route }) { hubItem ->
                HubCard(hubItem, onClick = { onNavigate(hubItem.route) })
            }
            item { Spacer(Modifier.height(Spacing.xxl)) }
        }
    }
}

@Composable
private fun HubCard(item: HubItem, onClick: () -> Unit) {
    val chipTint = if (item.accented) AppColors.accent else AppColors.hero
    val chipContent = if (item.accented) AppColors.textPrimary else AppColors.onHero
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .clickable(onClick = onClick)
            .padding(Spacing.lg),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(chipTint.copy(alpha = if (item.accented) 0.9f else 1f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(item.icon, contentDescription = null, tint = chipContent, modifier = Modifier.size(22.dp))
        }
        Column(modifier = Modifier.padding(start = Spacing.lg).weight(1f)) {
            Text(item.label, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.xs))
            Text(item.subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }
        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = AppColors.textSecondary)
    }
}
