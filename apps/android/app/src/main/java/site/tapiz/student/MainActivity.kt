package site.tapiz.student

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import dagger.hilt.android.AndroidEntryPoint
import site.tapiz.student.core.DeepLinkBus
import site.tapiz.student.ui.RootNavigation
import site.tapiz.student.ui.theme.TapizStudentTheme
import site.tapiz.student.ui.theme.ThemeViewModel

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        handleDeepLink(intent)
        setContent {
            val themeVm: ThemeViewModel = hiltViewModel()
            val pref by themeVm.theme.collectAsState()
            TapizStudentTheme(pref = pref) {
                RootNavigation()
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleDeepLink(intent)
    }

    /** Parse tapizstudent://reset-password?token=... and route it to the UI. */
    private fun handleDeepLink(intent: Intent?) {
        val data = intent?.data ?: return
        if (data.scheme == "tapizstudent" && data.host == "reset-password") {
            data.getQueryParameter("token")?.takeIf { it.isNotBlank() }?.let {
                DeepLinkBus.postResetToken(it)
            }
        }
    }
}
