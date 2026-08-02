package rs.tapizlabs.lms.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.first
import javax.inject.Inject
import javax.inject.Singleton

private val Context.assistantTimetableDataStore by preferencesDataStore(name = "tapiz_assistant_timetable")

data class AssistantTimetableSelection(
    val studyProgramId: Int? = null,
    val semester: Int = 1,
    val academicYear: String? = null,
)

/** Remembers the last explicit timetable view without mixing it into auth/session state. */
@Singleton
class AssistantTimetableSelectionStore @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val programKey = intPreferencesKey("study_program_id")
    private val semesterKey = intPreferencesKey("semester")
    private val yearKey = stringPreferencesKey("academic_year")

    suspend fun read(): AssistantTimetableSelection {
        val prefs = context.assistantTimetableDataStore.data.first()
        return AssistantTimetableSelection(
            studyProgramId = prefs[programKey],
            semester = (prefs[semesterKey] ?: 1).coerceIn(1, 8),
            academicYear = prefs[yearKey],
        )
    }

    suspend fun save(selection: AssistantTimetableSelection) {
        context.assistantTimetableDataStore.edit { prefs ->
            if (selection.studyProgramId != null) prefs[programKey] = selection.studyProgramId else prefs.remove(programKey)
            prefs[semesterKey] = selection.semester.coerceIn(1, 8)
            if (selection.academicYear.isNullOrBlank()) prefs.remove(yearKey) else prefs[yearKey] = selection.academicYear
        }
    }
}
