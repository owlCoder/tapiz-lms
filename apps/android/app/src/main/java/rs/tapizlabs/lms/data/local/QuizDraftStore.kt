package rs.tapizlabs.lms.data.local

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.first
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.MapSerializer
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.json.Json
import javax.inject.Inject
import javax.inject.Singleton

private val Context.quizDraftDataStore by preferencesDataStore(name = "tapiz_quiz_drafts")

/**
 * Crash-resilient local mirror of the answers for an in-progress quiz attempt.
 *
 * The server already gets a debounced (1.5s) draft autosave, but a crash in that
 * window would lose taps that never reached the API. This persists the answer map
 * locally on every change so it survives a process death before the first server
 * save fires. Entries are keyed by `attemptId` so only the *current* attempt's
 * draft is ever restored — stale drafts from other attempts stay isolated and are
 * pruned. The map is stored as a tiny JSON blob (questionId → option ids).
 */
@Singleton
class QuizDraftStore @Inject constructor(
    @ApplicationContext private val context: Context,
    private val json: Json,
) {
    private val mapSerializer = MapSerializer(String.serializer(), ListSerializer(Int.serializer()))

    private fun key(attemptId: Int) = stringPreferencesKey("draft:$attemptId")

    /** Persist the current answer map for [attemptId]. No-op for an unstarted attempt. */
    suspend fun save(attemptId: Int, answers: Map<Int, List<Int>>) {
        if (attemptId == 0) return
        val payload = json.encodeToString(mapSerializer, answers.mapKeys { it.key.toString() })
        context.quizDraftDataStore.edit { it[key(attemptId)] = payload }
    }

    /** Read the locally mirrored answers for [attemptId], or empty if none/unparseable. */
    suspend fun load(attemptId: Int): Map<Int, List<Int>> {
        if (attemptId == 0) return emptyMap()
        val raw = context.quizDraftDataStore.data.first()[key(attemptId)] ?: return emptyMap()
        return runCatching { json.decodeFromString(mapSerializer, raw) }
            .getOrDefault(emptyMap())
            .mapKeys { it.key.toIntOrNull() ?: -1 }
            .filterKeys { it >= 0 }
    }

    /** Remove the draft for [attemptId] (call on successful submit). */
    suspend fun clear(attemptId: Int) {
        if (attemptId == 0) return
        context.quizDraftDataStore.edit { it.remove(key(attemptId)) }
    }

    /** Wipe every stored draft (called on logout via the repository's cache clear). */
    suspend fun clearAll() {
        context.quizDraftDataStore.edit { prefs ->
            prefs.asMap().keys
                .filter { it.name.startsWith("draft:") }
                .forEach {
                    @Suppress("UNCHECKED_CAST")
                    prefs.remove(it as Preferences.Key<Any?>)
                }
        }
    }
}
