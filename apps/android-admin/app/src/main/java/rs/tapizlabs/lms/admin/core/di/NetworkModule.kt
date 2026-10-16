package rs.tapizlabs.lms.admin.core.di

import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import rs.tapizlabs.lms.admin.BuildConfig
import rs.tapizlabs.lms.admin.data.remote.AdminAuthApi
import rs.tapizlabs.lms.admin.data.remote.AuthInterceptor
import rs.tapizlabs.lms.admin.data.remote.SessionAuthenticator
import rs.tapizlabs.lms.admin.data.remote.SessionRefresher
import rs.tapizlms.sdk.generated.apis.AdminApi
import rs.tapizlms.sdk.generated.apis.AdminUserApi
import rs.tapizlms.sdk.generated.apis.AuditApi
import rs.tapizlms.sdk.generated.apis.AuthApi
import rs.tapizlms.sdk.generated.apis.BillingApi
import rs.tapizlms.sdk.generated.apis.LicenseAdminApi
import rs.tapizlms.sdk.generated.apis.NewsApi
import rs.tapizlms.sdk.generated.apis.PlanAdminApi
import rs.tapizlms.sdk.generated.apis.SystemApi
import java.util.concurrent.TimeUnit
import javax.inject.Named
import javax.inject.Singleton

/**
 * Networking wiring for the admin app. The hand-written [AdminAuthApi] stays hand-written
 * (login/verify-2fa/refresh/admin TOTP setup — union response shapes the generated codegen
 * can't express, same reasoning as `apps/android`'s `TapizApi`). Everything else goes through
 * the generated `:sdk-android` client on this same `Retrofit`/`OkHttpClient` instance — no
 * second HTTP runtime.
 */
@Module
@InstallIn(SingletonComponent::class)
object NetworkModule {

    @Provides
    @Singleton
    fun provideJson(): Json = Json {
        ignoreUnknownKeys = true   // tolerate fields the app doesn't model yet
        coerceInputValues = true
        explicitNulls = false
    }

    @Provides
    @Singleton
    fun provideOkHttp(
        authInterceptor: AuthInterceptor,
        sessionAuthenticator: SessionAuthenticator,
    ): OkHttpClient {
        val logging = HttpLoggingInterceptor().apply {
            level = if (BuildConfig.DEBUG) {
                // Request/response bodies can contain passwords, 2FA codes and
                // tokens. BASIC keeps debugging useful without logging payloads.
                HttpLoggingInterceptor.Level.BASIC
            } else {
                HttpLoggingInterceptor.Level.NONE
            }
            redactHeader("Authorization")
        }
        return OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .writeTimeout(30, TimeUnit.SECONDS)
            .addInterceptor(authInterceptor)
            .authenticator(sessionAuthenticator)
            .addInterceptor(logging)
            .build()
    }

    /** Bare client for `POST /auth/refresh`: no authenticator, so a rejected refresh cannot recurse. */
    @Provides
    @Singleton
    @Named(SessionRefresher.REFRESH_CLIENT)
    fun provideRefreshClient(): OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    @Provides
    @Singleton
    fun provideRetrofit(client: OkHttpClient, json: Json): Retrofit =
        Retrofit.Builder()
            .baseUrl(BuildConfig.API_BASE_URL)
            .client(client)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()

    @Provides
    @Singleton
    fun provideAdminAuthApi(retrofit: Retrofit): AdminAuthApi = retrofit.create(AdminAuthApi::class.java)

    // Generated `:sdk-android` client — only `authGetAdminProfile` is used from here (the
    // Profile screen); login/2FA/TOTP setup stay on the hand-written AdminAuthApi above.
    @Provides
    @Singleton
    fun provideAuthApi(retrofit: Retrofit): AuthApi = retrofit.create(AuthApi::class.java)

    // Generated `:sdk-android` client (billing domain, incl. billingAnalytics — billingPdf stays
    // typescript-only, downloaded via a hand-written OkHttp call instead).
    @Provides
    @Singleton
    fun provideBillingApi(retrofit: Retrofit): BillingApi = retrofit.create(BillingApi::class.java)

    // Generated `:sdk-android` client (admin licenses domain — issue/send/revoke/deactivate/
    // reactivate/extend/upgrade; expire-due stays cron-only, not exposed to any client).
    @Provides
    @Singleton
    fun provideLicenseAdminApi(retrofit: Retrofit): LicenseAdminApi = retrofit.create(LicenseAdminApi::class.java)

    // Generated `:sdk-android` client (admin plan definitions domain).
    @Provides
    @Singleton
    fun providePlanAdminApi(retrofit: Retrofit): PlanAdminApi = retrofit.create(PlanAdminApi::class.java)

    // Generated `:sdk-android` client (admin users domain — managers/assistants/students CRUD,
    // faculty logo, legacy university/faculty reads+writes).
    @Provides
    @Singleton
    fun provideAdminUserApi(retrofit: Retrofit): AdminUserApi = retrofit.create(AdminUserApi::class.java)

    // Generated `:sdk-android` client (adminInstitution domain — universities/faculties/
    // departments/chairs CRUD under /institutions/admin).
    @Provides
    @Singleton
    fun provideAdminInstitutionApi(retrofit: Retrofit): AdminApi = retrofit.create(AdminApi::class.java)

    // Generated `:sdk-android` client (news domain — public list + admin CRUD).
    @Provides
    @Singleton
    fun provideNewsApi(retrofit: Retrofit): NewsApi = retrofit.create(NewsApi::class.java)

    // Generated `:sdk-android` client (audit domain — auditGetAll only, super_admin).
    @Provides
    @Singleton
    fun provideAuditApi(retrofit: Retrofit): AuditApi = retrofit.create(AuditApi::class.java)

    // Generated `:sdk-android` client (system domain — maintenance status/start/stop; health
    // stays typescript-only).
    @Provides
    @Singleton
    fun provideSystemApi(retrofit: Retrofit): SystemApi = retrofit.create(SystemApi::class.java)
}
