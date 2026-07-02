package rs.tapizlabs.lms.admin.ui.audit

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.History
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.core.DateFormat
import rs.tapizlabs.lms.admin.ui.components.SkeletonList
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.SheetHeader
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.apis.AuditApi
import rs.tapizlms.sdk.generated.models.AuditGetAll200ResponseDataInner

/** Serbian-friendly labels for the more common audit actions; falls back to the raw enum name. */
private fun actionLabel(action: AuditGetAll200ResponseDataInner.Action): String = when (action) {
    AuditGetAll200ResponseDataInner.Action.login -> "Prijava"
    AuditGetAll200ResponseDataInner.Action.logout -> "Odjava"
    AuditGetAll200ResponseDataInner.Action.password_reset -> "Reset lozinke"
    AuditGetAll200ResponseDataInner.Action.student_activated -> "Student aktiviran"
    AuditGetAll200ResponseDataInner.Action.student_deactivated -> "Student deaktiviran"
    AuditGetAll200ResponseDataInner.Action.assistant_activated -> "Asistent aktiviran"
    AuditGetAll200ResponseDataInner.Action.assistant_deactivated -> "Asistent deaktiviran"
    AuditGetAll200ResponseDataInner.Action.license_issued -> "Licenca izdata"
    AuditGetAll200ResponseDataInner.Action.license_activated -> "Licenca aktivirana"
    AuditGetAll200ResponseDataInner.Action.license_revoked -> "Licenca opozvana"
    AuditGetAll200ResponseDataInner.Action.license_deactivated -> "Licenca deaktivirana"
    AuditGetAll200ResponseDataInner.Action.license_reactivated -> "Licenca reaktivirana"
    AuditGetAll200ResponseDataInner.Action.license_extended -> "Licenca produžena"
    AuditGetAll200ResponseDataInner.Action.license_upgraded -> "Licenca nadograđena"
    AuditGetAll200ResponseDataInner.Action.license_expired -> "Licenca istekla"
    AuditGetAll200ResponseDataInner.Action.license_sent -> "Licenca poslata"
    AuditGetAll200ResponseDataInner.Action.university_created -> "Univerzitet kreiran"
    AuditGetAll200ResponseDataInner.Action.university_deleted -> "Univerzitet obrisan"
    AuditGetAll200ResponseDataInner.Action.faculty_created -> "Fakultet kreiran"
    AuditGetAll200ResponseDataInner.Action.faculty_deleted -> "Fakultet obrisan"
    AuditGetAll200ResponseDataInner.Action.manager_created -> "Menadžer kreiran"
    AuditGetAll200ResponseDataInner.Action.manager_deleted -> "Menadžer obrisan"
    AuditGetAll200ResponseDataInner.Action.invoice_created -> "Faktura kreirana"
    AuditGetAll200ResponseDataInner.Action.invoice_paid -> "Faktura plaćena"
    AuditGetAll200ResponseDataInner.Action.invoice_voided -> "Faktura poništena"
    else -> action.value.replace("_", " ").replaceFirstChar { it.uppercase() }
}

@Composable
fun AuditScreen(vm: AuditViewModel = hiltViewModel(), onBack: () -> Unit = {}, onOverlayVisibleChange: (Boolean) -> Unit = {}) {
    val state by vm.uiState.collectAsStateWithLifecycle()

    Column(
        modifier = Modifier
            .fillMaxSize()
            ,
    ) {
        SheetHeader(icon = Icons.Filled.History, title = "Audit log")
        Spacer(Modifier.height(Spacing.lg))

        Row(
            modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
        ) {
            val commonFilters = listOf(
                null,
                AuditApi.ActionAuditGetAll.login,
                AuditApi.ActionAuditGetAll.license_issued,
                AuditApi.ActionAuditGetAll.license_revoked,
                AuditApi.ActionAuditGetAll.student_activated,
                AuditApi.ActionAuditGetAll.assistant_activated,
                AuditApi.ActionAuditGetAll.manager_created,
            )
            commonFilters.forEach { filter ->
                val selected = state.actionFilter == filter
                val bg by animateColorAsState(if (selected) AppColors.hero else AppColors.card, label = "auditFilterBg")
                val border by animateColorAsState(if (selected) AppColors.hero else AppColors.border, label = "auditFilterBorder")
                val fg by animateColorAsState(if (selected) AppColors.onHero else AppColors.textSecondary, label = "auditFilterFg")
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(999.dp))
                        .background(bg)
                        .border(1.dp, border, RoundedCornerShape(999.dp))
                        .clickable(onClick = { vm.onActionFilterChange(filter) })
                        .padding(horizontal = Spacing.md, vertical = Spacing.sm),
                ) {
                    Text(
                        filter?.value?.replace("_", " ")?.replaceFirstChar { it.uppercase() } ?: "Sve",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = fg,
                    )
                }
            }
        }

        Spacer(Modifier.height(Spacing.md))

        when {
            state.isLoading -> SkeletonList(modifier = Modifier.padding(top = Spacing.sm))
            state.error != null -> Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                Text(state.error.orEmpty(), color = AppColors.danger)
            }
            state.items.isEmpty() -> Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                Text("Nema zapisa.", color = AppColors.textSecondary)
            }
            else -> LazyColumn(
                contentPadding = PaddingValues(bottom = NavBarClearance),
                verticalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                items(state.items, key = { it.id }) { entry -> AuditRow(entry) }
                item {
                    Row(modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                        TextButton(onClick = { if (state.page > 1) vm.load(state.page - 1) }, enabled = state.page > 1) { Text("Prethodna", color = AppColors.hero) }
                        Text("${state.page} / ${state.totalPages}", modifier = Modifier.padding(horizontal = Spacing.sm), color = AppColors.textSecondary)
                        TextButton(onClick = { if (state.page < state.totalPages) vm.load(state.page + 1) }, enabled = state.page < state.totalPages) { Text("Sledeća", color = AppColors.hero) }
                    }
                }
            }
        }
    }
}

@Composable
private fun AuditRow(entry: AuditGetAll200ResponseDataInner) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(16.dp))
            .padding(Spacing.lg),
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(actionLabel(entry.action), style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary)
            Text(DateFormat.dateTime(entry.createdAt), style = MaterialTheme.typography.labelSmall, color = AppColors.textSecondary)
        }
        Spacer(Modifier.height(Spacing.xs))
        Text(
            "Akter #${entry.actorId} (${entry.actorRole})" + (entry.entityType?.let { " · $it${entry.entityId?.let { id -> " #$id" } ?: ""}" } ?: ""),
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )
    }
}
