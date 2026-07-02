package rs.tapizlabs.lms.admin.data.repository

import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.core.apiCall
import rs.tapizlms.sdk.generated.apis.SystemApi
import rs.tapizlms.sdk.generated.models.MaintenanceStartRequest
import rs.tapizlms.sdk.generated.models.MaintenanceStatus200Response
import javax.inject.Inject
import javax.inject.Singleton

/** Wraps [SystemApi] — platform-wide maintenance mode status/start/stop. */
@Singleton
class MaintenanceRepository @Inject constructor(
    private val api: SystemApi,
) {
    suspend fun status(): Outcome<MaintenanceStatus200Response> = apiCall {
        requireNotNull(api.maintenanceStatus().body()) { "Prazan odgovor sa servera." }
    }

    suspend fun start(durationMinutes: Int): Outcome<MaintenanceStatus200Response> = apiCall {
        requireNotNull(api.maintenanceStart(MaintenanceStartRequest(durationMinutes = durationMinutes)).body()) { "Prazan odgovor sa servera." }
    }

    suspend fun stop(): Outcome<Unit> = apiCall {
        api.maintenanceStop()
    }.toUnit()
}
