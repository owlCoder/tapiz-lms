package site.tapiz.student

import android.os.Bundle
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
