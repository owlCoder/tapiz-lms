package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import rs.tapizlabs.lms.admin.ui.theme.AppColors

/**
 * With `usePlatformDefaultWidth = false` a Popup's content measures against the FULL display
 * size, but the popup window itself is clamped by Android to the app's visible frame (it
 * starts below the status bar and cannot extend past the physical screen bottom). The
 * content is therefore taller than the window by exactly the status-bar height, and its
 * bottom edge — where a bottom-aligned sheet's Save button lives — is silently cut off,
 * while scroll state thinks everything fits (scrollMax = 0). This measures how much of the
 * [content]'s bottom is actually outside the window (`boundsInWindow` vs measured size) and
 * exposes it so the sheet can pad itself back into the visible area. Device-independent:
 * whatever the status bar / cutout size, the measured shortfall is exact.
 */
@Composable
private fun PopupVisibleArea(content: @Composable (bottomCut: Dp) -> Unit) {
    val density = LocalDensity.current
    val view = LocalView.current
    var bottomCutPx by remember { mutableIntStateOf(0) }
    Box(
        modifier = Modifier
            .fillMaxSize()
            .onGloballyPositioned { coords ->
                // boundsInWindow() can't detect the overflow — the popup's View is laid out
                // at the full content height, only the *window frame* clips it. The visible
                // display frame is the real screen-clamped rect of this window.
                val frame = android.graphics.Rect()
                view.getWindowVisibleDisplayFrame(frame)
                bottomCutPx = (coords.size.height - frame.height()).coerceAtLeast(0)
            },
    ) {
        content(with(density) { bottomCutPx.toDp() })
    }
}

/**
 * Blurs the wrapped [content] when [blurred] is true — the "backdrop" half of the
 * app's create/edit bottom-sheet pattern. `ModalBottomSheet` renders in its own Android
 * Popup window, so a Compose-side blur effect on the sheet can never read the window
 * behind it; the two sibling apps (`apps/android`'s `SheetOverlay`, `tapiz-boards/android`'s
 * `GlassSheetOverlay`) solve this the other way around — blur the *content*, then draw
 * an opaque, un-blurred sheet on top via [AdminBottomSheet]. Wrap a screen's root content
 * in this whenever it can show an [AdminBottomSheet], keyed on the same visibility state.
 */
@Composable
fun BlurredBackdrop(blurred: Boolean, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val radius by animateDpAsState(
        targetValue = if (blurred) 14.dp else 0.dp,
        animationSpec = tween(200),
        label = "sheetBackdropBlur",
    )
    Box(modifier = modifier.blur(radius)) { content() }
}

/**
 * Shared bottom-sheet shell for the app's overlay-style forms and confirmations — mirrors
 * `tapiz-boards/android`'s `GlassSheetOverlay` shape/sizing/scrim/drag-handle exactly (same
 * 0.8f height cap, same scrim color, same drag handle, same internal scroll+padding baked
 * into the shell so every caller gets it for free instead of each screen re-implementing its
 * own scroll/padding). The one deliberate difference from Boards: this renders inside a
 * [Popup] (its own top-level Android window) so it always draws above `MainScaffold`'s
 * floating `GlassBottomBar` — Boards never needs this since its own bottom nav is unused.
 */
