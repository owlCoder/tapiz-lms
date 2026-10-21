package rs.tapizlabs.lms.contract
import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.data.model.*
class AttendancePolicyTest {
    @Test fun `subject absence limit is inclusive and no sessions cannot warn`() {
        val subject = Subject(1, absenceThreshold = 3)
        assertFalse(subject.attendanceAtRisk(0, 0))
        assertFalse(subject.attendanceAtRisk(7, 10))
        assertTrue(subject.attendanceAtRisk(6, 10))
        assertFalse(subject.copy(absenceThreshold = 5).attendanceAtRisk(6, 10))
    }
    @Test fun `optional exam minimum independently applies at its exact boundary`() {
        val subject = Subject(1, absenceThreshold = 10, minAttendancePct = 80)
        assertFalse(subject.attendanceAtRisk(8, 10))
        assertTrue(subject.attendanceAtRisk(7, 10))
    }
    @Test fun `notification targets are typed positive and subject scoped`() {
        val n = Notification(1, subject = Subject(4, "Demo"), target = NotificationTarget("exam", 7))
        assertEquals(NotificationDestination.SubjectLearning(4, "exams"), n.destination())
        assertNull(n.copy(subject = null).destination())
        assertNull(n.copy(target = NotificationTarget("exam", -1)).destination())
        assertNull(n.copy(target = NotificationTarget("https://evil.invalid", 7)).destination())
    }
}
