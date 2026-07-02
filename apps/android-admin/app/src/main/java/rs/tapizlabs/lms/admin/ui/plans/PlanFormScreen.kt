package rs.tapizlabs.lms.admin.ui.plans

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Save
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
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
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.toMutableStateList
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.PlanAdminCreateRequest
import rs.tapizlms.sdk.generated.models.PlanAdminList200ResponseInner
import rs.tapizlms.sdk.generated.models.PlanAdminUpdateRequest

private val NAME_REGEX = Regex("^[a-z0-9_]+$")

@Composable
private fun dialogTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border,
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedContainerColor = AppColors.cardAlt,
    unfocusedContainerColor = AppColors.cardAlt,
    focusedTextColor = AppColors.textPrimary,
    unfocusedTextColor = AppColors.textPrimary,
    cursorColor = AppColors.hero,
    errorBorderColor = AppColors.danger,
    errorLabelColor = AppColors.danger,
)

/**
 * Create/update bottom sheet for a plan definition, incl. the feature-key checklist —
 * both flows use [rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet] (unlike Billing,
 * there's no pre-existing push-vs-dialog split here worth preserving, so create and edit
 * share the same overlay presentation for consistency).
 */
@Composable
fun PlanFormDialog(
    visible: Boolean,
    existing: PlanAdminList200ResponseInner?,
    saveError: String?,
    inProgress: Boolean,
    onDismiss: () -> Unit,
    onCreate: (PlanAdminCreateRequest) -> Unit,
    onUpdate: (Int, PlanAdminUpdateRequest) -> Unit,
) {
    var name by rememberSaveable(existing) { mutableStateOf(existing?.name ?: "") }
    var label by rememberSaveable(existing) { mutableStateOf(existing?.label ?: "") }
    var maxSubjects by rememberSaveable(existing) { mutableStateOf(existing?.maxSubjects?.toString() ?: "") }
    var sortOrder by rememberSaveable(existing) { mutableStateOf(existing?.sortOrder?.toString() ?: "0") }
    val selectedFeatures = remember(existing) { (existing?.features ?: emptyList()).toMutableStateList() }

    val nameValid = existing != null || NAME_REGEX.matches(name)

    rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            Text(
                if (existing == null) "Novi plan" else "Izmeni plan",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
            )
            Spacer(Modifier.height(Spacing.md))
            if (existing == null) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Naziv (npr. pro_plus)") },
                    isError = name.isNotBlank() && !nameValid,
                    supportingText = {
                        if (name.isNotBlank() && !nameValid) {
                            Text("Samo mala slova, brojevi i _", color = AppColors.danger)
                        }
                    },
                    shape = RoundedCornerShape(14.dp),
                    colors = dialogTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(Modifier.height(Spacing.sm))
            }
            OutlinedTextField(
                value = label,
                onValueChange = { label = it },
                label = { Text("Prikazni naziv") },
                shape = RoundedCornerShape(14.dp),
                colors = dialogTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(
                value = maxSubjects,
                onValueChange = { maxSubjects = it.filter(Char::isDigit) },
                label = { Text("Maks. predmeta (prazno = neograničeno)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                shape = RoundedCornerShape(14.dp),
                colors = dialogTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(
                value = sortOrder,
                onValueChange = { sortOrder = it.filter(Char::isDigit) },
                label = { Text("Redosled") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                shape = RoundedCornerShape(14.dp),
                colors = dialogTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(Spacing.md))
            Text(
                "Funkcije",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
            )
            Spacer(Modifier.height(Spacing.xs))
            PLAN_FEATURE_KEYS.forEach { key ->
                val checked = selectedFeatures.contains(key)
                FeatureCheckRow(
                    label = key,
                    checked = checked,
                    onToggle = {
                        if (checked) selectedFeatures.remove(key) else selectedFeatures.add(key)
                    },
                )
            }
            if (saveError != null) {
                Spacer(Modifier.height(Spacing.sm))
                Text(saveError, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
            }
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(
                    onClick = onDismiss,
                    colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                    modifier = Modifier.weight(1f),
                ) { Text("Otkaži") }
                Button(
                    enabled = !inProgress && label.isNotBlank() && nameValid,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = AppColors.hero,
                        contentColor = AppColors.onHero,
                        disabledContainerColor = AppColors.cardAlt,
                        disabledContentColor = AppColors.textSecondary,
                    ),
                    onClick = {
                        if (existing == null) {
                            onCreate(
                                PlanAdminCreateRequest(
                                    name = name,
                                    label = label,
                                    features = selectedFeatures.toList(),
                                    maxSubjects = maxSubjects.toIntOrNull(),
                                    sortOrder = sortOrder.toIntOrNull(),
                                ),
                            )
                        } else {
                            onUpdate(
                                existing.id,
                                PlanAdminUpdateRequest(
                                    label = label,
                                    features = selectedFeatures.toList(),
                                    maxSubjects = maxSubjects.toIntOrNull(),
                                    sortOrder = sortOrder.toIntOrNull(),
                                ),
                            )
                        }
                    },
                ) {
                    if (inProgress) {
                        CircularProgressIndicator(color = AppColors.onHero, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                    } else {
                        Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Sačuvaj", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

/** Custom lime-check feature toggle row (avoids Material's default checkbox colours). */
@Composable
private fun FeatureCheckRow(label: String, checked: Boolean, onToggle: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onToggle)
            .padding(vertical = Spacing.xs),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(Spacing.md),
    ) {
        androidx.compose.foundation.layout.Box(
            modifier = Modifier
                .size(22.dp)
                .clip(RoundedCornerShape(7.dp))
                .background(if (checked) AppColors.hero else Color.Transparent)
                .then(
                    if (checked) Modifier
                    else Modifier.border(1.dp, AppColors.border, RoundedCornerShape(7.dp)),
                ),
            contentAlignment = Alignment.Center,
        ) {
            if (checked) {
                Icon(
                    Icons.Filled.Check,
                    contentDescription = null,
                    tint = AppColors.onHero,
                    modifier = Modifier.size(16.dp),
                )
            }
        }
        Text(label, style = MaterialTheme.typography.bodyMedium, color = AppColors.textPrimary, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}
