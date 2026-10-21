package rs.tapizlabs.lms.core

import android.util.Log
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import retrofit2.HttpException
import rs.tapizlabs.lms.BuildConfig
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import java.io.IOException
import kotlinx.coroutines.CancellationException

/** Lightweight result type so the UI never deals with raw exceptions. */
sealed interface Outcome<out T> {
    data class Success<T>(val data: T) : Outcome<T>
    data class Failure(val message: String, val code: Int? = null, val errorCode: String? = null) : Outcome<Nothing> {
        /**
         * A 403 from a gated endpoint means the plan doesn't include the feature
         * (backend `requireFeature`). Gated read screens should render a lock /
         * upsell instead of an error banner — see `LocalEntitlements`. Authz-only
         * 403s are pre-empted client-side by `hasFeature`, so treating 403 as a
         * lock on those screens is the correct, graceful fallback.
         */
        val isFeatureLocked: Boolean get() = code == 403
    }
}

private val errorJson = Json { ignoreUnknownKeys = true }

/**
 * Runs an API call and maps thrown exceptions to a friendly [Outcome.Failure].
 *
 * The Tapiz API returns structured errors as `{ "code": "INVALID_CREDENTIALS",
 * "message": "…english dev hint…" }`. The `code` is a stable, locale-agnostic
 * key — we map known codes to friendly sr-Latn copy ([friendlyForCode]) so the
 * UI never shows the raw English dev-hint. Unknown codes (or legacy
 * `{ "error"/"message": "…" }` bodies) fall back to a per-status message so we
 * still never leak server-side prose to the student.
 */
suspend fun <T> apiCall(
    unauthorizedMessage: String? = null,
    block: suspend () -> T,
): Outcome<T> = try {
    Outcome.Success(block())
} catch (e: HttpException) {
    val strings = CurrentStrings.value
    val apiError = extractApiError(e, e.code())
    Outcome.Failure(
        apiError?.message ?: defaultHttpMessage(e.code(), unauthorizedMessage ?: strings.errorSessionExpired),
        e.code(), apiError?.code,
    )
} catch (e: CancellationException) {
    throw e
} catch (e: UploadValidationException) {
    Outcome.Failure(e.message ?: CurrentStrings.value.errorUnexpectedGeneric)
} catch (e: IOException) {
    Outcome.Failure(CurrentStrings.value.errorNoConnection)
} catch (e: Exception) {
    // Unexpected (e.g. a serialization mismatch) — the student sees a generic
    // message, but in debug we surface the real cause so it isn't silent. Guarded
    // so it never affects production output or breaks JVM unit tests (Log is a stub).
    if (BuildConfig.DEBUG) runCatching { Log.w("apiCall", "Unexpected error", e) }
    Outcome.Failure(CurrentStrings.value.errorUnexpectedGeneric)
}

private data class ApiError(val code: String?, val message: String?)

private fun extractApiError(e: HttpException, status: Int): ApiError? = try {
    val raw = e.response()?.errorBody()?.string().orEmpty()
    if (raw.isBlank()) null
    else {
        val obj = errorJson.parseToJsonElement(raw) as? JsonObject
        // Prefer the stable `code` (locale-agnostic) over any prose `message`.
        val code = obj?.get("code")?.jsonPrimitive?.content
        val message = friendlyForCode(code) ?: run {
            // No known code. For 401 (auth/session) NEVER surface server prose —
            // the dev-hint is English ("Invalid or expired token"). Let the caller
            // fall back to the localized unauthorizedMessage instead.
            if (code != null || status == 401) null
            // Otherwise only surface legacy Serbian `error`/`message` bodies.
            else (obj?.get("error") ?: obj?.get("message"))?.jsonPrimitive?.content
        }
        ApiError(code, message)
    }
} catch (_: Exception) {
    null
}

/**
 * Maps known backend `MessageCode`s (see `tapiz-rest-api/src/shared/errorCode.ts`)
 * to friendly Serbian copy for the auth/account flows the student app exercises.
 * Returns `null` for codes we don't translate, so the caller falls back to a
 * generic per-status message instead of the English dev-hint.
 */
private fun friendlyForCode(code: String?): String? {
    val strings = CurrentStrings.value
    return when (code) {
        "EXAM_REGISTRATION_CLOSED" -> strings.learning.closed
        "EXAM_TERM_FULL" -> strings.learning.full
        "EXAM_ELIGIBILITY_NOT_MET" -> strings.learning.ineligible
        "EXAM_TIME_CONFLICT" -> strings.learning.conflict
        "INVALID_FILE_TYPE" -> strings.practical.invalidType
        "UPLOAD_CLOSED", "UPLOAD_NOT_OPEN", "UPLOAD_CLOSED_CANNOT_DELETE" -> strings.practical.unavailable
        "INVALID_CREDENTIALS" -> strings.errorInvalidCredentials
        "USER_NOT_FOUND" -> strings.errorUserNotFound
        "INVALID_OR_EXPIRED_CODE" -> strings.errorInvalidOrExpiredCode
        "INVALID_TOTP_CODE" -> strings.errorInvalidTotpCode
        "SETUP_SESSION_EXPIRED" -> strings.errorSetupSessionExpired
        "EMAIL_ALREADY_IN_USE" -> strings.errorEmailAlreadyInUse
        "INDEX_ALREADY_REGISTERED" -> strings.errorIndexAlreadyRegistered
        "EMAIL_DOMAIN_RESTRICTED" -> strings.errorEmailDomainRestricted
        "PASSWORD_TOO_SHORT" -> strings.errorPasswordTooShort
        "INDEX_RANGE_INVALID" -> strings.errorIndexRangeInvalid
        "GROUP_RANGE_INVALID" -> strings.errorGroupRangeInvalid
        "ENROLLMENT_YEAR_INVALID" -> strings.errorEnrollmentYearInvalid
        "SELECTED_PROGRAM_NOT_FOUND_OR_INACTIVE" -> strings.errorProgramNotFound
        "INVALID_PASSWORD" -> strings.errorInvalidPassword
        "INVALID_TOKEN", "INVALID_TOKEN_FOR_ACCOUNT" -> strings.errorInvalidToken
        "SESSION_EXPIRED", "TOKEN_EXPIRED" -> strings.errorSessionExpired
        "ACCESS_DENIED" -> strings.errorAccessDenied
        "ATTENDANCE_ALREADY_RECORDED" -> strings.errorAttendanceDuplicate
        "NOT_ENROLLED" -> strings.errorNotEnrolled
        "INVALID_QR_CODE" -> strings.errorQrInvalid
        "QR_CODE_EXPIRED" -> strings.errorQrExpired
        else -> null
    }
}

private fun defaultHttpMessage(code: Int, unauthorizedMessage: String): String {
    val strings = CurrentStrings.value
    return when (code) {
        401 -> unauthorizedMessage
        403 -> strings.errorAccessDenied
        404 -> strings.errorNotFoundGeneric
        in 500..599 -> strings.errorServerGeneric
        else -> strings.errorRequestFailedFormat(code)
    }
}
