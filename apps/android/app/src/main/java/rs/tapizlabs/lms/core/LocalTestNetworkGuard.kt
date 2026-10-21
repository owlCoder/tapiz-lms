package rs.tapizlabs.lms.core

import okhttp3.Interceptor
import okhttp3.Response
import java.io.IOException

/** A local test build must never reach copied production attachment/service URLs. */
class LocalTestNetworkGuard : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        if (!isLocalTestHost(chain.request().url.host)) {
            throw IOException("Local test builds can connect only to local services.")
        }
        return chain.proceed(chain.request())
    }
}

internal fun isLocalTestHost(host: String) = host in setOf("localhost", "127.0.0.1", "10.0.2.2")
