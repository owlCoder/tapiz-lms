package rs.tapizlms.app.ui.assistant

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import rs.tapizlms.app.ui.components.EmptyState
import rs.tapizlms.app.ui.components.PageHeader

/**
 * Temporary scaffold for an assistant tab whose real screen lands in a later
 * phase. Renders the page header so the role-aware shell is verifiable, with an
 * "in progress" empty state below. Replace per phase.
 */
@Composable
fun AssistantPlaceholder(
    title: String,
    subtitle: String,
    icon: ImageVector,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .statusBarsPadding()
            .padding(horizontal = 20.dp, vertical = 16.dp),
    ) {
        PageHeader(title = title, subtitle = subtitle)
        EmptyState(
            title = "Uskoro",
            subtitle = "Ovaj deo asistentske aplikacije je u izradi.",
            icon = icon,
            modifier = Modifier.padding(top = 48.dp),
        )
    }
}
