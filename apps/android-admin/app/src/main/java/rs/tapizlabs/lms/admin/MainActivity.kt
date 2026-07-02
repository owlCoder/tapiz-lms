package rs.tapizlabs.lms.admin

import android.content.Context
import android.content.res.Configuration
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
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

    override fun onCreate(savedInstanceState: Bundle?) {
        // Must be installed before super.onCreate() — covers the cold-start
        // window so there's no flash between the splash and Compose painting.
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        // Seed synchronously so the very first frame already renders the
        // saved preference instead of always following the system theme.
        val initialThemePref = themeStore.themeBlocking()
        setContent {
            val themePref by themeStore.theme.collectAsState(initial = initialThemePref)
            val darkTheme = when (themePref) {
                ThemePref.Light -> false
                ThemePref.Dark -> true
                ThemePref.System -> isSystemInDarkTheme()
            }
            AdminTheme(darkTheme = darkTheme) {
                RootNavigation()
            }
        }
    }
}
