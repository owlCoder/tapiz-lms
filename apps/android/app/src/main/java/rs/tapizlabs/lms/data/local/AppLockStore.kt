package rs.tapizlabs.lms.data.local

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.appLockDataStore by preferencesDataStore(name = "tapiz_applock")

/**
 * Persists the app-lock configuration: whether the PIN/biometric gate is on,
 * whether biometric unlock is preferred, and the encrypted PIN blob. This is a
 * device-level preference, like [ThemeStore]/`LanguageStore` — it is NOT part of
 * the login session and must survive logout (never wired into `SessionManager`/
 * `ClearableCache`).
 *
 * The PIN itself is never hashed or stored in a custom scheme: it's encrypted
 * with the same [Crypto] (Android Keystore AES/256-GCM) used for the session
 * tokens in [TokenStore], and verified by decrypting the stored blob and
 * comparing plaintext — mirrors [TokenStore] exactly, no separate crypto.
 */
@Singleton
class AppLockStore @Inject constructor(
    @ApplicationContext private val context: Context,
    private val crypto: Crypto,
) {
    private val enabledKey = booleanPreferencesKey("applock_enabled")
    private val biometricEnabledKey = booleanPreferencesKey("applock_biometric_enabled")
    private val pinBlobKey = stringPreferencesKey("applock_pin_blob")
    private val pinLengthKey = intPreferencesKey("applock_pin_length")

    val enabled: Flow<Boolean> = context.appLockDataStore.data.map { it[enabledKey] ?: false }
    val biometricEnabled: Flow<Boolean> = context.appLockDataStore.data.map { it[biometricEnabledKey] ?: false }
    val hasPinSet: Flow<Boolean> = context.appLockDataStore.data.map { !it[pinBlobKey].isNullOrBlank() }

    /** Digit count of the stored PIN (4-6), so the unlock pad can size its dot row correctly. Not sensitive on its own — only the digits are. */
    val pinLength: Flow<Int> = context.appLockDataStore.data.map { it[pinLengthKey] ?: 6 }

    suspend fun setEnabled(value: Boolean) {
        context.appLockDataStore.edit { it[enabledKey] = value }
    }

    suspend fun setBiometricEnabled(value: Boolean) {
        context.appLockDataStore.edit { it[biometricEnabledKey] = value }
    }

    /** Encrypts [pin] via [Crypto] and persists the ciphertext blob alongside its plain digit count. */
    suspend fun setPin(pin: String) {
        val encrypted = crypto.encrypt(pin)
        context.appLockDataStore.edit { prefs ->
            if (encrypted != null) {
                prefs[pinBlobKey] = encrypted
                prefs[pinLengthKey] = pin.length
            } else {
                prefs.remove(pinBlobKey)
                prefs.remove(pinLengthKey)
            }
        }
    }

    suspend fun clearPin() {
        context.appLockDataStore.edit {
            it.remove(pinBlobKey)
            it.remove(pinLengthKey)
        }
    }

    /** Decrypts the stored PIN blob and compares it against [pin]; false if none is set. */
    suspend fun verifyPin(pin: String): Boolean {
        val blob = context.appLockDataStore.data.map { it[pinBlobKey] }.first()
        return blob?.let(crypto::decrypt) == pin
    }
}