@Composable
fun AdminBottomSheet(
    visible: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    // Almost every caller hosts a short form/confirmation, so the shell scrolls its own
    // content Column by default. The one exception is dispatching an already-scrollable
    // full screen (its own LazyColumn) as sheet content: nesting that LazyColumn inside
    // this shell's verticalScroll Column would violate Compose's same-direction nested
    // scroll rule (crashes at layout time, "vertically scrollable component was measured
    // with an infinity maximum height"). Callers doing that pass scrollable = false, which
    // swaps the shell's own scroll for a bounded (`weight(1f, fill = false)`) content slot
    // instead — still capped by the outer heightIn(max = maxSheetHeight), just without an
    // extra scroll container, so the hosted screen's own LazyColumn gets a real bounded
    // height to measure against and does its own scrolling.
    scrollable: Boolean = true,
    // True when this sheet is hosting a screen that can itself open a nested
    // AdminBottomSheet/AdminConfirmDialog (e.g. ManagementHubScreen hosting
    // InstitutionsScreen, which opens its own "Novi univerzitet" form). A nested
    // sheet renders in its own Popup stacked on top of this one, so this sheet's
    // own drag handle/scrim/border would show through as a second, confusing
    // "half a sheet" behind the real one — fade them out while dimmed so only the
    // top (nested) sheet reads as the active surface, without tearing this one
    // down (its state/scroll position must survive the child closing).
    dimmed: Boolean = false,
    content: @Composable ColumnScope.() -> Unit,
) {
    // Kept mounted for one extra frame past visible=false so the exit animation can play
    // before the Popup (and its window) is torn down.
    val transitionState = remember { MutableTransitionState(false) }
    transitionState.targetState = visible
    val chromeAlpha by animateFloatAsState(if (dimmed) 0f else 1f, tween(150), label = "sheetChromeAlpha")
    if (transitionState.currentState || transitionState.targetState) {
        Popup(
            // usePlatformDefaultWidth = false keeps the window's measure at the real screen
            // size instead of WRAP_CONTENT defaults; PopupVisibleArea then compensates for
            // the window being clamped below the status bar (see its doc).
            onDismissRequest = onDismissRequest,
            properties = PopupProperties(
                focusable = true,
                dismissOnBackPress = true,
                dismissOnClickOutside = false,
                usePlatformDefaultWidth = false,
            ),
        ) {
            PopupVisibleArea { bottomCut ->
            BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
                val maxSheetHeight = (maxHeight - bottomCut) * 0.8f
                val sheetShape = RoundedCornerShape(topStart = 26.dp, topEnd = 26.dp)

                AnimatedVisibility(
                    visibleState = transitionState,
                    enter = fadeIn(tween(200)),
                    exit = fadeOut(tween(150)),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(Color.Black.copy(alpha = 0.32f * chromeAlpha))
                            .clickable(
                                enabled = !dimmed,
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                onClick = onDismissRequest,
                            ),
                    )
                }

                AnimatedVisibility(
                    visibleState = transitionState,
                    enter = slideInVertically(tween(220)) { it } + fadeIn(tween(220)),
                    exit = slideOutVertically(tween(180)) { it } + fadeOut(tween(180)),
                    modifier = Modifier.align(Alignment.BottomCenter).fillMaxWidth(),
                ) {
                    // Boards' exact GlassSheetOverlay structure: the max-height cap lives on
                    // the OUTER column (the one that owns clip/background), and the inner
                    // content Column carries only verticalScroll. A Column measures each
                    // child against the remaining bounded space, so the scroll Column gets a
                    // genuine finite max (= maxSheetHeight - handle) on every device: short
                    // sheets wrap and hug their content (no dead whitespace), tall sheets cap
                    // at 80% and scroll (trailing Save button always reachable).
                    Column(
                        modifier = modifier
                            .fillMaxWidth()
                            // + bottomCut: the sheet's bottom edge sits past the window's
                            // visible frame by exactly bottomCut px (see PopupVisibleArea);
                            // the extra INNER bottom padding lifts the content back into
                            // view while the card background still runs to the very bottom
                            // of the screen — padding it on the outside instead left a
                            // scrim-colored gap under the sheet.
                            .heightIn(max = maxSheetHeight + bottomCut)
                            // Smooths the height jump when the hosted content changes size
                            // (drill-down levels, form/list swaps) instead of snapping.
                            .animateContentSize(tween(220))
                            .clip(sheetShape)
                            .background(AppColors.card)
                            .border(1.dp, AppColors.border.copy(alpha = AppColors.border.alpha * chromeAlpha), sheetShape)
                            .imePadding()
                            .navigationBarsPadding()
                            .padding(bottom = bottomCut)
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                onClick = {}, // consume taps inside the sheet so they don't dismiss it
                            ),
                    ) {
                        Box(modifier = Modifier.fillMaxWidth().padding(top = 12.dp), contentAlignment = Alignment.TopCenter) {
                            Box(
                                modifier = Modifier
                                    .size(width = 36.dp, height = 4.dp)
                                    .clip(RoundedCornerShape(999.dp))
                                    .background(AppColors.border.copy(alpha = AppColors.border.alpha * chromeAlpha)),
                            )
                        }
                        Column(
                            modifier = Modifier
                                .then(if (scrollable) Modifier.verticalScroll(rememberScrollState()) else Modifier)
                                .padding(horizontal = 20.dp)
                                .graphicsLayer { alpha = chromeAlpha },
                        ) {
                            Spacer(Modifier.height(16.dp))
                            content()
                        }
                    }
                }
            }
            }
        }
    }
}

/**
 * Compact centered confirm dialog — for destructive/confirm actions raised *from inside*
 * an already-open [AdminBottomSheet] (e.g. deleting a row in a Management sub-screen sheet).
 * Reusing the full-height [AdminBottomSheet] shell for these stacked a second 0.8f-height
 * sheet (with its own drag handle) directly on top of the first, which read as a broken/
 * duplicated overlay rather than a lightweight confirm. This is content-sized instead
 * (`wrapContentSize`, capped at `heightIn(max = ...)` only as a safety net for long
 * messages), scale+fade animated, and centered — same Popup/scrim mechanism as
 * [AdminBottomSheet] for correct Z-order, but visually a dialog, not a second sheet.
 */
@Composable
fun AdminConfirmDialog(
    visible: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    val transitionState = remember { MutableTransitionState(false) }
    transitionState.targetState = visible
    if (transitionState.currentState || transitionState.targetState) {
        Popup(
            onDismissRequest = onDismissRequest,
            properties = PopupProperties(
                focusable = true,
                dismissOnBackPress = true,
                dismissOnClickOutside = false,
                usePlatformDefaultWidth = false,
            ),
        ) {
            // Same visible-area compensation as AdminBottomSheet — without it the dialog's
            // centering is offset downward by the status-bar height (see PopupVisibleArea).
            PopupVisibleArea { bottomCut ->
            BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
                val maxDialogHeight = (maxHeight - bottomCut) * 0.7f
                val dialogShape = RoundedCornerShape(24.dp)

                AnimatedVisibility(
                    visibleState = transitionState,
                    enter = fadeIn(tween(200)),
                    exit = fadeOut(tween(150)),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(Color.Black.copy(alpha = 0.4f))
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                onClick = onDismissRequest,
                            ),
                    )
                }

                AnimatedVisibility(
                    visibleState = transitionState,
                    enter = fadeIn(tween(200)) + scaleIn(tween(200), initialScale = 0.92f),
                    exit = fadeOut(tween(150)) + scaleOut(tween(150), targetScale = 0.92f),
                    modifier = Modifier.align(Alignment.Center).padding(horizontal = 32.dp).padding(bottom = bottomCut),
                ) {
                    Column(
                        modifier = modifier
                            .wrapContentSize()
                            .heightIn(max = maxDialogHeight)
                            .clip(dialogShape)
                            .background(AppColors.card)
                            .border(1.dp, AppColors.border, dialogShape)
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                onClick = {}, // consume taps inside the dialog so they don't dismiss it
                            )
                            .padding(20.dp),
                        content = content,
                    )
                }
            }
            }
        }
    }
}
