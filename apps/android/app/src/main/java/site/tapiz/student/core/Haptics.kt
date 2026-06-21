package site.tapiz.student.core

import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View

/** Haptic feedback with equivalents that are available on the app's min SDK. */
fun View.performConfirmationHaptic() {
    performHapticFeedback(
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            HapticFeedbackConstants.CONFIRM
        } else {
            HapticFeedbackConstants.VIRTUAL_KEY
        }
    )
}

fun View.performErrorHaptic() {
    performHapticFeedback(
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            HapticFeedbackConstants.REJECT
        } else {
            HapticFeedbackConstants.LONG_PRESS
        }
    )
}
