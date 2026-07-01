package rs.tapizlabs.lms.core

import android.util.Log
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import retrofit2.HttpException
import rs.tapizlabs.lms.BuildConfig
import java.io.IOException

/** Lightweight result type so the UI never deals with raw exceptions. */
sealed interface Outcome<out T> {
    data class Success<T>(val data: T) : Outcome<T>
    data class Failure(val message: String, val code: Int? = null) : Outcome<Nothing> {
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
    unauthorizedMessage: String = "Sesija je istekla. Prijavi se ponovo.",
    block: suspend () -> T,
): Outcome<T> = try {
    Outcome.Success(block())
} catch (e: HttpException) {
    Outcome.Failure(extractApiError(e, e.code()) ?: defaultHttpMessage(e.code(), unauthorizedMessage), e.code())
} catch (e: IOException) {
    Outcome.Failure("Nema veze sa serverom. Proveri internet konekciju.")
} catch (e: Exception) {
    // Unexpected (e.g. a serialization mismatch) — the student sees a generic
    // message, but in debug we surface the real cause so it isn't silent. Guarded
    // so it never affects production output or breaks JVM unit tests (Log is a stub).
    if (BuildConfig.DEBUG) runCatching { Log.w("apiCall", "Unexpected error", e) }
    Outcome.Failure("Došlo je do neočekivane greške. Pokušaj ponovo.")
}

private fun extractApiError(e: HttpException, status: Int): String? = try {
    val raw = e.response()?.errorBody()?.string().orEmpty()
    if (raw.isBlank()) null
    else {
        val obj = errorJson.parseToJsonElement(raw) as? JsonObject
        // Prefer the stable `code` (locale-agnostic) over any prose `message`.
        val code = obj?.get("code")?.jsonPrimitive?.content
        friendlyForCode(code) ?: run {
            // No known code. For 401 (auth/session) NEVER surface server prose —
            // the dev-hint is English ("Invalid or expired token"). Let the caller
            // fall back to the localized unauthorizedMessage instead.
            if (code != null || status == 401) null
            // Otherwise only surface legacy Serbian `error`/`message` bodies.
            else (obj?.get("error") ?: obj?.get("message"))?.jsonPrimitive?.content
        }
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
private fun friendlyForCode(code: String?): String? = when (code) {
    "INVALID_CREDENTIALS" -> "Pogrešan email ili lozinka."
    "USER_NOT_FOUND" -> "Nalog sa tim podacima ne postoji."
    "INVALID_OR_EXPIRED_CODE" -> "Kod je netačan ili je istekao. Zatraži novi i pokušaj ponovo."
    "INVALID_TOTP_CODE" -> "Kod nije ispravan — proveri da li je vreme na uređaju tačno."
    "SETUP_SESSION_EXPIRED" -> "Sesija je istekla. Pokreni postupak ponovo."
    "EMAIL_ALREADY_IN_USE" -> "Taj email je već u upotrebi."
    "INDEX_ALREADY_REGISTERED" -> "Taj broj indeksa je već registrovan."
    "EMAIL_DOMAIN_RESTRICTED" -> "Koristi svoj fakultetski email da bi se registrovao."
    "PASSWORD_TOO_SHORT" -> "Lozinka mora imati najmanje 8 karaktera."
    "INDEX_RANGE_INVALID" -> "Broj indeksa mora biti između 1 i 300."
    "GROUP_RANGE_INVALID" -> "Broj grupe mora biti između 1 i 100."
    "ENROLLMENT_YEAR_INVALID" -> "Godina upisa je van dozvoljenog opsega."
    "SELECTED_PROGRAM_NOT_FOUND_OR_INACTIVE" -> "Izabrani smer nije pronađen ili nije aktivan."
    "INVALID_PASSWORD" -> "Pogrešna trenutna lozinka."
    "INVALID_TOKEN", "INVALID_TOKEN_FOR_ACCOUNT" -> "Link nije važeći ili je istekao."
    "SESSION_EXPIRED", "TOKEN_EXPIRED" -> "Sesija je istekla. Prijavi se ponovo."
    "ACCESS_DENIED" -> "Nemaš pristup ovom resursu."
    else -> null
}

private fun defaultHttpMessage(code: Int, unauthorizedMessage: String): String = when (code) {
    401 -> unauthorizedMessage
    403 -> "Nemaš pristup ovom resursu."
    404 -> "Traženi podatak ne postoji."
    in 500..599 -> "Greška na serveru. Pokušaj ponovo."
    else -> "Zahtev nije uspeo ($code)."
}
