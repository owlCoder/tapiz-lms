package rs.tapizlabs.lms.data.remote

import kotlinx.coroutines.runBlocking
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.Authenticator
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.Route
import rs.tapizlabs.lms.BuildConfig
import rs.tapizlabs.lms.data.local.TokenStore
import rs.tapizlabs.lms.data.model.LoginResponse
import rs.tapizlabs.lms.data.model.RefreshSessionRequest
import javax.inject.Inject
import javax.inject.Singleton

/** Rotates an expired access token once and retries the original request. */
@Singleton
class SessionAuthenticator @Inject constructor(
    private val tokenStore: TokenStore,
    private val json: Json,
) : Authenticator {
    private val refreshLock = Any()
    private val refreshClient = OkHttpClient.Builder().addInterceptor(AndroidClientIdentity).apply {
        if (BuildConfig.LOCAL_TEST_MODE) {
            addInterceptor(rs.tapizlabs.lms.core.LocalTestNetworkGuard())
            followRedirects(false)
            followSslRedirects(false)
        }
    }.build()
    private val jsonMediaType = "application/json".toMediaType()

    override fun authenticate(route: Route?, response: Response): Request? {
        if (responseCount(response) >= 2) return null
        val failedToken = response.request.header("Authorization")?.removePrefix("Bearer ")

        return synchronized(refreshLock) {
            val currentToken = runBlocking { tokenStore.current() }
            if (!currentToken.isNullOrBlank() && currentToken != failedToken) {
                return@synchronized response.request.withBearer(currentToken)
            }

            val refreshToken = runBlocking { tokenStore.currentRefreshToken() } ?: run {
                runBlocking { tokenStore.clear() }
                return@synchronized null
            }
            val refreshRequest = Request.Builder()
                .url(BuildConfig.API_BASE_URL + "auth/refresh")
                .post(json.encodeToString(RefreshSessionRequest(refreshToken)).toRequestBody(jsonMediaType))
                .build()

            refreshClient.newCall(refreshRequest).execute().use { refreshResponse ->
                if (!refreshResponse.isSuccessful) {
                    if (refreshResponse.code == 401 || refreshResponse.code == 403) {
                        runBlocking { tokenStore.clear() }
                    }
                    return@synchronized null
                }
                val body = refreshResponse.body?.string().orEmpty()
                val session = runCatching { json.decodeFromString<LoginResponse>(body) }.getOrNull()
                val access = session?.token
                val rotatedRefresh = session?.refreshToken
                if (access == null) {
                    runBlocking { tokenStore.clear() }
                    return@synchronized null
                }
                runBlocking { tokenStore.save(access, rotatedRefresh ?: refreshToken, session.displayName, session.role) }
                response.request.withBearer(access)
            }
        }
    }

    private fun Request.withBearer(token: String): Request = newBuilder()
        .header("Authorization", "Bearer $token")
        .build()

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
