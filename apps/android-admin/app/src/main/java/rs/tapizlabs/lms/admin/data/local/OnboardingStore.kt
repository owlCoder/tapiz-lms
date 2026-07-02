package rs.tapizlabs.lms.admin.data.local

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.runBlocking
import javax.inject.Inject
import javax.inject.Singleton

private val Context.onboardingDataStore by preferencesDataStore(name = "tapiz_admin_onboarding_prefs")

/** Persists whether the one-time first-launch onboarding flow has been completed. */
@Singleton
class OnboardingStore @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val key = booleanPreferencesKey("onboarding_done")

    val onboardingDone: Flow<Boolean> = context.onboardingDataStore.data.map { prefs ->
        prefs[key] == true
    }

    /**
     * Reads the saved choice synchronously, once, at startup, so the very first
     * composition already knows whether onboarding was completed (no flash of
     * the wrong screen).
     */
    fun onboardingDoneBlocking(): Boolean = runBlocking {
        context.onboardingDataStore.data.first()[key] == true
    }

    suspend fun setDone() {
        context.onboardingDataStore.edit { prefs -> prefs[key] = true }
    }
}
