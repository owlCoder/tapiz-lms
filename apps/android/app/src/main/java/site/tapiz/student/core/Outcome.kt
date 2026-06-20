package site.tapiz.student.core

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import retrofit2.HttpException
import java.io.IOException

/** Lightweight result type so the UI never deals with raw exceptions. */
sealed interface Outcome<out T> {
    data class Success<T>(val data: T) : Outcome<T>
    data class Failure(val message: String, val code: Int? = null) : Outcome<Nothing>
}

private val errorJson = Json { ignoreUnknownKeys = true }

/**
 * Runs an API call and maps thrown exceptions to a friendly [Outcome.Failure].
 * The Tapiz API returns errors as `{ "error": "..." }` or `{ "message": "..." }`
 * (in Serbian), which we surface verbatim when present.
 */
suspend fun <T> apiCall(block: suspend () -> T): Outcome<T> = try {
    Outcome.Success(block())
} catch (e: HttpException) {
    Outcome.Failure(extractApiError(e) ?: defaultHttpMessage(e.code()), e.code())
} catch (e: IOException) {
    Outcome.Failure("Nema veze sa serverom. Proveri internet konekciju.")
} catch (e: Exception) {
    Outcome.Failure(e.message ?: "Došlo je do greške.")
}

private fun extractApiError(e: HttpException): String? = try {
    val raw = e.response()?.errorBody()?.string().orEmpty()
    if (raw.isBlank()) null
    else {
        val obj = errorJson.parseToJsonElement(raw) as? JsonObject
        (obj?.get("error") ?: obj?.get("message"))?.jsonPrimitive?.content
    }
} catch (_: Exception) {
    null
}

private fun defaultHttpMessage(code: Int): String = when (code) {
    401 -> "Pogrešan email ili lozinka."
    403 -> "Nemate pristup ovom resursu."
    404 -> "Traženi podatak ne postoji."
    in 500..599 -> "Greška na serveru. Pokušajte ponovo."
    else -> "Zahtev nije uspeo ($code)."
}
