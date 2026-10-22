package rs.tapizlabs.lms.core

import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import java.time.Instant
import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * Lightweight formatting for the ISO-8601 timestamps the REST API returns
 * (e.g. "2026-06-21T10:32:00.000Z"). Kept dependency-free and tolerant of
 * partial/blank input so a missing time degrades to just the date.
 */
object DateFormat {
    private val localDateTimePattern = DateTimeFormatter.ofPattern("dd.MM.yyyy. HH:mm")

    /** "21.06.2026." from an ISO date/timestamp, or the raw prefix if unparseable. */
    fun date(iso: String?): String {
        val day = iso?.take(10) ?: return ""
        val p = day.split("-")
        return if (p.size == 3) "${p[2]}.${p[1]}.${p[0]}." else day
    }

    /** "HH:mm" from an ISO timestamp, or "" when no time component is present. */
    fun time(iso: String?): String {
        val t = iso?.drop(11)?.take(5) ?: return ""
        return if (t.length == 5) t else ""
    }

    /** "21.06.2026. 10:32" — date plus time when available, else just the date. */
    fun dateTime(iso: String?): String {
        val d = date(iso)
        val t = time(iso)
        return if (t.isNotEmpty()) "$d $t" else d
    }

    /** A server instant rendered in the device timezone, as on the web. */
    fun localDateTime(iso: String?, zone: ZoneId = ZoneId.systemDefault()): String =
        runCatching {
            OffsetDateTime.parse(iso).atZoneSameInstant(zone).format(localDateTimePattern)
        }.getOrElse { dateTime(iso) }

    /**
     * True when [iso] is a parseable instant strictly in the future. Used to tell
     * whether a QR/session is still live (a session can be flagged active but its
     * QR window already elapsed). Blank/unparseable → false (treat as expired).
     */
    fun isFuture(iso: String?, now: Instant = Instant.now()): Boolean {
        val t = iso?.takeIf { it.isNotBlank() } ?: return false
        return runCatching { Instant.parse(t).isAfter(now) }.getOrDefault(false)
    }

    /** Parses the ISO date prefix into a [LocalDate], or null if it doesn't parse. */
    fun localDate(iso: String?): LocalDate? {
        val day = iso?.take(10) ?: return null
        return runCatching { LocalDate.parse(day) }.getOrNull()
    }

    /**
     * Human relative day in the active language ("today" / "yesterday" / "N days
     * ago" / "in N days"), falling back to the formatted date for anything beyond
     * a week. Returns "" when the timestamp can't be parsed. Not a composable, so
     * it reads the active language snapshot via [CurrentStrings].
     */
    fun relativeDay(iso: String?, today: LocalDate = LocalDate.now()): String {
        val d = localDate(iso) ?: return ""
        val days = today.toEpochDay() - d.toEpochDay()
        val strings = CurrentStrings.value
        return when {
            days == 0L -> strings.dateToday
            days == 1L -> strings.dateYesterday
            days == -1L -> strings.dateTomorrow
            days in 2..6 -> strings.dateDaysAgoFormat(days)
            days in -6..-2 -> strings.dateInDaysFormat(-days)
            else -> date(iso)
        }
    }
}
