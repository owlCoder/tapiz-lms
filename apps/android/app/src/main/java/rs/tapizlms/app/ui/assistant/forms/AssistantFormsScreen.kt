package rs.tapizlms.app.ui.assistant.forms

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import rs.tapizlms.app.data.model.FeatureKeys
import rs.tapizlms.app.ui.gating.LocalEntitlements
import rs.tapizlms.app.ui.gating.UpsellSheet
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlms.app.data.model.FormSummary
import rs.tapizlms.app.ui.components.AppTopBar
import rs.tapizlms.app.ui.components.CircleIconButton
import rs.tapizlms.app.ui.components.DestructiveConfirmationOverlay
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.ErrorBanner
import rs.tapizlms.app.ui.components.GlassCard
import rs.tapizlms.app.ui.components.LocalToast
import rs.tapizlms.app.ui.components.SegmentTab
import rs.tapizlms.app.ui.components.SegmentedTabs
import rs.tapizlms.app.ui.components.SkeletonList
import rs.tapizlms.app.ui.components.TopBarScrim
import rs.tapizlms.app.ui.theme.AppColors
import rs.tapizlms.app.ui.theme.Motion

@Composable
fun AssistantFormsScreen(
    onBack: () -> Unit,
    onOpenForm: (Int, String) -> Unit,
    vm: AssistantFormsViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    var pendingDelete by remember { mutableStateOf<FormSummary?>(null) }
    var tab by rememberSaveable { mutableStateOf(0) }
    val formsUnlocked = LocalEntitlements.current.hasFeature(FeatureKeys.FORMS)
    var upsellFeature by rememberSaveable { mutableStateOf<String?>(null) }

    LaunchedEffect(state.message) { state.message?.let { toast.success(it); vm.consumeMessage() } }

    val active = state.forms.filter { it.isActive }
    val closed = state.forms.filterNot { it.isActive }
    val shown = if (tab == 0) active else closed

    // Frost the screen behind the builder / delete confirm — same overlay language as the
    // rest of the assistant surfaces so sheets don't float over sharp content.
    val anySheetOpen = state.sheetOpen || pendingDelete != null
    val backdropBlur by androidx.compose.animation.core.animateDpAsState(
        targetValue = if (anySheetOpen) 14.dp else 0.dp,
        animationSpec = Motion.enterTween(200),
        label = "formsBackdropBlur",
    )

    Box(Modifier.fillMaxSize().blur(backdropBlur)) {
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 132.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            if (!state.loading && !state.locked) {
                item("tabs") {
                    SegmentedTabs(
                        tabs = listOf(
                            SegmentTab("Aktivne", Icons.Outlined.CheckCircle, count = active.size),
                            SegmentTab("Zatvorene", Icons.Outlined.Inventory2, count = closed.size),
                        ),
                        selectedIndex = tab,
                        onSelect = { tab = it },
                        modifier = Modifier.animateItem(),
                    )
                }
            }

            when {
                state.loading -> item { SkeletonList(count = 4) }
                state.locked -> item {
                    EmptyState(
                        "Forme nisu u tvom planu",
                        "Nadogradnja se obavlja na tapiz.site.",
                        icon = Icons.Outlined.Lock,
                    )
                }
                shown.isEmpty() -> item("empty") {
                    if (tab == 0) {
                        EmptyState("Nema aktivnih formi", "Dodaj formu dugmetom u zaglavlju.", icon = Icons.AutoMirrored.Outlined.Assignment)
                    } else {
                        EmptyState("Nema zatvorenih formi", "Zatvorene forme se pojavljuju ovde.", icon = Icons.AutoMirrored.Outlined.Assignment)
                    }
                }
                else -> items(shown, key = { it.id }) { form ->
                    FormCard(
                        form = form,
                        onClick = { onOpenForm(form.id, form.title) },
                        onEdit = if (formsUnlocked) ({ vm.openEdit(form.id) }) else ({ upsellFeature = FeatureKeys.FORMS }),
                        onDelete = { pendingDelete = form },
                        modifier = Modifier.animateItem(),
                    )
                }
            }
        }

        TopBarScrim(Modifier.align(Alignment.TopCenter), hazeState = headerHazeState)
        Row(
            modifier = Modifier.align(Alignment.TopCenter).fillMaxWidth().zIndex(2f).statusBarsPadding().padding(horizontal = 20.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            AppTopBar(onBack = onBack, title = "Forme", subtitle = "Pregled i statistika", modifier = Modifier.weight(1f))
            if (formsUnlocked) {
                CircleIconButton(Icons.Outlined.Add, onClick = vm::openCreate, contentDescription = "Nova forma")
            }
        }
    }

    UpsellSheet(featureKey = upsellFeature, onDismiss = { upsellFeature = null })

    FormBuilderSheet(
        visible = state.sheetOpen,
        editing = state.editingForm,
        loadingDetail = state.editLoading,
        subjects = state.subjects,
        busy = state.busy,
        error = if (state.sheetOpen) state.error else null,
        onDismiss = vm::closeSheet,
        onSave = vm::save,
    )

    DestructiveConfirmationOverlay(
        visible = pendingDelete != null,
        title = "Obriši formu?",
        message = "Ova radnja se ne može opozvati. Svi prikupljeni odgovori se trajno brišu.",
        confirmText = "Obriši",
        onConfirm = { pendingDelete?.let { vm.delete(it.id) }; pendingDelete = null },
        onDismiss = { pendingDelete = null },
    )
}

@Composable
private fun FormCard(
    form: FormSummary,
    onClick: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
    modifier: Modifier = Modifier,
) {
    GlassCard(modifier = modifier.fillMaxWidth(), onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    form.title,
                    style = MaterialTheme.typography.titleMedium,
                    color = AppColors.textPrimary,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    "${form.responses} odgovora",
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
            CircleIconButton(Icons.Outlined.Edit, onEdit, contentDescription = "Izmeni")
            CircleIconButton(Icons.Outlined.Delete, onDelete, contentDescription = "Obriši")
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.padding(start = 2.dp),
            )
        }
    }
}
