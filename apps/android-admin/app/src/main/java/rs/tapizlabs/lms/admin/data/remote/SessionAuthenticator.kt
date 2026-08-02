package rs.tapizlabs.lms.admin.data.remote

import kotlinx.coroutines.runBlocking
import okhttp3.Authenticator
import okhttp3.Request
import okhttp3.Response
import okhttp3.Route
import rs.tapizlabs.lms.admin.data.local.TokenStore
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Fail-closed session authenticator for the current admin auth contract.
 *
 * Admin login/2FA issues an access token only. `/auth/refresh` is currently
 * limited by the backend to `assistant`/`student`, so attempting it here would
 * be an incompatible client contract. A 401 therefore clears the session and
 * lets the app return to login. The response-count guard also prevents retry
 * loops if another authenticator or interceptor is introduced later.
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
}
