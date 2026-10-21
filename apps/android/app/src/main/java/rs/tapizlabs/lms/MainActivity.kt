package rs.tapizlabs.lms

import android.graphics.Color as AndroidColor
import android.graphics.drawable.ColorDrawable
import androidx.core.net.toUri
import android.os.Build
import android.os.Bundle
import android.view.Display
import androidx.activity.compose.setContent
import androidx.fragment.app.FragmentActivity
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.UriHandler
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.compose.rememberNavController
import dagger.hilt.android.AndroidEntryPoint
import rs.tapizlabs.lms.data.local.ThemePref
import rs.tapizlabs.lms.data.local.ThemeStore
import rs.tapizlabs.lms.ui.RootNavigation
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import rs.tapizlabs.lms.ui.i18n.LanguageViewModel
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.stringsFor
import rs.tapizlabs.lms.ui.theme.TapizStudentTheme
import rs.tapizlabs.lms.ui.theme.ThemeViewModel
import javax.inject.Inject

// FragmentActivity (not the plain ComponentActivity) — BiometricPrompt requires a
// FragmentActivity host to attach its confirmation dialog fragment. This is a
// standard, well-supported base class for Compose apps (setContent, edge-to-edge,
// and the splash screen API all still work unchanged).
@AndroidEntryPoint
class MainActivity : FragmentActivity() {

    @Inject lateinit var themeStore: ThemeStore

    override fun onCreate(savedInstanceState: Bundle?) {
        // Brand splash (cyan + wordmark) instead of the bare launcher icon; it
        // also covers the cold-start window so there's no theme flash. Must be
        // installed before super.onCreate(). Hands off straight into the in-app
        // SessionLoadingScreen (pulsing brand circle), which stays up until the
        // dashboard's first fetch settles — same canvas colour on both sides of
        // the handoff, so it reads as one continuous screen, not a jump.
        installSplashScreen()
        super.onCreate(savedInstanceState)
        // Paint the window in the persisted in-app theme's canvas colour, so when
        // the splash hands off, an in-app theme that differs from the system one
        // doesn't flash the wrong background while Compose spins up. (themeStore
        // is Hilt field-injected, so this must run after super.onCreate().)
        val dark = when (themeStore.themeBlocking()) {
            ThemePref.Dark -> true
            ThemePref.Light -> false
            ThemePref.System ->
                resources.configuration.uiMode and
                    android.content.res.Configuration.UI_MODE_NIGHT_MASK ==
                    android.content.res.Configuration.UI_MODE_NIGHT_YES
        }
        window.setBackgroundDrawable(
            ColorDrawable(if (dark) AndroidColor.parseColor("#0C0C0E") else AndroidColor.parseColor("#F5F7FA")),
        )
        enableEdgeToEdge()
        // Request the highest available refresh rate on 90/120 Hz displays.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val display: Display? = display
            val maxRate = display?.supportedModes?.maxOfOrNull { it.refreshRate } ?: 0f
            if (maxRate > 0f) {
                window.attributes = window.attributes.also { it.preferredRefreshRate = maxRate }
            }
        }
        setContent {
            // Keep authenticated navigation outside the theme and session
            // branches. Theme changes can recompose (or restore) everything
            // below without replacing the controller and returning to Home.
            val appNavController = rememberNavController()
            val themeVm: ThemeViewModel = hiltViewModel()
            val pref by themeVm.theme.collectAsStateWithLifecycle()
            val skin by themeVm.skin.collectAsStateWithLifecycle()
            val languageVm: LanguageViewModel = hiltViewModel()
            val language by languageVm.language.collectAsStateWithLifecycle()
            // Keep the non-composable snapshot (ViewModel/repository/core error
            // messages) in sync with the active language.
            CurrentStrings.value = stringsFor(language)
            val experienceVm: rs.tapizlabs.lms.ui.personalization.ExperienceViewModel = hiltViewModel()
            val experience by experienceVm.state.collectAsStateWithLifecycle()
            TapizStudentTheme(pref = pref, skin = skin, experience = experience) {
                val systemUriHandler = LocalUriHandler.current
                val safeUriHandler = remember(systemUriHandler) {
                    object : UriHandler {
                        override fun openUri(uri: String) {
                            if (BuildConfig.LOCAL_TEST_MODE && !rs.tapizlabs.lms.core.isLocalTestHost(uri.toUri().host.orEmpty())) return
                            systemUriHandler.openUri(uri)
                        }
                    }
                }
                CompositionLocalProvider(LocalStrings provides stringsFor(language), LocalUriHandler provides safeUriHandler) {
                    RootNavigation(appNavController = appNavController)
                }
            }
        }
    }
}
