package rs.tapizlabs.lms.data.local

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.experienceDataStore by preferencesDataStore(name = "tapiz_experience")

/** Device preferences only: no account, course or attendance data is persisted here. */
data class ExperiencePreferences(
    val compact: Boolean = false,
    val highContrast: Boolean = false,
    val studentPins: List<String> = listOf("week", "subjects", "calendar"),
    val assistantPins: List<String> = listOf("todos", "office_hours", "forms"),
    val studentInsights: Boolean = true,
    val assistantInsights: Boolean = false,
    val studentActivity: Boolean = true,
    val assistantActivity: Boolean = true,
) {
    fun pins(assistant: Boolean) = if (assistant) assistantPins else studentPins
    fun insights(assistant: Boolean) = if (assistant) assistantInsights else studentInsights
    fun activity(assistant: Boolean) = if (assistant) assistantActivity else studentActivity
}

/** Known native destinations only; stale IDs cannot turn preferences into arbitrary navigation. */
fun normalizedPins(raw: String?, assistant: Boolean): List<String> {
    val defaults = if (assistant) listOf("todos", "office_hours", "forms") else listOf("week", "subjects", "calendar")
    val allowed = if (assistant) setOf("teams", "todos", "office_hours", "forms", "reports", "news", "academic-calendar") else setOf("week", "subjects", "calendar", "news", "exams", "flashcards", "transcript", "academic-calendar")
    return raw?.split(',')?.filter { it in allowed }?.distinct()?.take(3) ?: defaults
}

@Singleton
class ExperienceStore @Inject constructor(@ApplicationContext private val context: Context) {
    private val compactKey = booleanPreferencesKey("compact")
    private val contrastKey = booleanPreferencesKey("high_contrast")
    private fun key(assistant: Boolean, suffix: String) = "${if (assistant) "assistant" else "student"}_$suffix"
    val preferences = context.experienceDataStore.data.map { p ->
        ExperiencePreferences(
            compact = p[compactKey] ?: false,
            highContrast = p[contrastKey] ?: false,
            studentPins = normalizedPins(p[stringPreferencesKey(key(false, "pins"))], false),
            assistantPins = normalizedPins(p[stringPreferencesKey(key(true, "pins"))], true),
            studentInsights = p[booleanPreferencesKey(key(false, "insights"))] ?: true,
            assistantInsights = p[booleanPreferencesKey(key(true, "insights"))] ?: false,
            studentActivity = p[booleanPreferencesKey(key(false, "activity"))] ?: true,
            assistantActivity = p[booleanPreferencesKey(key(true, "activity"))] ?: true,
        )
    }
    suspend fun setCompact(value: Boolean) { context.experienceDataStore.edit { it[compactKey] = value } }
    suspend fun setHighContrast(value: Boolean) { context.experienceDataStore.edit { it[contrastKey] = value } }
    suspend fun togglePin(id: String, assistant: Boolean) {
        context.experienceDataStore.edit { p ->
            val k = stringPreferencesKey(key(assistant, "pins"))
            val current = normalizedPins(p[k], assistant)
            val next = if (id in current) current - id else (current + id).takeLast(3)
            p[k] = normalizedPins(next.joinToString(","), assistant).joinToString(",")
        }
    }
    suspend fun setSection(assistant: Boolean, insights: Boolean, visible: Boolean) {
        context.experienceDataStore.edit { it[booleanPreferencesKey(key(assistant, if (insights) "insights" else "activity"))] = visible }
    }
    suspend fun resetDashboard(assistant: Boolean) {
        context.experienceDataStore.edit { p ->
            p.remove(stringPreferencesKey(key(assistant, "pins")))
            p.remove(booleanPreferencesKey(key(assistant, "insights")))
            p.remove(booleanPreferencesKey(key(assistant, "activity")))
        }
    }
}
