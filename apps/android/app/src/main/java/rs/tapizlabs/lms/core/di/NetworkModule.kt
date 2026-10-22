package rs.tapizlabs.lms.core.di

import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import kotlinx.serialization.json.Json
import kotlinx.serialization.modules.SerializersModule
import kotlinx.serialization.modules.contextual
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import rs.tapizlabs.lms.BuildConfig
import rs.tapizlabs.lms.data.remote.AssistantApi
import rs.tapizlabs.lms.data.remote.AuthInterceptor
import rs.tapizlabs.lms.data.remote.SessionAuthenticator
import rs.tapizlabs.lms.data.remote.TapizApi
import rs.tapizlms.sdk.generated.apis.AgendaApi
import rs.tapizlms.sdk.generated.apis.ActivityLogApi
import rs.tapizlms.sdk.generated.apis.AttendanceApi
import rs.tapizlms.sdk.generated.apis.AuthApi
import rs.tapizlms.sdk.generated.apis.DocumentsApi
import rs.tapizlms.sdk.generated.apis.FormsApi
import rs.tapizlms.sdk.generated.apis.InstitutionsApi
import rs.tapizlms.sdk.generated.apis.LicenseApi
import rs.tapizlms.sdk.generated.apis.MaterialsApi
import rs.tapizlms.sdk.generated.apis.NewsApi
import rs.tapizlms.sdk.generated.apis.NotificationsApi
import rs.tapizlms.sdk.generated.apis.OfficeHoursApi
import rs.tapizlms.sdk.generated.apis.PlanApi
import rs.tapizlms.sdk.generated.apis.PostsApi
import rs.tapizlms.sdk.generated.apis.ReportsApi
import rs.tapizlms.sdk.generated.apis.ScoresheetApi
import rs.tapizlms.sdk.generated.apis.SessionApi
import rs.tapizlms.sdk.generated.apis.StudentsApi
import rs.tapizlms.sdk.generated.apis.SubjectsApi
import rs.tapizlms.sdk.generated.apis.TodosApi
import rs.tapizlabs.lms.data.remote.ApiDecimalSerializer
import rs.tapizlabs.lms.data.remote.ApiDateTimeSerializer
import java.util.UUID
import rs.tapizlabs.lms.data.remote.ApiUuidSerializer
import java.math.BigDecimal
import java.time.OffsetDateTime
import java.util.concurrent.TimeUnit
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object NetworkModule {
    @Provides @Singleton
    fun provideAgendaApi(retrofit: Retrofit): AgendaApi = retrofit.create(AgendaApi::class.java)


    @Provides
    @Singleton
    fun provideJson(): Json = Json {
        ignoreUnknownKeys = true   // tolerate fields the app doesn't model yet
        coerceInputValues = true
        // Send required nullable fields such as snoozedUntil=null. Optional default-null fields stay omitted.
        explicitNulls = true
        // Registers the generated `@Contextual` fields — without this kotlinx.serialization has no
        // serializer for the wrapped type and encoding/decoding throws at runtime. BigDecimal:
        // scoresheet maxPoints/passThreshold/absenceThreshold. OffsetDateTime: office-hours
        // create/update slot request bodies (startsAt/endsAt).
        serializersModule = SerializersModule {
            contextual(UUID::class, ApiUuidSerializer)
            contextual(BigDecimal::class, ApiDecimalSerializer)
            contextual(OffsetDateTime::class, ApiDateTimeSerializer)
        }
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
            .apply {
                if (BuildConfig.LOCAL_TEST_MODE) {
                    addInterceptor(rs.tapizlabs.lms.core.LocalTestNetworkGuard())
                    followRedirects(false)
                    followSslRedirects(false)
                }
            }
            // Bound every request so a stalled mobile connection fails fast instead of
            // hanging the UI indefinitely. These are per-phase (read timeout resets on
            // each received chunk) so they don't cap a long-but-progressing @Streaming
            // attachment download — hence no global callTimeout, which would abort one.
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .writeTimeout(30, TimeUnit.SECONDS)
            .addInterceptor(rs.tapizlabs.lms.data.remote.AndroidClientIdentity)
            .addInterceptor(authInterceptor)
            .authenticator(sessionAuthenticator)
            .addInterceptor(logging)
            .build()
    }

    @Provides
    @Singleton
    fun provideRetrofit(client: OkHttpClient, json: Json): Retrofit =
        Retrofit.Builder()
            .baseUrl(BuildConfig.API_BASE_URL)
            .client(client)
            .addConverterFactory(rs.tapizlabs.lms.data.remote.ApiQueryConverters)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()

    @Provides
    @Singleton
    fun provideTapizApi(retrofit: Retrofit): TapizApi = retrofit.create(TapizApi::class.java)

    @Provides
    @Singleton
    fun provideAssistantApi(retrofit: Retrofit): AssistantApi = retrofit.create(AssistantApi::class.java)

    // Generated `:sdk-android` client (auth domain) — same Retrofit instance as the rest of the
    // app. NOTE: only the lossless envelope/profile endpoints are wired through this client;
    // login/verify2fa/refresh stay on TapizApi because the generated AuthLogin200Response model
    // flattens the backend's 3-branch loginResultSchema union into one object with several
    // non-nullable fields (role, email, twoFactorMethod, requiresTotpSetup, tempToken) that are
    // only actually present in one branch each — deserializing a 2FA-challenge or
    // TOTP-setup-required login response against it throws (missing required field).
    @Provides
    @Singleton
    fun provideAuthApi(retrofit: Retrofit): AuthApi = retrofit.create(AuthApi::class.java)

    // Generated `:sdk-android` client (RouteContract pilot, news domain) — built on the exact
    // same `Retrofit` instance as `TapizApi`/`AssistantApi`, so it shares auth/baseUrl/OkHttp.
    @Provides
    @Singleton
    fun provideNewsApi(retrofit: Retrofit): NewsApi = retrofit.create(NewsApi::class.java)

    // Generated `:sdk-android` client (RouteContract Phase 2, notification domain) — same Retrofit
    // instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideNotificationsApi(retrofit: Retrofit): NotificationsApi = retrofit.create(NotificationsApi::class.java)

    // Generated `:sdk-android` client (RouteContract Phase 3, plan domain) — same Retrofit
    // instance as the rest of the app, no second HTTP runtime. Replaces TapizApi.planCatalog(),
    // which called the wrong path ("plan/catalog" instead of the canonical "plans/catalog").
    @Provides
    @Singleton
    fun providePlanApi(retrofit: Retrofit): PlanApi = retrofit.create(PlanApi::class.java)

    // Generated `:sdk-android` client (RouteContract Phase 7, officeHours domain — covers both
    // the student routes and the 5 assistant slot-management routes, now also Android-targeted)
    // — same Retrofit instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideOfficeHoursApi(retrofit: Retrofit): OfficeHoursApi = retrofit.create(OfficeHoursApi::class.java)

    // Generated `:sdk-android` client (RouteContract Phase 4, todo domain — assistant-only) —
    // same Retrofit instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideTodosApi(retrofit: Retrofit): TodosApi = retrofit.create(TodosApi::class.java)

    // Generated `:sdk-android` client (RouteContract Phase 10, license domain — licenseCurrent
    // only, the Android-filtered spec excludes the faculty_manager-only licenseActivate
    // operation) — same Retrofit instance as the rest of the app, no second HTTP runtime.
    // Replaces TapizApi.licenseCurrent(), which called the wrong path ("license/current"
    // instead of the canonical "licenses/current").
    @Provides
    @Singleton
    fun provideLicenseApi(retrofit: Retrofit): LicenseApi = retrofit.create(LicenseApi::class.java)

    // Generated `:sdk-android` client (RouteContract Phase 13, session domain — rotate/generate/
    // active/student/list/invalidate; sessionDelete is typescript-only, excluded from the
    // Android-filtered spec) — same Retrofit instance as the rest of the app, no second HTTP
    // runtime. Replaces 5 hand-written AssistantApi methods + 1 TapizApi method (see
    // AssistantAttendanceRepository.kt / StudentRepository.kt).
    @Provides
    @Singleton
    fun provideSessionApi(retrofit: Retrofit): SessionApi = retrofit.create(SessionApi::class.java)

    // Generated `:sdk-android` client (RouteContract Phase 17, post domain — subjectPosts/
    // attachmentUrl only, the Android-filtered spec excludes the 7 typescript-only assistant
    // routes) — same Retrofit instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun providePostsApi(retrofit: Retrofit): PostsApi = retrofit.create(PostsApi::class.java)

    // Generated `:sdk-android` client (RouteContract Phase 18, material domain —
    // materialGetBySubjectGrouped only; materialGetAttachmentDownloadUrl is also Android-
    // targeted but has no current consumer, see MaterialRepository note) — same Retrofit
    // instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideMaterialsApi(retrofit: Retrofit): MaterialsApi = retrofit.create(MaterialsApi::class.java)

    // Generated `:sdk-android` client (report domain, tagged "android" this pass —
    // weekly/monthly attendance reports for the assistant dashboard) — same Retrofit
    // instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideReportsApi(retrofit: Retrofit): ReportsApi = retrofit.create(ReportsApi::class.java)

    // Generated `:sdk-android` client (activity-log domain, "my" route only tagged
    // "android" this pass — the faculty-manager route stays typescript-only since
    // Android is assistant-only).
    @Provides
    @Singleton
    fun provideActivityLogApi(retrofit: Retrofit): ActivityLogApi = retrofit.create(ActivityLogApi::class.java)

    // Generated `:sdk-android` client (student domain, studentList tagged "android"
    // this pass — used only to read the total registered-students count for the
    // dashboard KPI, page/limit=1 mirrors the web's useStudents(1,1).total pattern).
    @Provides
    @Singleton
    fun provideStudentsApi(retrofit: Retrofit): StudentsApi = retrofit.create(StudentsApi::class.java)

    // Generated `:sdk-android` client (RouteContract subject domain — student routes
    // subjectGetEnrolled/subjectGetBrowsable/subjectSelfEnroll plus the assistant-management
    // operations subjectGetMy/subjectGetMyInactive/subjectUpdate/subjectActivate/
    // subjectDeactivate/subjectGetStudents/subjectGetAvailableStudents/subjectUnenrollStudent,
    // wired into AssistantSubjectsRepository. subjectEnrollStudent/subjectEnrollStudentsBulk are
    // also codegen'd but unusable: their body's `studentId`/`studentIds` is a Zod
    // `z.union([number, numeric-string])`, which openapi-generator turns into an empty
    // placeholder class — those two stay on the hand-written AssistantApi) — same Retrofit
    // instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideSubjectsApi(retrofit: Retrofit): SubjectsApi = retrofit.create(SubjectsApi::class.java)

    // Generated `:sdk-android` client (RouteContract attendance domain — scan/my/bySession/
    // manualBulkAdd/delete/stats; attendanceManualAdd is excluded from Android codegen, see
    // attendanceContracts.ts, and stays on the hand-written AssistantApi.markAttendance()) — same
    // Retrofit instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideAttendanceApi(retrofit: Retrofit): AttendanceApi = retrofit.create(AttendanceApi::class.java)

    // Generated `:sdk-android` client (RouteContract forms domain — formListOpenForSubject only;
    // formGetStudentView/formGetMyResponse/formSubmitAuth are excluded from Android codegen, see
    // formContracts.ts, and stay on the hand-written TapizApi) — same Retrofit instance as the
    // rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideFormsApi(retrofit: Retrofit): FormsApi = retrofit.create(FormsApi::class.java)

    // Generated `:sdk-android` client (RouteContract scoresheet domain — student + assistant
    // routes) — same Retrofit instance as the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideScoresheetApi(retrofit: Retrofit): ScoresheetApi = retrofit.create(ScoresheetApi::class.java)

    // Generated `:sdk-android` client (RouteContract institution domain — universities/faculties/
    // studyPrograms, the public registration lookups) — same Retrofit instance as the rest of the
    // app, no second HTTP runtime. Replaces 3 hand-written TapizApi methods (see
    // InstitutionRepository.kt).
    @Provides
    @Singleton
    fun provideInstitutionsApi(retrofit: Retrofit): InstitutionsApi = retrofit.create(InstitutionsApi::class.java)

    // Generated `:sdk-android` client (RouteContract documents domain — tree/delete/folderUpdate/
    // folderDelete; documentUpdate (rename) is excluded from Android codegen, see
    // documentsContracts.ts, and stays on the hand-written TapizApi) — same Retrofit instance as
    // the rest of the app, no second HTTP runtime.
    @Provides
    @Singleton
    fun provideDocumentsApi(retrofit: Retrofit): DocumentsApi = retrofit.create(DocumentsApi::class.java)
    @Provides @Singleton
    fun provideExamsApi(retrofit: Retrofit): rs.tapizlms.sdk.generated.apis.ExamsApi = retrofit.create(rs.tapizlms.sdk.generated.apis.ExamsApi::class.java)
    @Provides @Singleton
    fun provideFlashcardsApi(retrofit: Retrofit): rs.tapizlms.sdk.generated.apis.FlashcardsApi = retrofit.create(rs.tapizlms.sdk.generated.apis.FlashcardsApi::class.java)
    @Provides @Singleton
    fun provideSyllabusApi(retrofit: Retrofit): rs.tapizlms.sdk.generated.apis.SyllabusApi = retrofit.create(rs.tapizlms.sdk.generated.apis.SyllabusApi::class.java)
    @Provides @Singleton
    fun provideTeamsApi(retrofit: Retrofit): rs.tapizlms.sdk.generated.apis.TeamsApi = retrofit.create(rs.tapizlms.sdk.generated.apis.TeamsApi::class.java)
    @Provides @Singleton
    fun provideAcademicCalendarApi(retrofit: Retrofit): rs.tapizlms.sdk.generated.apis.AcademicCalendarApi = retrofit.create(rs.tapizlms.sdk.generated.apis.AcademicCalendarApi::class.java)

    @Provides @Singleton
    fun provideKnowledgeApi(retrofit: Retrofit): rs.tapizlms.sdk.generated.apis.KnowledgeApi = retrofit.create(rs.tapizlms.sdk.generated.apis.KnowledgeApi::class.java)

}
