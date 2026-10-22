package rs.tapizlabs.lms.ui.learning

import android.content.ClipData
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.BuildConfig
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

@Composable
internal fun ShareFlashcardsOverlay(state: LearningState, vm: LearningViewModel) {
    val s = LocalStrings.current
    val copy = s.learning
    val clipboard = LocalClipboard.current
    val toast = LocalToast.current
    val scope = rememberCoroutineScope()
    var confirmRevoke by rememberSaveable(state.openSet?.id, state.sharing) { mutableStateOf(false) }
    LaunchedEffect(state.shareBusy, state.shareLink, state.shareError) {
        if (!state.shareBusy && (state.shareLink == null || state.shareError != null)) confirmRevoke = false
    }
    SheetOverlay(state.sharing, copy.share, icon = Icons.Outlined.Link, onDismiss = vm::closeSharing) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text(state.openSet?.name.orEmpty(), style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
            Text(copy.shareHint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
            state.shareError?.let { ErrorBanner(it) }
            when {
                state.shareLoading -> SkeletonList(1)
                !state.shareLoaded -> GlassGhostButton(s.actionRetry, vm::showSharing, icon = Icons.Outlined.Refresh)
                else -> {
                    val link = state.shareLink
                    val expired = link?.expiresAt?.let { !DateFormat.isFuture(it) } == true
                    if (link != null) {
                        ContentCard {
                            SelectionContainer {
                                Text(link.publicUrl(BuildConfig.WEB_BASE_URL), style = MaterialTheme.typography.bodyMedium,
                                    color = AppColors.textPrimary, modifier = Modifier.testTag("flashcards-share-url"))
                            }
                            MetadataRow(Icons.Outlined.Schedule, when {
                                expired -> copy.linkExpired
                                link.expiresAt != null -> copy.linkExpires(DateFormat.dateTime(link.expiresAt))
                                else -> copy.linkNeverExpires
                            })
                        }
                        if (!expired) GlassButton(copy.copyLink, {
                            scope.launch {
                                clipboard.setClipEntry(ClipEntry(ClipData.newPlainText(copy.share, link.publicUrl(BuildConfig.WEB_BASE_URL))))
                                toast.success(s.securityCopiedToast)
                            }
                        }, enabled = !state.shareBusy, icon = Icons.Outlined.ContentCopy, modifier = Modifier.testTag("flashcards-copy-link"))
                        GlassDangerButton(copy.revokeLink, { confirmRevoke = true }, enabled = !state.shareBusy,
                            icon = Icons.Outlined.LinkOff, modifier = Modifier.testTag("flashcards-revoke-link"))
                    }
                    if (link == null || expired) GlassButton(copy.generateLink, vm::createShareLink,
                        enabled = !state.shareBusy, loading = state.shareBusy, icon = Icons.Outlined.AddLink,
                        modifier = Modifier.testTag("flashcards-create-link"))
                }
            }
        }
    }
    DestructiveConfirmationOverlay(confirmRevoke, copy.revokeTitle, copy.revokeHint, copy.revokeLink,
        loading = state.shareBusy, onConfirm = vm::revokeShareLink, onDismiss = { if (!state.shareBusy) confirmRevoke = false })
}
