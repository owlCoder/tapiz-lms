package rs.tapizlabs.lms

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import rs.tapizlabs.lms.core.LocalTestNetworkGuard
import java.util.concurrent.TimeUnit

/** A separate browser-like local DEMO session, without the app's authenticator/token store. */
internal class LocalDeviceSession private constructor(
    private val http: OkHttpClient, private val access: String, private val refresh: String, val id: String,
) : AutoCloseable {
    fun status(): Int = http.newCall(Request.Builder().url(BuildConfig.API_BASE_URL + "auth/sessions")
        .header("Authorization", "Bearer $access").build()).execute().use { it.code }
    fun historyIds(): Set<Int> = http.newCall(Request.Builder().url(BuildConfig.API_BASE_URL + "auth/sign-ins")
        .header("Authorization", "Bearer $access").build()).execute().use {
        check(it.isSuccessful) { "Local DEMO history HTTP ${it.code}" }
        Json.parseToJsonElement(requireNotNull(it.body).string()).jsonArray.map { row -> row.jsonObject.getValue("id").jsonPrimitive.content.toInt() }.toSet()
    }
    fun refreshStatus(): Int = http.newCall(Request.Builder().url(BuildConfig.API_BASE_URL + "auth/refresh")
        .post(buildJsonObject { put("refreshToken", refresh) }.toString().toRequestBody("application/json".toMediaType())).build())
        .execute().use { it.code }
    override fun close() {
        http.newCall(Request.Builder().url(BuildConfig.API_BASE_URL + "auth/sessions/$id")
            .header("Authorization", "Bearer $access").delete().build()).execute().use {
            // Already-revoked test sessions correctly return 401; active sessions end by exact ID.
            check(it.isSuccessful || it.code == 401) { "Local DEMO device cleanup HTTP ${it.code}" }
        }
    }
    companion object {
        fun open(email: String, firefox: Boolean = false): LocalDeviceSession {
            check(BuildConfig.LOCAL_TEST_MODE && email.endsWith("@demo.tapiz.local"))
            val agent = if (firefox) "Mozilla/5.0 (X11; Linux) Firefox/130.0" else "Mozilla/5.0 (Windows NT 10.0) Chrome/130.0"
            val http = OkHttpClient.Builder().addInterceptor(LocalTestNetworkGuard()).followRedirects(false).followSslRedirects(false)
                .callTimeout(10, TimeUnit.SECONDS).build()
            val login = Request.Builder().url(BuildConfig.API_BASE_URL + "auth/login").header("User-Agent", agent)
                .post(buildJsonObject { put("email", email); put("password", "DemoLozinka123!") }.toString().toRequestBody("application/json".toMediaType())).build()
            val body = http.newCall(login).execute().use {
                check(it.isSuccessful) { "Local DEMO device login HTTP ${it.code}" }
                Json.parseToJsonElement(requireNotNull(it.body).string()).jsonObject
            }
            val access = body.getValue("token").jsonPrimitive.content
            val refresh = body.getValue("refreshToken").jsonPrimitive.content
            val rows = http.newCall(Request.Builder().url(BuildConfig.API_BASE_URL + "auth/sessions").header("Authorization", "Bearer $access").build())
                .execute().use { response ->
                    check(response.isSuccessful) { "Local DEMO session list HTTP ${response.code}" }
                    Json.parseToJsonElement(requireNotNull(response.body).string()).jsonArray
                }
            val id = rows.first { it.jsonObject.getValue("isCurrent").jsonPrimitive.content == "true" }.jsonObject.getValue("id").jsonPrimitive.content
            return LocalDeviceSession(http, access, refresh, id)
        }
    }
}
