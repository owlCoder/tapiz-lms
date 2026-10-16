package rs.tapizlabs.lms.admin.data.remote

import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import rs.tapizlabs.lms.admin.BuildConfig
import rs.tapizlabs.lms.admin.data.local.TokenStore
import rs.tapizlabs.lms.admin.data.model.AdminLoginResult
import rs.tapizlabs.lms.admin.data.model.AdminRefreshRequest
import java.io.IOException
import javax.inject.Inject
import javax.inject.Named
import javax.inject.Singleton

/** Outcome of one attempt to renew the admin session. */
sealed interface RefreshOutcome {
    /** Retry the rejected request with this access token. */
    data class Renewed(val accessToken: String) : RefreshOutcome
    /** The server refused the refresh token (expired, revoked, replayed): the session is over. */
    data object Rejected : RefreshOutcome
    /** Network or server trouble: keep the session, let this request fail, try again later. */
    data object Unavailable : RefreshOutcome
}

/**
 * Spends the stored refresh token on `POST /auth/refresh` and stores the rotated pair.
 *
 * Runs on [refreshClient], which has no authenticator: a 401 from the refresh call itself must end
 * the session, not recurse back into [SessionAuthenticator]. Calls are serialized so concurrent
 * 401s spend the refresh token once; presenting a spent token again is a replay to the server and
 * revokes the whole session family.
 */
@Singleton
class SessionRefresher @Inject constructor(
    private val tokenStore: TokenStore,
    private val json: Json,
    @Named(REFRESH_CLIENT) private val refreshClient: OkHttpClient,
) {
    private val lock = Any()

    /** [failedToken] is the access token the rejected request carried. */
    fun refresh(failedToken: String?): RefreshOutcome = synchronized(lock) {
        // Another request already renewed the session while this one waited for the lock.
        val current = runBlocking { tokenStore.current() }
        if (current != null && current != failedToken) return RefreshOutcome.Renewed(current)

        val refreshToken = runBlocking { tokenStore.currentRefresh() } ?: return RefreshOutcome.Rejected
        val body = json.encodeToString(AdminRefreshRequest.serializer(), AdminRefreshRequest(refreshToken))
            .toRequestBody("application/json".toMediaType())
        val request = Request.Builder()
            .url(BuildConfig.API_BASE_URL + "auth/refresh")
            .header(CLIENT_HEADER, CLIENT_VALUE)
            .post(body)
            .build()

        val result = try {
            refreshClient.newCall(request).execute().use { response ->
                when {
                    response.code >= 500 -> return RefreshOutcome.Unavailable
                    !response.isSuccessful -> return RefreshOutcome.Rejected
                    else -> json.decodeFromString(AdminLoginResult.serializer(), response.body?.string().orEmpty())
                }
            }
        } catch (_: IOException) {
            return RefreshOutcome.Unavailable
        } catch (_: IllegalArgumentException) {
            return RefreshOutcome.Unavailable
        }

        val access = result.token ?: return RefreshOutcome.Rejected
        val rotated = result.refreshToken ?: return RefreshOutcome.Rejected
        runBlocking { tokenStore.updateTokens(access, rotated) }
        RefreshOutcome.Renewed(access)
    }

    companion object {
        const val REFRESH_CLIENT = "refreshClient"
        const val CLIENT_HEADER = "x-tapiz-client"
        const val CLIENT_VALUE = "android-admin"
    }
}
