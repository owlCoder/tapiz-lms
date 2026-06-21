package rs.tapizlms.app.data.repository

import rs.tapizlms.app.core.Outcome

/**
 * Collapses a successful `Outcome<T>` to `Outcome<Unit>` while preserving any
 * failure. Used by repository mutations whose response body (a message) the
 * caller doesn't need — only success/failure.
 */
internal fun <T> Outcome<T>.toUnit(): Outcome<Unit> = when (this) {
    is Outcome.Success -> Outcome.Success(Unit)
    is Outcome.Failure -> this
}
