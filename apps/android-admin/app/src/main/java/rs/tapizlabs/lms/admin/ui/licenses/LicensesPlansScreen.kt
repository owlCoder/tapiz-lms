package rs.tapizlabs.lms.admin.ui.licenses

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.plans.PlanListScreen
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.ScreenHeader
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/**
 * Entry point combining Licence + Planovi behind a dark-fintech segmented switch.
 * Hosts one shared top-bar "+" action (in [ScreenHeader]'s trailing slot) that opens
 * the "create" bottom sheet for whichever segment is currently active, since both
 * child screens dropped their own floating action buttons in favour of this single
 * top-level entry point.
 */
@Composable
fun LicensesPlansScreen() {
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var pendingCreate by rememberSaveable { mutableStateOf(false) }
    var overlayVisible by rememberSaveable { mutableStateOf(false) }
    val segments = listOf(
        stringResource(R.string.licenses_tab_label) to Icons.Filled.Key,
        stringResource(R.string.plans_tab_label) to Icons.Filled.WorkspacePremium,
    )

    BlurredBackdrop(blurred = overlayVisible) {
        Column(modifier = Modifier.fillMaxSize().systemBarsPadding()) {
            Column(modifier = Modifier.padding(horizontal = Spacing.xxl)) {
                ScreenHeader(
                    stringResource(R.string.licenses_plans_title),
                    trailing = {
                        IconButton(onClick = { pendingCreate = true }) {
                            Icon(
                                Icons.Filled.Add,
                                contentDescription = if (tab == 0) stringResource(R.string.licenses_issue_new_title) else stringResource(R.string.plans_new_title),
                                tint = AppColors.accentOnSurface,
                            )
                        }
                    },
                )
                Spacer(Modifier.height(Spacing.lg))
                SegmentedSwitch(titles = segments, selected = tab, onSelect = { tab = it })
                Spacer(Modifier.height(Spacing.md))
            }
            Box(modifier = Modifier.fillMaxSize()) {
                when (tab) {
                    0 -> LicenseListScreen(
                        showIssueSheet = pendingCreate,
                        onIssueSheetHandled = { pendingCreate = false },
                        onOverlayVisibleChange = { overlayVisible = it },
                    )
                    else -> PlanListScreen(
                        showCreateSheet = pendingCreate,
                        onCreateSheetHandled = { pendingCreate = false },
                        onOverlayVisibleChange = { overlayVisible = it },
                    )
                }
            }
        }
    }
}

@Composable
private fun SegmentedSwitch(titles: List<Pair<String, ImageVector>>, selected: Int, onSelect: (Int) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(999.dp))
            .background(AppColors.card)
            .padding(Spacing.xs),
        horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        titles.forEachIndexed { index, (title, icon) ->
            val active = index == selected
            val bg by animateColorAsState(
                if (active) AppColors.hero else androidx.compose.ui.graphics.Color.Transparent,
                label = "segmentBg",
            )
            val fg by animateColorAsState(
                if (active) AppColors.onHero else AppColors.textSecondary,
                label = "segmentFg",
            )
            Row(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(999.dp))
                    .background(bg)
                    .clickable { onSelect(index) }
                    .padding(vertical = Spacing.sm),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(icon, contentDescription = null, tint = fg, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text(
                    title,
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                    color = fg,
                )
            }
        }
    }
}
