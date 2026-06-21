package site.tapiz.student.core

/**
 * Institutional email generator — mirrors the web UI (`utils/register.ts`).
 * Format: `prezime.smerBrojUpisa.godinaUpisa@uns.ac.rs`
 * Example: PR 55/2020, Danijel Jovanović → `jovanovic.pr55.2020@uns.ac.rs`
 * The result is only a default; the user may override it with any academic email.
 */
fun generateInstitutionalEmail(
    lastName: String,
    studyProgramShortName: String,
    indexNumber: String,
    enrollmentYear: String,
): String {
    if (lastName.isBlank() || studyProgramShortName.isBlank() || indexNumber.isBlank() || enrollmentYear.isBlank()) return ""
    val last = transliterateSrb(lastName.trim()).lowercase()
    val smer = studyProgramShortName.lowercase()
    return "$last.$smer$indexNumber.$enrollmentYear@uns.ac.rs"
}

/** Transliterates Serbian Cyrillic/Latin special chars to ASCII a–z0–9. */
private fun transliterateSrb(input: String): String {
    val sb = StringBuilder()
    for (ch in input) {
        sb.append(
            when (ch) {
                'а', 'А' -> "a"; 'б', 'Б' -> "b"; 'в', 'В' -> "v"
                'г', 'Г' -> "g"; 'д', 'Д' -> "d"; 'е', 'Е' -> "e"
                'ж', 'Ж' -> "z"; 'з', 'З' -> "z"; 'и', 'И' -> "i"
                'ј', 'Ј' -> "j"; 'к', 'К' -> "k"; 'л', 'Л' -> "l"
                'љ', 'Љ' -> "lj"; 'м', 'М' -> "m"; 'н', 'Н' -> "n"
                'њ', 'Њ' -> "nj"; 'о', 'О' -> "o"; 'п', 'П' -> "p"
                'р', 'Р' -> "r"; 'с', 'С' -> "s"; 'т', 'Т' -> "t"
                'у', 'У' -> "u"; 'ф', 'Ф' -> "f"; 'х', 'Х' -> "h"
                'ц', 'Ц' -> "c"; 'ч', 'Ч' -> "c"; 'ћ', 'Ћ' -> "c"
                'ш', 'Ш' -> "s"; 'џ', 'Џ' -> "dz"; 'ђ', 'Ђ' -> "dj"
                'č', 'Č', 'ć', 'Ć' -> "c"
                'š', 'Š' -> "s"
                'ž', 'Ž' -> "z"
                'đ', 'Đ' -> "dj"
                else -> if (ch.isLetterOrDigit() && ch.code < 128) ch.toString() else ""
            },
        )
    }
    return sb.toString()
}
