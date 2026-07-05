package rs.tapizlabs.lms.admin.ui.plans

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.components.Refreshable
import rs.tapizlabs.lms.admin.ui.components.SkeletonList
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.PlanAdminList200ResponseInner

@Composable
fun PlanListScreen(
    vm: PlanViewModel = hiltViewModel(),
    showCreateSheet: Boolean = false,
    onCreateSheetHandled: () -> Unit = {},
    onOverlayVisibleChange: (Boolean) -> Unit = {},
) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    if (showCreateSheet) {
        vm.startCreate()
        onCreateSheetHandled()
    }

    val sheetVisible = state.showCreate || state.editing != null

    androidx.compose.runtime.LaunchedEffect(sheetVisible) {
        onOverlayVisibleChange(sheetVisible)
    }

    Scaffold(
        containerColor = Color.Transparent,
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            when {
                state.isLoading -> Box(Modifier.fillMaxSize().padding(horizontal = Spacing.xxl, vertical = Spacing.lg).padding(bottom = NavBarClearance)) {
                    SkeletonList()
                }
                state.error != null -> Box(Modifier.fillMaxSize().padding(Spacing.xxl).padding(bottom = NavBarClearance), contentAlignment = Alignment.Center) {
                    Text(state.error.orEmpty(), color = AppColors.danger)
                }
                state.plans.isEmpty() -> Box(Modifier.fillMaxSize().padding(Spacing.xxl).padding(bottom = NavBarClearance), contentAlignment = Alignment.Center) {
                    Text(stringResource(R.string.plans_empty), color = AppColors.textSecondary)
                }
                else -> Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh) {
                    LazyColumn(
                        contentPadding = PaddingValues(horizontal = Spacing.xxl, vertical = Spacing.sm),
                        verticalArrangement = Arrangement.spacedBy(Spacing.md),
                    ) {
                        items(state.plans, key = { it.id }) { plan ->
                            PlanCard(plan = plan, onClick = { vm.startEdit(plan) })
                        }
                        item { Spacer(Modifier.height(NavBarClearance)) }
                    }
                }
            }
        }
    }

    PlanFormDialog(
        visible = sheetVisible,
        existing = state.editing,
        saveError = state.saveError,
        inProgress = state.saveInProgress,
        onDismiss = vm::dismissForm,
        onCreate = vm::create,
        onUpdate = vm::update,
    )
}

@Composable
private fun PlanCard(plan: PlanAdminList200ResponseInner, onClick: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .clickable(onClick = onClick)
            .padding(Spacing.lg),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                plan.label,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.SemiBold,
                color = AppColors.textPrimary,
            )
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(999.dp))
                    .background(AppColors.hero.copy(alpha = 0.15f))
                    .padding(horizontal = Spacing.sm, vertical = Spacing.xs),
            ) {
                Text(
                    stringResource(R.string.plans_sort_order_badge, plan.sortOrder),
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = AppColors.hero,
                )
            }
        }
        Text(
            plan.name,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )
        Spacer(Modifier.height(Spacing.sm))
        Text(
            stringResource(
                R.string.plans_summary_line,
                plan.maxSubjects?.toString() ?: stringResource(R.string.plans_unlimited),
                plan.features.size,
            ),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )
    }
}
