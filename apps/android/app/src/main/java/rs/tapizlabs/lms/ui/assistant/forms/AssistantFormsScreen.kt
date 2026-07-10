package rs.tapizlabs.lms.ui.assistant.forms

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
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.EditNote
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
import rs.tapizlabs.lms.data.model.FeatureKeys
import rs.tapizlabs.lms.ui.gating.LocalEntitlements
import rs.tapizlabs.lms.ui.gating.UpsellSheet
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource
import rs.tapizlabs.lms.data.model.FormSummary
import rs.tapizlabs.lms.ui.components.AppTopBar
import rs.tapizlabs.lms.ui.components.CircleIconButton
import rs.tapizlabs.lms.ui.components.DestructiveConfirmationOverlay
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.FrostedTopBar
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.LocalToast
import rs.tapizlabs.lms.ui.components.SegmentTab
import rs.tapizlabs.lms.ui.components.SegmentedTabs
import rs.tapizlabs.lms.ui.components.SkeletonList
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

@Composable
fun AssistantFormsScreen(
    onBack: () -> Unit,
    onOpenForm: (Int, String) -> Unit,
    vm: AssistantFormsViewModel = hiltViewModel(),
) {
    val headerHazeState = remember { HazeState() }
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val strings = LocalStrings.current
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
        androidx.compose.material3.Scaffold(
            containerColor = Color.Transparent,
            contentWindowInsets = androidx.compose.foundation.layout.WindowInsets(0, 0, 0, 0),
            topBar = {
                FrostedTopBar(headerHazeState) {
                Row(
                    modifier = Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 20.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    AppTopBar(onBack = onBack, title = strings.assistantFormsTitle, subtitle = strings.assistantFormsSubtitle, modifier = Modifier.weight(1f))
                    if (formsUnlocked) {
                        CircleIconButton(Icons.Outlined.Add, onClick = vm::openCreate, contentDescription = strings.assistantNewFormTitle)
                    }
                }
                }
            },
        ) { innerPadding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().hazeSource(headerHazeState),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = innerPadding.calculateTopPadding() + 12.dp, bottom = 120.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            state.error?.let { item { ErrorBanner(it) } }

            if (!state.loading && !state.locked) {
                item("tabs") {
                    SegmentedTabs(
                        tabs = listOf(
                            SegmentTab(strings.assistantTabActive, Icons.Outlined.CheckCircle, count = active.size),
                            SegmentTab(strings.assistantTabClosed, Icons.Outlined.Inventory2, count = closed.size),
                        ),
                        selectedIndex = tab,
                        onSelect = { tab = it },
                        modifier = Modifier.animateItem(),
                    )
                }
            }

            when {
                state.loading -> item { SkeletonList(count = 4) }
                shown.isEmpty() -> item("empty") {
                    if (tab == 0) {
                        EmptyState(strings.assistantNoActiveFormsTitle, strings.assistantNoActiveFormsSubtitle, icon = Icons.AutoMirrored.Outlined.Assignment)
                    } else {
                        EmptyState(strings.assistantNoClosedFormsTitle, strings.assistantNoClosedFormsSubtitle, icon = Icons.AutoMirrored.Outlined.Assignment)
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
        title = strings.assistantDeleteFormConfirmTitle,
        message = strings.assistantDeleteFormConfirmMessage,
        confirmText = strings.actionDelete,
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
    val strings = LocalStrings.current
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
                    strings.assistantFormResponsesCountFormat(form.responses),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textMuted,
                )
            }
            CircleIconButton(Icons.Outlined.EditNote, onEdit, contentDescription = strings.actionEdit)
            CircleIconButton(Icons.Outlined.DeleteOutline, onDelete, tint = AppColors.coral, contentDescription = strings.actionDelete)
            Icon(
                Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = null,
                tint = AppColors.textMuted,
                modifier = Modifier.padding(start = 2.dp),
            )
        }
    }
}
