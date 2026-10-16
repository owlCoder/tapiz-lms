package rs.tapizlabs.lms.admin.data.remote

import kotlinx.coroutines.runBlocking
import okhttp3.Interceptor
import okhttp3.Response
import rs.tapizlabs.lms.admin.data.local.TokenStore
import javax.inject.Inject

/**
 * Attaches `Authorization: Bearer <jwt>` to every request once the admin is
 * logged in (endpoints like /auth/login simply ignore it), and identifies the
 * client as the Android admin app so sign-in returns a refresh token.
 */
class AuthInterceptor @Inject constructor(
    private val tokenStore: TokenStore,
) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val token = runBlocking { tokenStore.current() }
        val builder = chain.request().newBuilder()
            .header(SessionRefresher.CLIENT_HEADER, SessionRefresher.CLIENT_VALUE)
        // A retry from SessionAuthenticator already carries the renewed token.
        if (!token.isNullOrBlank() && chain.request().header("Authorization") == null) {
            builder.header("Authorization", "Bearer $token")
        }
        return chain.proceed(builder.build())
    }
}
