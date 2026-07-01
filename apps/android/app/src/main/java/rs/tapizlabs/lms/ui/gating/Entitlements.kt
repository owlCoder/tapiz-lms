package rs.tapizlabs.lms.ui.gating

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.data.repository.Entitlements

/**
 * Ambient feature entitlements for the authenticated area. Any screen can call
 * `LocalEntitlements.current.hasFeature(key)` to gate UI, mirroring the web
 * `usePlan().hasFeature`. Defaults to starter so reads outside a provider are
 * safe (locked rather than crashing).
 */
val LocalEntitlements: ProvidableCompositionLocal<Entitlements> =
    compositionLocalOf { Entitlements.STARTER }

/**
 * Resolves entitlements once and provides them to [content]. Placed high in the
 * authenticated tree so every screen shares one resolution. While loading it
 * supplies the starter default (locked), flipping to the real set when ready.
 */
@Composable
fun ProvideEntitlements(
    vm: EntitlementsViewModel = hiltViewModel(),
    content: @Composable () -> Unit,
) {
    val entitlements by vm.entitlements.collectAsStateWithLifecycle()

    // Always force a fresh resolve when this composable first enters composition
    // (covers login, logout→login with the same Activity-scoped VM instance where
    // init{} doesn't re-run but _entitlements still holds the previous session's value).
    LaunchedEffect(Unit) { vm.refresh() }

    // Re-resolve on every subsequent app foreground so a license change on the web
    // reflects within one app-switch. LifecycleResumeEffect fires on ON_RESUME;
    // the very first resume is already covered by LaunchedEffect above so skip it.
    var seenFirstResume by rememberSaveable { mutableStateOf(false) }
    LifecycleResumeEffect(Unit) {
        if (seenFirstResume) vm.refresh() else seenFirstResume = true
        onPauseOrDispose { }
    }

    CompositionLocalProvider(LocalEntitlements provides entitlements, content = content)
}
