package rs.tapizlabs.lms.admin.core

import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.util.Locale

/** Prikaz minor jedinica (para) u RS formatu — mora se slagati sa backend `formatMinor` (apps/web/src/features/billing/money.ts). */
fun formatMinor(minor: Long, currency: String = "RSD"): String {
    val negative = minor < 0
    val abs = kotlin.math.abs(minor)
    val major = abs / 100
    val frac = abs % 100
    val symbols = DecimalFormatSymbols(Locale.GERMANY)
    val grouped = DecimalFormat("#,##0", symbols).format(major)
    val fracStr = frac.toString().padStart(2, '0')
    return "${if (negative) "-" else ""}$grouped,$fracStr $currency"
}

fun formatMinor(minor: Int, currency: String = "RSD"): String = formatMinor(minor.toLong(), currency)
