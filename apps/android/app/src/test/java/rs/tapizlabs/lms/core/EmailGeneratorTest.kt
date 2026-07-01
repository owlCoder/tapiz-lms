package rs.tapizlabs.lms.core

import org.junit.Assert.assertEquals
import org.junit.Test

class EmailGeneratorTest {

    @Test
    fun `builds institutional email from latin name`() {
        val email = generateInstitutionalEmail(
            lastName = "Jovanovic",
            studyProgramShortName = "PR",
            indexNumber = "55",
            enrollmentYear = "2020",
        )
        assertEquals("jovanovic.pr55.2020@uns.ac.rs", email)
    }

    @Test
    fun `transliterates serbian latin diacritics to ascii`() {
        // Šćepanović -> scepanovic (š->s, ć->c, č->c)
        val email = generateInstitutionalEmail("Šćepanović", "RA", "12", "2021")
        assertEquals("scepanovic.ra12.2021@uns.ac.rs", email)
    }

    @Test
    fun `transliterates serbian cyrillic to ascii`() {
        // Јовановић -> jovanovic
        val email = generateInstitutionalEmail("Јовановић", "PR", "7", "2019")
        assertEquals("jovanovic.pr7.2019@uns.ac.rs", email)
    }

    @Test
    fun `digraph cyrillic letters expand to two ascii chars`() {
        // Љубић -> ljubic, Његош -> njegos, Џонić -> dzonic
        assertEquals("ljubic.pr1.2020@uns.ac.rs", generateInstitutionalEmail("Љубић", "PR", "1", "2020"))
        assertEquals("njegos.pr1.2020@uns.ac.rs", generateInstitutionalEmail("Његош", "PR", "1", "2020"))
    }

    @Test
    fun `lowercases the study program short name`() {
        val email = generateInstitutionalEmail("Peric", "SoftEng", "3", "2022")
        assertEquals("peric.softeng3.2022@uns.ac.rs", email)
    }

    @Test
    fun `returns empty string when any field is blank`() {
        assertEquals("", generateInstitutionalEmail("", "PR", "1", "2020"))
        assertEquals("", generateInstitutionalEmail("Peric", "", "1", "2020"))
        assertEquals("", generateInstitutionalEmail("Peric", "PR", "", "2020"))
        assertEquals("", generateInstitutionalEmail("Peric", "PR", "1", ""))
    }

    @Test
    fun `drops characters outside the ascii alphanumeric set`() {
        // Spaces / apostrophes in a surname are stripped, not encoded.
        val email = generateInstitutionalEmail("De la Cruz", "PR", "9", "2020")
        assertEquals("delacruz.pr9.2020@uns.ac.rs", email)
    }
}
