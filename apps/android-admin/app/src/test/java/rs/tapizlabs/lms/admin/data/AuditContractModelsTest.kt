package rs.tapizlabs.lms.admin.data

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.decodeFromString
import org.junit.Assert.assertEquals
import org.junit.Test
import rs.tapizlms.sdk.generated.models.AuditGetAll200ResponseDataInner

class AuditContractModelsTest {
    private val json = Json { ignoreUnknownKeys = true; explicitNulls = false }

    @Test
    fun `audit model accepts lifecycle actions added by the current API contract`() {
        val actions = listOf(
            "api_contract_version_created",
            "api_contract_version_updated",
            "api_contract_change_created",
            "api_change_subscription_updated",
            "data_quality_run_started",
            "data_quality_exception_updated",
        )

        actions.forEach { action ->
            val decoded = json.decodeFromString<AuditGetAll200ResponseDataInner>(
                """{"id":1,"actorId":2,"actorRole":"super_admin","facultyId":null,"action":"$action","entityType":null,"entityId":null,"meta":null,"createdAt":"2026-08-09T00:00:00.000Z"}""",
            )

            assertEquals(action, decoded.action.value)
        }
    }
}
