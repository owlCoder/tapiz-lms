package rs.tapizlabs.lms.admin.ui.maintenance

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.PowerSettingsNew
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.components.AdminConfirmDialog
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.components.SkeletonBox
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.SheetHeader
import rs.tapizlabs.lms.admin.ui.theme.Spacing

@Composable
private fun adminTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border,
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedContainerColor = AppColors.card,
    unfocusedContainerColor = AppColors.card,
    focusedTextColor = AppColors.textPrimary,
    unfocusedTextColor = AppColors.textPrimary,
    cursorColor = AppColors.hero,
)

/**
 * Platform-wide maintenance toggle. Starting maintenance takes the whole
 * product down for every user — the "Pokreni održavanje" action sits behind
 * a destructive-styled confirm dialog rather than a stray tap.
 */
@Composable
fun MaintenanceScreen(vm: MaintenanceViewModel = hiltViewModel(), onBack: () -> Unit = {}, onOverlayVisibleChange: (Boolean) -> Unit = {}) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var showStartDialog by remember { mutableStateOf(false) }
    var showStopDialog by remember { mutableStateOf(false) }

    LaunchedEffect(showStartDialog, showStopDialog) {
        onOverlayVisibleChange(showStartDialog || showStopDialog)
    }

    BlurredBackdrop(blurred = showStartDialog || showStopDialog) {
        Column(
            modifier = Modifier
                .wrapContentHeight()
                .verticalScroll(rememberScrollState())
                ,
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
                    Spacer(Modifier.height(Spacing.md))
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

                    Spacer(Modifier.height(Spacing.xl))

                    if (!active) {
                        Button(
                            onClick = { showStartDialog = true },
                            enabled = !state.actionInProgress,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth().height(54.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = AppColors.danger.copy(alpha = 0.16f),
                                contentColor = AppColors.danger,
                            ),
                        ) { Text(stringResource(R.string.maintenance_start_button), fontWeight = FontWeight.Bold) }
                    } else {
                        Button(
                            onClick = { showStopDialog = true },
                            enabled = !state.actionInProgress,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth().height(54.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
                        ) { Text(stringResource(R.string.maintenance_stop_button), fontWeight = FontWeight.Bold) }
                    }

                    Spacer(Modifier.height(Spacing.md))
                    Button(
                        onClick = vm::refresh,
                        enabled = !state.actionInProgress,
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

    if (showStartDialog) {
        var minutes by remember { mutableStateOf("30") }
        val inProgress = state.actionInProgress
        // Stay open with a spinner while the request is in flight, then
        // auto-close once actionInProgress flips back to false (success or
        // failure) instead of closing instantly on tap.
        var actionFired by remember { mutableStateOf(false) }
        LaunchedEffect(inProgress) {
            if (actionFired && !inProgress) showStartDialog = false
        }
        AdminConfirmDialog(visible = showStartDialog, onDismissRequest = { if (!inProgress) showStartDialog = false }) {
            Column(modifier = Modifier.fillMaxWidth()) {
                SheetHeader(
                    icon = Icons.Filled.Build,
                    title = stringResource(R.string.maintenance_start_dialog_title),
                    subtitle = stringResource(R.string.maintenance_start_dialog_message),
                )
                Spacer(Modifier.height(Spacing.md))
                OutlinedTextField(
                    value = minutes,
                    onValueChange = { minutes = it.filter(Char::isDigit) },
                    label = { Text(stringResource(R.string.maintenance_duration_minutes_label)) },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    enabled = !inProgress,
                    shape = RoundedCornerShape(14.dp),
                    colors = adminTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(Modifier.height(Spacing.md))
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                    TextButton(
                        onClick = { showStartDialog = false },
                        enabled = !inProgress,
                        colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                        modifier = Modifier.weight(1f),
                    ) { Text(stringResource(R.string.common_cancel)) }
                    Button(
                        onClick = {
                            if (inProgress) return@Button
                            actionFired = true
                            vm.start(minutes.toIntOrNull() ?: 30)
                        },
                        enabled = !inProgress,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(2f),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = AppColors.danger.copy(alpha = 0.16f),
                            contentColor = AppColors.danger,
                            disabledContainerColor = AppColors.danger.copy(alpha = 0.16f),
                            disabledContentColor = AppColors.danger,
                        ),
                    ) {
                        if (inProgress) {
                            CircularProgressIndicator(color = AppColors.danger, modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                        } else {
                            Icon(Icons.Filled.Build, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text(stringResource(R.string.maintenance_start_confirm), fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }

    if (showStopDialog) {
        val inProgress = state.actionInProgress
        var actionFired by remember { mutableStateOf(false) }
        LaunchedEffect(inProgress) {
            if (actionFired && !inProgress) showStopDialog = false
        }
        AdminConfirmDialog(visible = showStopDialog, onDismissRequest = { if (!inProgress) showStopDialog = false }) {
            Column(modifier = Modifier.fillMaxWidth()) {
                SheetHeader(
                    icon = Icons.Filled.PowerSettingsNew,
                    title = stringResource(R.string.maintenance_stop_dialog_title),
                    subtitle = stringResource(R.string.maintenance_stop_dialog_message),
                )
                Spacer(Modifier.height(Spacing.md))
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                    TextButton(
                        onClick = { showStopDialog = false },
                        enabled = !inProgress,
                        colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                        modifier = Modifier.weight(1f),
                    ) { Text(stringResource(R.string.common_cancel)) }
                    Button(
                        onClick = {
                            if (inProgress) return@Button
                            actionFired = true
                            vm.stop()
                        },
                        enabled = !inProgress,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(2f),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = AppColors.hero,
                            contentColor = AppColors.onHero,
                            disabledContainerColor = AppColors.hero,
                            disabledContentColor = AppColors.onHero,
                        ),
                    ) {
                        if (inProgress) {
                            CircularProgressIndicator(color = AppColors.onHero, modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                        } else {
                            Icon(Icons.Filled.PowerSettingsNew, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text(stringResource(R.string.maintenance_stop_confirm), fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
    }
}
