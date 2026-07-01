package rs.tapizlabs.lms.data.model

import kotlinx.serialization.Serializable

/**
 * Paged envelope of available students — `GET /subjects/:id/available-students`.
 * (We use concrete paged types per response rather than a generic `PageResult<T>`,
 * which trips the kotlinx.serialization IR plugin.)
 */
@Serializable
data class AvailableStudentPage(
    val data: List<AvailableStudent> = emptyList(),
    val total: Int = 0,
    val page: Int = 1,
    val limit: Int = 0,
    val totalPages: Int = 0,
)

/**
 * An enrollment record — `GET /subjects/:id/students`. Wraps the minimal student
 * fields the roster needs (the full student record is never sent here).
 */
@Serializable
data class EnrolledStudent(
    val id: Int,
    val enrolledAt: String? = null,
    val student: StudentRef,
)

/** Minimal student identity used across assistant rosters and search. */
@Serializable
data class StudentRef(
    val id: Int,
    val firstName: String = "",
    val lastName: String = "",
    val indexNumber: Int = 0,
    val smer: String = "",
    val enrollmentYear: Int = 0,
    val grupa: Int? = null,
) {
    val fullName: String get() = "$firstName $lastName".trim().ifBlank { "Student #$id" }

    /**
     * The index in the program form the roster shows, e.g. `PR 61/2022`
     * (smer + indexNumber/enrollmentYear). Falls back to whatever parts exist
     * (e.g. just `61` or `PR 61`) so a missing year/smer never shows a stray
     * slash, and to `null` when there's no index at all.
     */
    val indexLabel: String? get() = formatStudentIndex(smer, indexNumber, enrollmentYear)
}

/**
 * A student available to enrol — `GET /subjects/:id/available-students` (paged).
 * Only the fields the picker shows are modelled; the rest of the row is ignored.
 */
@Serializable
data class AvailableStudent(
    val id: Int,
    val firstName: String = "",
    val lastName: String = "",
    val indexNumber: Int = 0,
    val smer: String = "",
    val enrollmentYear: Int = 0,
    val grupa: Int? = null,
    val email: String = "",
) {
    val fullName: String get() = "$firstName $lastName".trim().ifBlank { "Student #$id" }
    val indexLabel: String? get() = formatStudentIndex(smer, indexNumber, enrollmentYear)
}

/**
 * Builds the roster index label `smer indexNumber/enrollmentYear` (e.g.
 * `PR 61/2022`). Each part is optional: a missing year drops the `/2022`, a
 * missing smer drops the `PR`, and no index at all yields `null`.
 */
internal fun formatStudentIndex(smer: String, indexNumber: Int, enrollmentYear: Int): String? {
    val number = indexNumber.takeIf { it > 0 } ?: return null
    val numberPart = enrollmentYear.takeIf { it > 0 }?.let { "$number/$it" } ?: "$number"
    return smer.trim().ifBlank { null }?.let { "$it $numberPart" } ?: numberPart
}

@Serializable
data class EnrollStudentRequest(val studentId: Int)

@Serializable
data class EnrollBulkRequest(val studentIds: List<Int>)

/** Response of `POST /subjects/:id/enroll-bulk`. */
@Serializable
data class EnrollBulkResponse(
    val message: String = "",
    val enrolled: Int = 0,
    val duplicates: Int = 0,
)
