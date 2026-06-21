package site.tapiz.student.data.model

import kotlinx.serialization.Serializable

@Serializable
data class LoginRequest(
    val email: String,
    val password: String,
)

/**
 * Response of `POST /auth/login` and `POST /auth/refresh`.
 * Mirrors the API's LoginResult DTO — most fields are optional because a 2FA
 * challenge returns no token, only [twoFactorRequired]/[twoFactorMethod].
 */
@Serializable
data class LoginResponse(
    val token: String? = null,
    val refreshToken: String? = null,
    val role: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    val email: String? = null,
    val twoFactorRequired: Boolean = false,
    val twoFactorMethod: String? = null,
) {
    val displayName: String
        get() = listOfNotNull(firstName, lastName).joinToString(" ").ifBlank { email ?: "Student" }
}

@Serializable
data class RefreshSessionRequest(val refreshToken: String)

/** Body for `POST /auth/register`. The API enforces an ac.rs/edu.rs email. */
@Serializable
data class RegisterRequest(
    val firstName: String,
    val lastName: String,
    val email: String,
    val password: String,
    val indexNumber: String,
    val enrollmentYear: String,
    val smer: String,
    val studyProgramId: Int? = null,
    val grupa: Int? = null,
    val universityId: Int? = null,
    val facultyId: Int? = null,
)

@Serializable
data class Verify2faRequest(
    val email: String,
    val code: String,
)

/**
 * Body for `POST /auth/qr/confirm`. The phone (already logged in) approves a
 * web login by sending the token encoded in the desktop QR. The web side then
 * polls `/auth/qr/poll/:token` and receives a fresh desktop JWT.
 */
@Serializable
data class QrConfirmRequest(
    val token: String,
)

/**
 * `GET /auth/student-profile`. The API's StudentProfileDto returns exactly these
 * fields — email, name, group and account creation date. (Index/smer/faculty are
 * NOT part of this endpoint.) Kept tolerant in case the API adds fields later.
 */
@Serializable
data class StudentProfile(
    val email: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    val grupa: Int? = null,
    val createdAt: String? = null,
) {
    val displayName: String
        get() = listOfNotNull(firstName, lastName).joinToString(" ").ifBlank { email ?: "Student" }
}

/** Body for `PATCH /auth/student-profile`. All fields optional (partial update). */
@Serializable
data class UpdateStudentProfileRequest(
    val firstName: String? = null,
    val lastName: String? = null,
    val grupa: Int? = null,
)

/** Body for `POST /auth/change-password` (authenticated student). */
@Serializable
data class ChangePasswordRequest(
    val currentPassword: String,
    val newPassword: String,
)

/**
 * Body for `POST /auth/request-password-reset` (no auth; always neutral 200).
 * The reset itself is completed on the web client (tapiz.site) — the app only
 * triggers the email.
 */
@Serializable
data class RequestPasswordResetRequest(
    val email: String,
)

/** `GET /auth/2fa-status`. */
@Serializable
data class TwoFactorStatus(
    val enabled: Boolean = false,
    val method: String? = null,        // "email" | "totp"
)

/** Body for `POST /auth/toggle-2fa`. */
@Serializable
data class Toggle2faRequest(
    val enabled: Boolean,
    val method: String? = null,
)

/** `POST /auth/2fa/totp/init` → secret + provisioning URI + recovery codes. */
@Serializable
data class TotpSetup(
    val otpauthUrl: String = "",
    val secret: String = "",
    val recoveryCodes: List<String> = emptyList(),
)

/** Body for `POST /auth/2fa/totp/confirm`. */
@Serializable
data class TotpConfirmRequest(
    val totpCode: String,
)

/** `POST /auth/2fa/totp/confirm` → recovery codes + message. */
@Serializable
data class TotpConfirmResponse(
    val recoveryCodes: List<String> = emptyList(),
    val message: String? = null,
)

/** Body for `POST /auth/deactivate-student-account`. */
@Serializable
data class DeactivateAccountRequest(
    val password: String,
)

@Serializable
data class MessageResponse(val message: String? = null)
