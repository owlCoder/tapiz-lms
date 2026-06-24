package rs.tapizlms.app.ui.gating

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlms.app.data.repository.Entitlements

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
    CompositionLocalProvider(LocalEntitlements provides entitlements, content = content)
}
