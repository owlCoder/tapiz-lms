package rs.tapizlabs.lms.admin

import android.content.Context
import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import dagger.hilt.android.AndroidEntryPoint
import rs.tapizlabs.lms.admin.data.local.LocaleStore
import rs.tapizlabs.lms.admin.data.local.ThemePref
import rs.tapizlabs.lms.admin.data.local.ThemeStore
import rs.tapizlabs.lms.admin.ui.navigation.RootNavigation
import rs.tapizlabs.lms.admin.ui.theme.AdminTheme
import java.util.Locale
import javax.inject.Inject

@AndroidEntryPoint
class MainActivity : ComponentActivity() {

    @Inject
    lateinit var themeStore: ThemeStore

    // android:configChanges="uiMode|..." on this Activity (manifest) means Android
    // won't recreate it on a system dark/light switch — but that also means nothing
    // automatically pokes Compose to recompose off the new Configuration unless this
    // override explicitly re-publishes it. Backed by mutableIntStateOf (not a plain
    // var) so writing it here is what actually triggers Compose to re-read the current
    // night-mode bit below, instead of "Sistem" silently keeping whatever theme was
    // live when the app was last opened until the process restarts.
    private val uiModeState = mutableIntStateOf(Configuration.UI_MODE_NIGHT_UNDEFINED)

    // attachBaseContext runs before Hilt injection, so read the saved language
    // directly here and wrap the context with that locale (API 26+, no appcompat).
    override fun attachBaseContext(newBase: Context) {
        val tag = LocaleStore(newBase).languageBlocking().tag
        if (tag == null) {
            super.attachBaseContext(newBase)
            return
        }
        val locale = Locale.forLanguageTag(tag)
        Locale.setDefault(locale)
        val config = Configuration(newBase.resources.configuration)
        config.setLocale(locale)
        super.attachBaseContext(newBase.createConfigurationContext(config))
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        uiModeState.intValue = newConfig.uiMode and Configuration.UI_MODE_NIGHT_MASK
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        // Must be installed before super.onCreate() — covers the cold-start
        // window so there's no flash between the splash and Compose painting.
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        uiModeState.intValue = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
        // Seed synchronously so the very first frame already renders the
        // saved preference instead of always following the system theme.
        val initialThemePref = themeStore.themeBlocking()
        val initialSkin = themeStore.skinBlocking()
        setContent {
            val themePref by themeStore.theme.collectAsState(initial = initialThemePref)
            val skin by themeStore.skin.collectAsState(initial = initialSkin)
            val uiMode = uiModeState.intValue
            val darkTheme = when (themePref) {
                ThemePref.Light -> false
                ThemePref.Dark -> true
                ThemePref.System -> uiMode == Configuration.UI_MODE_NIGHT_YES
            }
            AdminTheme(darkTheme = darkTheme, skin = skin) {
                RootNavigation()
            }
        }
    }
}
