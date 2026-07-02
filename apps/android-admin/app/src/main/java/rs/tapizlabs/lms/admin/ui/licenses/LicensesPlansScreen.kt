package rs.tapizlabs.lms.admin.ui.licenses

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.ui.plans.PlanListScreen
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/** Entry point combining Licence + Planovi behind a dark-fintech segmented switch. */
@Composable
fun LicensesPlansScreen() {
    var tab by rememberSaveable { mutableIntStateOf(0) }
    val titles = listOf("Licence", "Planovi")

    AdminGlowBackground {
        Column(modifier = Modifier.fillMaxSize()) {
            Column(modifier = Modifier.padding(horizontal = Spacing.xxl)) {
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = Spacing.md))
                Text(
                    "Licence i planovi",
                    style = MaterialTheme.typography.displayMedium,
                    color = AppColors.textPrimary,
                )
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = Spacing.lg))
                SegmentedSwitch(titles = titles, selected = tab, onSelect = { tab = it })
                androidx.compose.foundation.layout.Spacer(Modifier.padding(top = Spacing.md))
            }
            Box(modifier = Modifier.fillMaxSize()) {
                when (tab) {
                    0 -> LicenseListScreen()
                    else -> PlanListScreen()
                }
            }
        }
    }
}

@Composable
private fun SegmentedSwitch(titles: List<String>, selected: Int, onSelect: (Int) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(999.dp))
            .background(AppColors.card)
            .padding(Spacing.xs),
        horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        titles.forEachIndexed { index, title ->
            val active = index == selected
            Box(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(999.dp))
                    .background(if (active) AppColors.hero else androidx.compose.ui.graphics.Color.Transparent)
                    .clickable { onSelect(index) }
                    .padding(vertical = Spacing.sm),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    title,
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                    color = if (active) AppColors.onHero else AppColors.textSecondary,
                )
            }
        }
    }
}
