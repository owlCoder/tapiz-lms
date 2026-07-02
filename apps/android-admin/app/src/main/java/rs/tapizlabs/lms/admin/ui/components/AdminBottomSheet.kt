package rs.tapizlabs.lms.admin.ui.components

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import rs.tapizlabs.lms.admin.ui.theme.AppColors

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
    content: @Composable ColumnScope.() -> Unit,
) {
    // Kept mounted for one extra frame past visible=false so the exit animation can play
    // before the Popup (and its window) is torn down.
    val transitionState = remember { MutableTransitionState(false) }
    transitionState.targetState = visible
    if (transitionState.currentState || transitionState.targetState) {
        Popup(
            onDismissRequest = onDismissRequest,
            properties = PopupProperties(focusable = true, dismissOnBackPress = true, dismissOnClickOutside = false),
        ) {
            BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
                val maxSheetHeight = maxHeight * 0.8f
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
                            .background(Color.Black.copy(alpha = 0.32f))
                            .clickable(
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
                    Column(
                        modifier = modifier
                            .fillMaxWidth()
                            .heightIn(max = maxSheetHeight)
                            .clip(sheetShape)
                            .background(AppColors.card)
                            .border(1.dp, AppColors.border, sheetShape)
                            .imePadding()
                            .navigationBarsPadding()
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
                                    .background(AppColors.border),
                            )
                        }
                        Column(
                            modifier = if (scrollable) {
                                Modifier
                                    .verticalScroll(rememberScrollState())
                                    .padding(horizontal = 20.dp)
                            } else {
                                Modifier
                                    .weight(1f, fill = false)
                                    .padding(horizontal = 20.dp)
                            },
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
