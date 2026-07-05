package rs.tapizlabs.lms.admin.ui.maintenance

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.components.SkeletonBox
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.SheetHeader
import rs.tapizlabs.lms.admin.ui.theme.Spacing

/**
 * Platform-wide maintenance status — read-only. Starting/stopping maintenance
 * mode is deliberately web-app-only (Console); this screen just shows current
 * status and lets the admin refresh it.
 */
@Composable
fun MaintenanceScreen(vm: MaintenanceViewModel = hiltViewModel(), onBack: () -> Unit = {}, onOverlayVisibleChange: (Boolean) -> Unit = {}) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    Column(
        modifier = Modifier
            .wrapContentHeight()
            .verticalScroll(rememberScrollState()),
    ) {
        SheetHeader(
            icon = Icons.Filled.Build,
            title = stringResource(R.string.maintenance_title),
            subtitle = stringResource(R.string.maintenance_subtitle),
        )
        Spacer(Modifier.height(Spacing.lg))

        when {
            state.isLoading -> Column(modifier = Modifier.fillMaxWidth()) {
                SkeletonBox(modifier = Modifier.fillMaxWidth().height(96.dp), cornerRadius = 20.dp)
                Spacer(Modifier.height(Spacing.xl))
                SkeletonBox(modifier = Modifier.fillMaxWidth().height(54.dp), cornerRadius = 14.dp)
            }
            else -> {
                val active = state.isActive
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(if (active) AppColors.danger.copy(alpha = 0.12f) else AppColors.card)
                        .border(1.dp, if (active) AppColors.danger.copy(alpha = 0.4f) else AppColors.border, RoundedCornerShape(20.dp))
                        .padding(Spacing.xl),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(44.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(if (active) AppColors.danger.copy(alpha = 0.2f) else AppColors.hero),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                if (active) Icons.Filled.Build else Icons.Filled.CheckCircle,
                                contentDescription = null,
                                tint = if (active) AppColors.danger else AppColors.onHero,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                        Spacer(Modifier.size(Spacing.lg))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                if (active) stringResource(R.string.maintenance_status_active) else stringResource(R.string.maintenance_status_normal),
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = if (active) AppColors.danger else AppColors.textPrimary,
                            )
                            if (active && state.expiresAt != null) {
                                Spacer(Modifier.height(Spacing.xs))
                                Text(
                                    stringResource(R.string.maintenance_expires_in, state.expiresAt ?: 0),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = AppColors.textSecondary,
                                )
                            }
                        }
                    }
                }

                if (state.error != null) {
                    Spacer(Modifier.height(Spacing.md))
                    Text(state.error.orEmpty(), color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
                }

                Spacer(Modifier.height(Spacing.md))
                Text(
                    stringResource(R.string.maintenance_web_only_notice),
                    style = MaterialTheme.typography.bodySmall,
                    color = AppColors.textSecondary,
                )

                Spacer(Modifier.height(Spacing.xl))
                Button(
                    onClick = vm::load,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().height(54.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.cardAlt, contentColor = AppColors.textPrimary),
                ) {
                    Icon(Icons.Filled.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.size(Spacing.sm))
                    Text(stringResource(R.string.maintenance_refresh_button), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
