package rs.tapizlms.app.ui.assistant.forms

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp


import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.data.model.FormSummary
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.components.ChipTone
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.StatusChip
import rs.tapizlms.app.ui.theme.AppColors

@Composable
fun AssistantFormsScreen(
    onBack: () -> Unit,
    onOpenForm: (Int, String) -> Unit,
    vm: AssistantFormsViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()


    Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 132.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            when {
                state.loading -> item { SkeletonList(count = 4) }
                state.locked -> item {
                    EmptyState(
                        "Forme nisu u tvom planu",
                        "Nadogradnja se obavlja na tapiz.site.",
                        icon = Icons.Outlined.Lock,
                    )
                }
                state.forms.isEmpty() -> item {
                    EmptyState("Nema formi", "Forme koje napraviš na vebu pojaviće se ovde.", icon = Icons.AutoMirrored.Outlined.Assignment)
                }
                else -> items(state.forms, key = { it.id }) { form ->
                    FormCard(form) { onOpenForm(form.id, form.title) }
                }
            }
        }

        TopBarScrim(Modifier.align(Alignment.TopCenter), hazeState = headerHazeState)
        AppTopBar(onBack = onBack, title = "Forme", subtitle = "Pregled i statistika", insetTop = true, modifier = Modifier.padding(horizontal = 20.dp))
    }
}

@Composable
private fun FormCard(form: FormSummary, onClick: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(form.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, maxLines = 1)
                Text(
                    "${form.responses} odgovora",
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
            if (form.isActive) StatusChip("Aktivna", ChipTone.Success) else StatusChip("Zatvorena", ChipTone.Muted)
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.padding(start = 6.dp),
            )
        }
    }
}
