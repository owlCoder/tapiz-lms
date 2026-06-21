package site.tapiz.student.core

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Process-level channel for inbound deep links. MainActivity parses incoming
 * intents and posts here; the UI observes and reacts (e.g. open the password
 * reset form with a token). Kept tiny and framework-free.
 */
object DeepLinkBus {
    private val _resetToken = MutableStateFlow<String?>(null)
    val resetToken: StateFlow<String?> = _resetToken.asStateFlow()

    /** Post a reset token parsed from a `tapizstudent://reset-password?token=` link. */
    fun postResetToken(token: String) { _resetToken.value = token }

    /** Clear after the UI has consumed it so it doesn't re-trigger. */
    fun consumeResetToken() { _resetToken.value = null }
}
