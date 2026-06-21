package site.tapiz.student

import android.os.Build
import android.os.Bundle
import android.view.Display
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.compose.rememberNavController
import dagger.hilt.android.AndroidEntryPoint
import site.tapiz.student.ui.RootNavigation
import site.tapiz.student.ui.theme.TapizStudentTheme
import site.tapiz.student.ui.theme.ThemeViewModel

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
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
