package rs.tapizlabs.lms.ui.assistant.dashboard

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.EmptyState
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

/**
 * Assistant command-palette search — the assistant twin of the student
 * [SearchOverlay], using the same drop-in panel chrome over a dimmed scrim. It
 * filters the assistant's own [subjects] client-side (no student endpoints, which
 * 403 for assistants), so there's no separate ViewModel or network call.
 */
@Composable
fun AssistantSearchOverlay(
    visible: Boolean,
    subjects: List<Subject>,
    onOpenSubject: (Subject) -> Unit,
    onDismiss: () -> Unit,
) {
    val strings = LocalStrings.current
    val focusRequester = remember { FocusRequester() }
    val keyboard = LocalSoftwareKeyboardController.current
    var query by remember { mutableStateOf("") }

    // Auto-focus + lift the keyboard on open; reset the query on close so the
    // next open starts fresh.
    LaunchedEffect(visible) {
        if (visible) focusRequester.requestFocus() else query = ""
    }

    val results = remember(subjects, query) {
        if (query.isBlank()) emptyList()
        else subjects.filter {
            it.name.contains(query, ignoreCase = true) ||
                it.code.contains(query, ignoreCase = true) ||
                it.smer.contains(query, ignoreCase = true)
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
                Column(
                    modifier = Modifier
                        .statusBarsPadding()
                        .padding(horizontal = 14.dp, vertical = 14.dp)
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(AppColors.card)
                        .border(1.dp, AppColors.stroke, RoundedCornerShape(16.dp))
                        .clickableNoRipple { /* consume taps inside the panel */ },
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Outlined.Search, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.size(12.dp))
                        Box(Modifier.weight(1f)) {
                            if (query.isEmpty()) {
                                Text(
                                    strings.assistantSearchPlaceholder,
                                    style = MaterialTheme.typography.bodyLarge,
                                    color = AppColors.textMuted,
                                )
                            }
                            BasicTextField(
                                value = query,
                                onValueChange = { query = it },
                                singleLine = true,
                                textStyle = TextStyle(color = AppColors.textPrimary, fontSize = MaterialTheme.typography.bodyLarge.fontSize),
                                cursorBrush = SolidColor(AppColors.primary),
                                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                                keyboardActions = KeyboardActions(onSearch = { keyboard?.hide() }),
                                modifier = Modifier.fillMaxWidth().focusRequester(focusRequester),
                            )
                        }
                        Spacer(Modifier.size(8.dp))
                        Box(
                            modifier = Modifier.size(30.dp).clip(CircleShape).background(AppColors.cardSubtle)
                                .clickableNoRipple {
                                    if (query.isEmpty()) { keyboard?.hide(); onDismiss() } else query = ""
                                },
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Outlined.Close, contentDescription = strings.actionClose, tint = AppColors.textMuted, modifier = Modifier.size(16.dp)) }
                    }

                    Box(Modifier.fillMaxWidth().size(1.dp).background(AppColors.stroke))

                    LazyColumn(
                        modifier = Modifier.fillMaxWidth().heightIn(max = 420.dp),
                        contentPadding = PaddingValues(vertical = 8.dp),
                    ) {
                        when {
                            query.isBlank() -> item {
                                Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                                    Text(strings.assistantSearchPrompt, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted)
                                }
                            }
                            results.isEmpty() -> item {
                                Box(Modifier.fillMaxWidth().padding(vertical = 24.dp), contentAlignment = Alignment.Center) {
                                    EmptyState(strings.searchNoResultsTitle, strings.assistantSearchEmptySubtitle)
                                }
                            }
                            else -> items(results, key = { it.id }) { subject ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clickableNoRipple { keyboard?.hide(); onDismiss(); onOpenSubject(subject) }
                                        .padding(horizontal = 16.dp, vertical = 11.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Box(
                                        modifier = Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                                        contentAlignment = Alignment.Center,
                                    ) { Icon(Icons.AutoMirrored.Outlined.MenuBook, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(19.dp)) }
                                    Column(Modifier.padding(start = 12.dp).weight(1f)) {
                                        Text(subject.name, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1)
                                        val sub = listOfNotNull(subject.code.ifBlank { null }, subject.academicYear.ifBlank { null }).joinToString(" · ")
                                        if (sub.isNotBlank()) {
                                            Text(sub, style = MaterialTheme.typography.bodyMedium, color = AppColors.textMuted, maxLines = 1)
                                        }
                                    }
                                    Icon(Icons.AutoMirrored.Outlined.KeyboardArrowRight, contentDescription = null, tint = AppColors.textMuted)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
