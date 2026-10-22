package rs.tapizlabs.lms.data.remote

import okhttp3.Interceptor
import okhttp3.Response
import rs.tapizlabs.lms.BuildConfig

/** Coarse app identity understood by auth; never a hardware identifier or fingerprint. */
object AndroidClientIdentity : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response = chain.proceed(chain.request().newBuilder()
        .header("x-tapiz-client", chain.request().header("x-tapiz-client") ?: "android")
        .header("User-Agent", "TapizLMS/${BuildConfig.VERSION_NAME} (Android)")
        .build())
}
