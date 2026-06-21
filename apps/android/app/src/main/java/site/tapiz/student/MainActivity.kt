package site.tapiz.student

import android.graphics.Color as AndroidColor
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.os.Bundle
import android.view.Display
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.compose.rememberNavController
import dagger.hilt.android.AndroidEntryPoint
import site.tapiz.student.data.local.ThemePref
import site.tapiz.student.data.local.ThemeStore
import site.tapiz.student.ui.RootNavigation
import site.tapiz.student.ui.theme.TapizStudentTheme
import site.tapiz.student.ui.theme.ThemeViewModel
import javax.inject.Inject

@AndroidEntryPoint
class MainActivity : ComponentActivity() {

    @Inject lateinit var themeStore: ThemeStore

    override fun onCreate(savedInstanceState: Bundle?) {
        // Brand splash (cyan + wordmark) instead of the bare launcher icon; it
        // also covers the cold-start window so there's no theme flash. Must be
        // installed before super.onCreate().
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
            ColorDrawable(if (dark) AndroidColor.BLACK else AndroidColor.parseColor("#F3F5F1")),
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
            TapizStudentTheme(pref = pref) {
                RootNavigation(appNavController = appNavController)
            }
        }
    }
}
