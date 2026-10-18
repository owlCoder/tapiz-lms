package rs.tapizlabs.lms.admin.data.model

import kotlinx.serialization.Serializable

@Serializable
data class AdminLoginRequest(
    val email: String,
    val password: String,
)

@Serializable
data class AdminLoginResult(
    val token: String? = null,
    val role: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    val email: String? = null,
    val twoFactorRequired: Boolean? = null,
    val twoFactorMethod: String? = null,
    val challengeToken: String? = null,
    val requiresTotpSetup: Boolean? = null,
    val tempToken: String? = null,
    /** Issued only because every request carries `x-tapiz-client: android-admin`. */
    val refreshToken: String? = null,
)

@Serializable
data class AdminRefreshRequest(
    val refreshToken: String,
)

@Serializable
data class AdminVerify2faRequest(
    val challengeToken: String,
    val email: String,
    val code: String,
)

@Serializable
data class AdminTotpSetupResult(
    val otpauthUrl: String,
    val secret: String,
    val recoveryCodes: List<String>,
)

@Serializable
data class AdminTotpConfirmRequest(
    /** Wire name matches `totpConfirmSchema` on POST /auth/admin/totp/confirm. */
    val totpCode: String,
)

@Serializable
data class AdminTotpConfirmResult(
    val token: String,
    val role: String,
    val firstName: String,
    val lastName: String,
    val recoveryCodes: List<String>,
)
