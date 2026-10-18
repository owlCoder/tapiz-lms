package rs.tapizlabs.lms.core

import java.text.Normalizer
import java.util.Locale

private fun String.searchText(): String = Normalizer.normalize(lowercase(Locale.ROOT).replace("đ", "dj"), Normalizer.Form.NFD)
    .replace(Regex("\\p{M}+"), "")

/** Serbian keyboard accents are optional; each search word can match any supplied label. */
fun matchesSearch(query: String, vararg labels: String): Boolean {
    val words = query.trim().searchText().split(Regex("\\s+")).filter { it.isNotEmpty() }
    val haystack = labels.joinToString(" ").searchText()
    return words.all { it in haystack }
}
