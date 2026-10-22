package rs.tapizlabs.lms.core

import java.time.ZoneId
import org.junit.Assert.assertEquals
import org.junit.Test

class LocalDateTimeTest {
    @Test fun `history converts UTC to local time including a date boundary`() {
        assertEquals("23.10.2026. 01:30", DateFormat.localDateTime("2026-10-22T23:30:00.000Z", ZoneId.of("Europe/Belgrade")))
    }
    @Test fun `history respects winter time and explicit source offsets`() {
        assertEquals("22.12.2026. 11:30", DateFormat.localDateTime("2026-12-22T12:30:00+02:00", ZoneId.of("Europe/Belgrade")))
    }
    @Test fun `missing or legacy date does not crash history`() {
        assertEquals("", DateFormat.localDateTime(null, ZoneId.of("UTC")))
        assertEquals("22.10.2026.", DateFormat.localDateTime("2026-10-22", ZoneId.of("UTC")))
    }
}
