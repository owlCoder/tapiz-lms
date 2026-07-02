package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome

/**
 * Collapses a successful `Outcome<T>` to `Outcome<Unit>` while preserving any
 * failure. Used by repository mutations whose response body (a message) the
 * caller doesn't need — only success/failure.
 */
fun <T> Outcome<T>.toUnit(): Outcome<Unit> = when (this) {
    is Outcome.Success -> Outcome.Success(Unit)
    is Outcome.Failure -> this
}

/**
 * Runs [block] only on success (e.g. cache invalidation after a mutation), then
 * returns the outcome unchanged. Lets a repo mutation stay a one-liner:
 * `apiCall { … }.onSuccess { cache.invalidate(key) }.toUnit()`.
 */
inline fun <T> Outcome<T>.onSuccess(block: (T) -> Unit): Outcome<T> {
    if (this is Outcome.Success) block(data)
    return this
}
