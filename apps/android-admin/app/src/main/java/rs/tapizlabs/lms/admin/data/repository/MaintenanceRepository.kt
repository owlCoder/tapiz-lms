package rs.tapizlabs.lms.admin.data.repository

import retrofit2.HttpException
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.SystemApi
import rs.tapizlms.sdk.generated.models.MaintenanceStatus200Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Wraps [SystemApi] — platform-wide maintenance mode status (read-only here).
 * Starting/stopping maintenance is deliberately web-app-only (Console); this
 * app only ever displays the current status.
 */
@Singleton
class MaintenanceRepository @Inject constructor(
    private val api: SystemApi,
) {
    suspend fun status(): Outcome<MaintenanceStatus200Response> = apiCall {
        val response = api.maintenanceStatus()
        if (!response.isSuccessful) throw HttpException(response)
        requireNotNull(response.body())
    }
}
