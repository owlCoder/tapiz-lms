package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material.icons.automirrored.outlined.OpenInNew
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.OpenInNew
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.BuildConfig
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Explicit handoff for editors that intentionally stay on the LMS web client. */
@Composable
fun WebEditorsCard(subjectId: Int) {
    val copy = LocalStrings.current.webEditors
    val uri = LocalUriHandler.current
    GlassCard {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(copy.title, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary)
            Text(copy.hint, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
            listOf(copy.assessments to "/assessments", copy.documents to "/docs", copy.slides to "/decks", copy.scores to "/scoresheets").forEach { (label, path) ->
                GlassGhostButton(label, { uri.openUri("${BuildConfig.WEB_BASE_URL}$path?subjectId=$subjectId") }, icon = Icons.AutoMirrored.Outlined.OpenInNew)
            }
        }
    }
}
