package rs.tapizlabs.lms.admin.data.remote

import kotlinx.coroutines.runBlocking
import okhttp3.Authenticator
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.Route
import rs.tapizlabs.lms.admin.data.local.TokenStore
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Placeholder session authenticator: the admin auth contract (login/verify-2fa/
 * TOTP) issues a single bearer token with no refresh endpoint wired up yet
 * (that lands with the real SDK auth integration). For now this only clears a
 * token that a 401 proves is dead, so the app falls back to the login screen
 * instead of retrying forever. No network retry is attempted here.
 *
 * TODO: wire an actual `/auth/refresh` call once the backend contract for the
 * admin app is migrated.
 */
@Singleton
class SessionAuthenticator @Inject constructor(
    private val tokenStore: TokenStore,
) : Authenticator {
    override fun authenticate(route: Route?, response: Response): Request? {
        if (responseCount(response) >= 2) return null
        runBlocking { tokenStore.clear() }
        return null
    }

    private fun responseCount(response: Response): Int {
        var count = 1
        var prior = response.priorResponse
        while (prior != null) {
            count++
            prior = prior.priorResponse
        }
        return count
    }

    // Unused for now but kept so the shape matches the eventual refresh-capable
    // implementation (avoids a second unrelated diff when refresh lands).
    private val unusedRefreshClient = OkHttpClient()
}
