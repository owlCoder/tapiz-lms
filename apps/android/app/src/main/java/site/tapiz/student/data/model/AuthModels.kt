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
 * challenge returns no token, only [twoFactorRequired]/[tempToken].
 */
@Serializable
data class LoginResponse(
    val token: String? = null,
    val role: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    val email: String? = null,
    val twoFactorRequired: Boolean = false,
    val twoFactorMethod: String? = null,
    val requiresTotpSetup: Boolean = false,
    val tempToken: String? = null,
    val facultyLogoUrl: String? = null,
) {
    val displayName: String
        get() = listOfNotNull(firstName, lastName).joinToString(" ").ifBlank { email ?: "Student" }
}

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

@Serializable
data class MessageResponse(val message: String? = null)
