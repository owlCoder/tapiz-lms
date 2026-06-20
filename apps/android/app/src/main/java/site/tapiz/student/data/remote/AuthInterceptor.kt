package site.tapiz.student.data.remote

import kotlinx.coroutines.runBlocking
import okhttp3.Interceptor
import okhttp3.Response
import site.tapiz.student.data.local.TokenStore
import javax.inject.Inject

/**
 * Attaches `Authorization: Bearer <jwt>` to every request once the user is
 * logged in. Endpoints like /auth/login and /auth/register simply ignore it.
 */
class AuthInterceptor @Inject constructor(
    private val tokenStore: TokenStore,
) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val token = runBlocking { tokenStore.current() }
        val request = if (token.isNullOrBlank()) {
            chain.request()
        } else {
            chain.request().newBuilder()
                .addHeader("Authorization", "Bearer $token")
                .build()
        }
        return chain.proceed(request)
    }
}
