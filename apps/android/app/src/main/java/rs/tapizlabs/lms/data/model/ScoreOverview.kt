package rs.tapizlabs.lms.data.model

import java.math.BigDecimal
import java.math.RoundingMode

data class ScoreOverview(val earned: Double, val maximum: Double, val requirements: Int, val missing: Int)

/** Same display policy as web grades/SheetCard. Formula cells are already computed by the API. */
fun StudentSheetView.scoreOverview(): ScoreOverview? {
    val cells = row?.computedCells ?: return null
    if (columns.any { it.type == "formula" }) return null
    val scored = columns.filter { it.type == "number" && it.maxPoints?.let { max -> max.isFinite() && max > 0 } == true }
    if (scored.size < 2) return null
    var earned = 0.0
    var maximum = 0.0
    var requirements = 0
    var missing = 0
    scored.forEach { column ->
        val value = cells[column.id]?.toDoubleOrNull()?.takeIf { it.isFinite() }
        earned += value ?: 0.0
        maximum += requireNotNull(column.maxPoints)
        column.effectivePassThreshold()?.let { threshold ->
            requirements++
            if (value == null || value < threshold) missing++
        }
    }
    return ScoreOverview(earned, maximum, requirements, missing)
}

/** Explicit zero is a valid threshold; the web otherwise uses 51% of the maximum. */
fun ScoreColumn.effectivePassThreshold(): Double? = when {
    type == "text" -> null
    passThreshold != null -> passThreshold
    maxPoints != null -> BigDecimal.valueOf(maxPoints).multiply(BigDecimal("0.51"))
        .setScale(2, RoundingMode.HALF_UP).toDouble()
    else -> null
}

fun Double.displayPoints(): String = BigDecimal.valueOf(this).stripTrailingZeros().toPlainString()
