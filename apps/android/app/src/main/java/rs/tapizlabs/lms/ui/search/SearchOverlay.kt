package rs.tapizlabs.lms.ui.search

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Search
import rs.tapizlabs.lms.ui.components.SkeletonList
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

/**
 * Command-palette-style search overlay (à la the web CommandPalette): a dimmed
 * scrim over the current screen with a panel that drops in from the top, an
 * inline input, and live suggestions — no separate page/route. Tapping the
 * scrim or the close button dismisses it.
 */
@Composable
fun SearchOverlay(
    visible: Boolean,
    onDismiss: () -> Unit,
    onOpenSubject: (Subject) -> Unit,
    vm: SearchViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    val focusRequester = remember { FocusRequester() }
    val keyboard = LocalSoftwareKeyboardController.current
    val strings = LocalStrings.current

    // Auto-focus the field (and lift the keyboard) when the overlay opens; clear
    // the query when it closes so the next open starts fresh.
    LaunchedEffect(visible) {
        if (visible) {
            focusRequester.requestFocus()
        } else {
            vm.onQueryChange("")
        }
    }

    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(Motion.enterTween(Motion.Normal)),
        exit = fadeOut(Motion.exitTween(Motion.Fast)),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.32f))
                .clickableNoRipple {
                    keyboard?.hide()
                    onDismiss()
                },
        ) {
            AnimatedVisibility(
                visible = visible,
                enter = fadeIn(Motion.enterTween(Motion.Normal)) +
                    slideInVertically(Motion.offsetSpring) { -it / 6 } +
                    scaleIn(Motion.enterTween(Motion.Normal), initialScale = 0.96f),
                exit = fadeOut(Motion.exitTween(Motion.Fast)) +
                    scaleOut(Motion.exitTween(Motion.Fast), targetScale = 0.96f),
            ) {
                // The panel itself swallows clicks so taps inside don't dismiss.
                Column(
                    modifier = Modifier
                        .statusBarsPadding()
                        .padding(horizontal = 14.dp, vertical = 14.dp)
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(AppColors.card)
                        .border(1.dp, AppColors.stroke, RoundedCornerShape(16.dp))
                        .clickableNoRipple { /* consume */ },
                ) {
                    // Input row.
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Outlined.Search, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.size(12.dp))
                        Box(Modifier.weight(1f)) {
                            if (state.query.isEmpty()) {
                                Text(
                                    strings.searchPlaceholder,
                                    style = MaterialTheme.typography.bodyLarge,
                                    color = AppColors.textMuted,
                                )
                            }
                            BasicTextField(
                                value = state.query,
                                onValueChange = vm::onQueryChange,
                                singleLine = true,
                                textStyle = TextStyle(color = AppColors.textPrimary, fontSize = MaterialTheme.typography.bodyLarge.fontSize),
                                cursorBrush = androidx.compose.ui.graphics.SolidColor(AppColors.primary),
                                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                                keyboardActions = KeyboardActions(onSearch = { keyboard?.hide() }),
                                modifier = Modifier.fillMaxWidth().focusRequester(focusRequester),
                            )
                        }
                        Spacer(Modifier.size(8.dp))
                        Box(
                            modifier = Modifier.size(30.dp).clip(CircleShape).background(AppColors.cardSubtle)
                                .clickableNoRipple {
                                    if (state.query.isEmpty()) { keyboard?.hide(); onDismiss() } else vm.onQueryChange("")
                                },
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Outlined.Close, contentDescription = strings.actionClose, tint = AppColors.textMuted, modifier = Modifier.size(16.dp)) }
                    }

                    Box(Modifier.fillMaxWidth().size(1.dp).background(AppColors.stroke))

                    // Results / states.
                    LazyColumn(
                        modifier = Modifier.fillMaxWidth().heightIn(max = 420.dp),
                        contentPadding = PaddingValues(vertical = 8.dp),
                    ) {
                        state.error?.let { message ->
                            item { ErrorBanner(message, Modifier.padding(horizontal = 12.dp, vertical = 8.dp)) }
                        }
                        when {
                            !state.hasQuery -> item {
                                Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                                    Text(strings.searchPromptEmpty, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                                }
                            }
                            state.loading && state.isEmpty -> item {
                                SkeletonList(count = 4, modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp))
                            }
                            state.error != null && state.isEmpty -> Unit
                            state.isEmpty -> item {
                                Box(Modifier.fillMaxWidth().padding(vertical = 24.dp), contentAlignment = Alignment.Center) {
                                    EmptyState(strings.searchNoResultsTitle, strings.searchNoResultsSubtitle)
                                }
                            }
                            else -> {
                                if (state.subjects.isNotEmpty()) {
                                    item { ResultHeader(strings.searchResultsSubjectsHeader) }
                                    items(state.subjects, key = { "s-${it.id}" }) { subject ->
                                        ResultRow(
                                            icon = Icons.AutoMirrored.Outlined.MenuBook,
                                            title = subject.name,
                                            subtitle = listOfNotNull(subject.code.ifBlank { null }, subject.academicYear.ifBlank { null }).joinToString(" · "),
                                            onClick = { keyboard?.hide(); onDismiss(); onOpenSubject(subject) },
                                            modifier = Modifier.animateItem(),
                                        )
                                    }
                                }
                                if (state.materials.isNotEmpty()) {
                                    item { ResultHeader(strings.searchResultsMaterialsHeader) }
                                    items(state.materials, key = { "m-${it.materialId}" }) { hit ->
                                        ResultRow(
                                            icon = Icons.Outlined.Description,
                                            title = hit.title,
                                            subtitle = hit.subtitle,
                                            onClick = { keyboard?.hide(); onDismiss(); onOpenSubject(hit.subject) },
                                            modifier = Modifier.animateItem(),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ResultHeader(text: String) {
    Text(
        text.uppercase(),
        style = MaterialTheme.typography.labelSmall,
        color = AppColors.primary,
        fontWeight = FontWeight.Bold,
        modifier = Modifier.padding(start = 16.dp, top = 10.dp, bottom = 4.dp),
    )
}

@Composable
private fun ResultRow(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    subtitle: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier.fillMaxWidth().clickableNoRipple(onClick).padding(horizontal = 16.dp, vertical = 11.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
            contentAlignment = Alignment.Center,
        ) { Icon(icon, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(19.dp)) }
        Column(Modifier.padding(start = 12.dp).weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1)
            if (!subtitle.isNullOrBlank()) {
                Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, maxLines = 1)
            }
        }
        Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
    }
}
