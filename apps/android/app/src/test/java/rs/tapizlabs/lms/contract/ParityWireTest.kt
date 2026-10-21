package rs.tapizlabs.lms.contract

import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.JsonNull
import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.core.di.NetworkModule
import rs.tapizlabs.lms.ui.i18n.*
import rs.tapizlms.sdk.generated.models.NotificationSetSnoozeRequest
import rs.tapizlms.sdk.generated.models.MaterialUpdateRequest

class ParityWireTest {
    @Test fun `clearing snooze sends a required explicit null while optional fields stay omitted`() {
        val json = NetworkModule.provideJson()
        val snooze = json.parseToJsonElement(json.encodeToString(NotificationSetSnoozeRequest(null))).jsonObject
        assertEquals(JsonNull, snooze["snoozedUntil"])
        val patch = json.parseToJsonElement(json.encodeToString(MaterialUpdateRequest(title = "Demo"))).jsonObject
        assertEquals(setOf("title"), patch.keys)
    }
    @Test fun `both dictionaries initialize every property`() {
        listOf(SrStrings, EnStrings).forEach { dictionary ->
            Strings::class.java.declaredFields.filter { !java.lang.reflect.Modifier.isStatic(it.modifiers) && !it.isSynthetic }.forEach { field ->
                field.isAccessible = true
                assertNotNull(field.name, field.get(dictionary))
            }
        }
    }
}
