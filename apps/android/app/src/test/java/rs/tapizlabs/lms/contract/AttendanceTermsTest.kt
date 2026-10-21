package rs.tapizlabs.lms.contract

import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.data.model.AttendanceRecord
import rs.tapizlabs.lms.data.model.MyAttendanceResponse
import rs.tapizlabs.lms.data.model.Session
import rs.tapizlabs.lms.data.model.SessionRef
import rs.tapizlabs.lms.ui.subjects.attendanceTermRows

class AttendanceTermsTest {
    private val sessions = listOf(
        Session(1, 1, "Predavanja", "2026-10-19T10:00:00Z"),
        Session(2, 1, "Predavanja", "2026-10-20T10:00:00Z"),
        Session(3, 1, "Vežbe", "2026-10-20T12:00:00Z"),
        Session(4, 2, "Predavanja", "2026-10-21T10:00:00Z"),
    )
    private fun record(id: Int, number: Int, type: String, date: String?) =
        AttendanceRecord(date, SessionRef(id, number, type))

    @Test fun `same term on several days counts once but type and number remain distinct`() {
        val attendance = MyAttendanceResponse(listOf(
            record(1, 1, "Predavanja", "2026-10-19T10:05:00Z"),
            record(2, 1, "Predavanja", "2026-10-20T10:05:00Z"),
            record(3, 1, "Vežbe", "2026-10-20T12:05:00Z"),
        ), totalSessions = 3)
        assertEquals(2, attendance.attendedCount)
        assertEquals(1, attendance.missedCount)
        val rows = attendanceTermRows(sessions, attendance)
        assertEquals(3, rows.size)
        assertEquals(2, rows.count { it.attended })
        assertEquals("2026-10-20T10:05:00Z", rows.first().recordedAt)
        assertFalse(rows.last().attended)
    }

    @Test fun `attendance on another realization marks the whole term present`() {
        val attendance = MyAttendanceResponse(listOf(record(2, 1, "Predavanja", null)), totalSessions = 3)
        val rows = attendanceTermRows(sessions, attendance)
        assertTrue(rows.first().attended)
        assertEquals(1, attendance.attendedCount)
        assertEquals(2, attendance.missedCount)
        assertEquals(1, rows.count { it.attended })
    }

    @Test fun `no recorded attendance leaves each distinct term absent`() {
        assertEquals(3, attendanceTermRows(sessions, MyAttendanceResponse()).size)
        assertTrue(attendanceTermRows(sessions, MyAttendanceResponse()).none { it.attended })
        assertEquals(0, MyAttendanceResponse().missedCount)
    }
}
