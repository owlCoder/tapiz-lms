package rs.tapizlabs.lms.admin.ui.maintenance

import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.AlertDialog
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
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
fun MaintenanceScreen(vm: MaintenanceViewModel = hiltViewModel()) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var showStartDialog by remember { mutableStateOf(false) }
    var showStopDialog by remember { mutableStateOf(false) }

    AdminGlowBackground {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .padding(horizontal = Spacing.xxl),
        ) {
            Spacer(Modifier.height(Spacing.xxl))
            Text("Održavanje", style = MaterialTheme.typography.displayMedium, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.xl))

            when {
                state.isLoading -> Box(Modifier.fillMaxWidth().padding(Spacing.xxxl), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = AppColors.hero)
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
                                    if (active) "Sistem je u režimu održavanja" else "Sistem radi normalno",
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.Bold,
                                    color = if (active) AppColors.danger else AppColors.textPrimary,
                                )
                                if (active && state.expiresAt != null) {
                                    Spacer(Modifier.height(Spacing.xs))
                                    Text(
                                        "Automatski se zaustavlja za ${state.expiresAt} min",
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
                        ) { Text("Pokreni održavanje", fontWeight = FontWeight.Bold) }
                    } else {
                        Button(
                            onClick = { showStopDialog = true },
                            enabled = !state.actionInProgress,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth().height(54.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
                        ) { Text("Zaustavi održavanje", fontWeight = FontWeight.Bold) }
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
                        Text("Osveži", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }

    if (showStartDialog) {
        var minutes by remember { mutableStateOf("30") }
        AlertDialog(
            containerColor = AppColors.card,
            titleContentColor = AppColors.textPrimary,
            textContentColor = AppColors.textSecondary,
            onDismissRequest = { showStartDialog = false },
            title = { Text("Pokreni održavanje?") },
            text = {
                Column {
                    Text("Platforma će biti nedostupna svim korisnicima dok se održavanje ne zaustavi ili ne istekne vreme.")
                    Spacer(Modifier.height(Spacing.md))
                    OutlinedTextField(
                        value = minutes,
                        onValueChange = { minutes = it.filter(Char::isDigit) },
                        label = { Text("Trajanje (minuti)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        colors = adminTextFieldColors(),
                    )
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    showStartDialog = false
                    vm.start(minutes.toIntOrNull() ?: 30)
                }) { Text("Pokreni", color = AppColors.danger) }
            },
            dismissButton = { TextButton(onClick = { showStartDialog = false }) { Text("Otkaži", color = AppColors.textSecondary) } },
        )
    }

    if (showStopDialog) {
        AlertDialog(
            containerColor = AppColors.card,
            titleContentColor = AppColors.textPrimary,
            textContentColor = AppColors.textSecondary,
            onDismissRequest = { showStopDialog = false },
            title = { Text("Zaustavi održavanje?") },
            text = { Text("Platforma će ponovo postati dostupna svim korisnicima.") },
            confirmButton = {
                TextButton(onClick = { showStopDialog = false; vm.stop() }) { Text("Zaustavi", color = AppColors.hero) }
            },
            dismissButton = { TextButton(onClick = { showStopDialog = false }) { Text("Otkaži", color = AppColors.textSecondary) } },
        )
    }
}
