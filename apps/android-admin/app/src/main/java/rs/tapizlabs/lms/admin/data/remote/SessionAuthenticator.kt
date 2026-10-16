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
 * Renews the admin session on a 401 instead of signing out.
 *
 * The access token lives 8 hours; the Android admin app also holds a rotating refresh token
 * (see [AdminAuthApi]). A 401 is retried once with a renewed token. If the server refuses the
 * refresh token the session is cleared and the app returns to login; if the server is just
 * unreachable the session is kept and only this request fails. The response-count guard stops
 * retry loops.
 */
@Singleton
class SessionAuthenticator @Inject constructor(
    private val tokenStore: TokenStore,
    private val refresher: SessionRefresher,
) : Authenticator {
    override fun authenticate(route: Route?, response: Response): Request? {
        if (responseCount(response) >= 2) {
            runBlocking { tokenStore.clear() }
            return null
        }
        val failedToken = response.request.header("Authorization")?.removePrefix("Bearer ")
        return when (val outcome = refresher.refresh(failedToken)) {
            is RefreshOutcome.Renewed -> response.request.newBuilder()
                .header("Authorization", "Bearer ${outcome.accessToken}")
                .build()
            RefreshOutcome.Rejected -> {
                runBlocking { tokenStore.clear() }
                null
            }
            RefreshOutcome.Unavailable -> null
        }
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
