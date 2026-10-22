package rs.tapizlabs.lms.contract

import org.junit.Assert.*
import org.junit.Test
import rs.tapizlabs.lms.data.model.*

class ScoreOverviewTest {
    private val first = ScoreColumn(1, type = "number", maxPoints = 20.0)
    private val second = ScoreColumn(2, type = "number", maxPoints = 30.0)
    private fun sheet(columns: List<ScoreColumn>, cells: Map<Int, String>) =
        StudentSheetView(1, columns = columns, row = ScoreRow(cells))

    @Test fun `a teacher formula suppresses the derived total instead of double counting its inputs`() {
        val view = sheet(listOf(first, second, ScoreColumn(3, type = "formula")), mapOf(1 to "10", 2 to "20", 3 to "30"))
        assertNull(view.scoreOverview())
        assertEquals("30", view.row?.computedCells?.get(3))
    }

    @Test fun `only capped number columns contribute to a display overview`() {
        val view = sheet(listOf(first, second, ScoreColumn(3, type = "text"), ScoreColumn(4, type = "number")),
            mapOf(1 to "12.5", 2 to "16", 3 to "999", 4 to "777"))
        assertEquals(ScoreOverview(28.5, 50.0, 2, 0), view.scoreOverview())
    }

    @Test fun `unentered and single component sheets cannot imply an overall result`() {
        assertNull(StudentSheetView(1, columns = listOf(first, second)).scoreOverview())
        assertNull(sheet(listOf(first), mapOf(1 to "0")).scoreOverview())
    }

    @Test fun `missing and nonnumeric points cannot satisfy a requirement`() {
        assertEquals(ScoreOverview(0.0, 50.0, 2, 2), sheet(listOf(first, second), mapOf(1 to "", 2 to "pending")).scoreOverview())
    }

    @Test fun `thresholds retain explicit zero and match the web 51 percent rounding`() {
        assertEquals(0.0, first.copy(passThreshold = 0.0).effectivePassThreshold()!!, 0.0)
        assertEquals(0.26, first.copy(maxPoints = 0.5).effectivePassThreshold()!!, 0.0)
        assertEquals(10.2, first.effectivePassThreshold()!!, 0.0)
        assertNull(first.copy(type = "text").effectivePassThreshold())
    }

    @Test fun `point formatting preserves fractions zero and values beyond integer range`() {
        assertEquals("0", 0.0.displayPoints())
        assertEquals("7.5", 7.5.displayPoints())
        assertEquals("3000000000", 3_000_000_000.0.displayPoints())
    }
}
