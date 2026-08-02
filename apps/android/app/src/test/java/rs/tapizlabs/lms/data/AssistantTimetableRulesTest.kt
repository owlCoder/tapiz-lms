package rs.tapizlabs.lms.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import rs.tapizlabs.lms.data.model.AssistantTimetableEntry
import rs.tapizlabs.lms.data.model.AssistantTimetableRules

class AssistantTimetableRulesTest {
    @Test
    fun academicYearUsesSeptemberBoundary() {
        assertEquals("2025-2026", AssistantTimetableRules.academicYear(2025, 9))
        assertEquals("2025-2026", AssistantTimetableRules.academicYear(2026, 8))
    }

    @Test
    fun groupingSortsValidDaysAndPutsUnknownLast() {
        val base = AssistantTimetableEntry(1, 1, 1, null, 1, "10:00", "11:00", "lecture")
        val rows = listOf(
            base.copy(id = 2, dayOfWeek = 9, startTime = "08:00"),
            base.copy(id = 3, dayOfWeek = 1, startTime = "12:00"),
            base.copy(id = 4, dayOfWeek = 1, startTime = "08:00"),
        )
        val grouped = AssistantTimetableRules.grouped(rows)
        assertEquals(listOf(1, 9), grouped.map { it.first })
        assertEquals(listOf(4, 3), grouped.first().second.map { it.id })
    }

    @Test
    fun timeRangeRequiresStartBeforeEnd() {
        assertTrue(AssistantTimetableRules.isValidTimeRange("09:00", "10:00"))
        assertFalse(AssistantTimetableRules.isValidTimeRange("10:00", "09:00"))
        assertFalse(AssistantTimetableRules.isValidTimeRange("bad", "10:00"))
    }
}
