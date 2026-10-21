package rs.tapizlabs.lms.experience

import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.data.local.normalizedPins
import rs.tapizlabs.lms.data.model.*
import java.time.ZoneId

class ExperienceTest {
    @Test fun `pin catalog is role bounded unique and limited`() {
        assertEquals(listOf("todos", "reports", "forms"), normalizedPins("scores,todos,reports,todos,forms,news,https://evil.invalid", true))
        assertEquals(listOf("week", "subjects", "calendar"), normalizedPins(null, false))
        assertEquals(emptyList<String>(), normalizedPins("", false))
        assertEquals(listOf("week", "calendar"), normalizedPins("week,scores,calendar", false))
        assertEquals(listOf("news"), normalizedPins("forms,news,../settings", false))
    }
    @Test fun `search accepts Serbian without accents and words in any order`() {
        assertTrue(rs.tapizlabs.lms.core.matchesSearch("pocetnu uredi", "Uredi početnu"))
        assertTrue(rs.tapizlabs.lms.core.matchesSearch("sazet", "Sažet prikaz"))
        assertTrue(rs.tapizlabs.lms.core.matchesSearch("DJ", "Đak"))
        assertFalse(rs.tapizlabs.lms.core.matchesSearch("pin tema", "PIN"))
        assertTrue(rs.tapizlabs.lms.core.matchesSearch(" ", "Tema"))
    }
    private fun item(type: String = "form", subject: Int? = 4, entity: Int? = 7, startsAt: String = "2026-10-18T22:30:00Z") =
        WeekItem("form:7", type, "Test", subject, "Predmet / 2026", startsAt, null, "open", null, type, entity, subject)
    @Test fun `agenda maps references only to owned native destinations`() {
        assertEquals(WeekDestination.Subject(4, "Predmet / 2026", "Forme"), item().destination())
        assertEquals(WeekDestination.Subject(4, "Predmet / 2026", "Kvizovi"), item("quiz").destination())
        assertNull(item(entity = -1).destination())
        assertNull(item(subject = 0).destination())
        assertNull(item(type = "https://evil.invalid").destination())
    }
    @Test fun `web only agenda features use a fixed production origin and positive ids`() {
        assertEquals(WeekDestination.Web("https://tapizlms.vercel.app/dashboard?subjectId=4&tab=exams&examId=7"), item("exam").destination())
        assertEquals(WeekDestination.Web("https://tapizlms.vercel.app/dashboard?subjectId=4&tab=practical&activityId=7"), item("practical").destination())
    }
    @Test fun `agenda groups in device local time across midnight and daylight saving`() {
        assertEquals("2026-10-19T00:30+02:00[Europe/Belgrade]", item().localStart(ZoneId.of("Europe/Belgrade")).toString())
        assertEquals(2, item(startsAt = "2026-10-25T00:30:00Z").localStart(ZoneId.of("Europe/Belgrade"))!!.hour)
        assertEquals(2, item(startsAt = "2026-10-25T01:30:00Z").localStart(ZoneId.of("Europe/Belgrade"))!!.hour)
        assertNull(item(startsAt = "invalid").localStart())
    }
}
