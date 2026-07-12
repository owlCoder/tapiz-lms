package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.Spacer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Page heading ported from tapiz-cloud-status's Settings header: a bold
 * [title] with a [subtitle] line below it, no back arrow (for top-level tab
 * roots that have no "back" concept, unlike Cloud-status's Settings screen
 * which is pushed on top of a bottom-nav root and keeps its arrow). Title
 * size is pinned to 22sp/28sp (status's titleLarge) rather than this app's
 * own titleLarge (18sp), which otherwise renders visibly smaller than status.
 */
@Composable
fun StatusStylePageHeader(
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier) {
        Text(
            title,
            style = MaterialTheme.typography.titleLarge.copy(fontSize = 22.sp, lineHeight = 28.sp),
            fontWeight = FontWeight.Bold,
            color = AppColors.textPrimary,
        )
        Text(
            subtitle,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
        )
    }
}

/**
 * Status-style header **row** for screens that push on top of a bottom-nav
 * root (detail screens) and therefore need a back arrow — ported from
 * tapiz-cloud-status's `AdminIncidentListScreen`/`SettingsScreen` header Row,
 * but with the back button using this app's own [CircleIconButton] chip
 * (cardSubtle fill, hairline border, soft shadow) so it reads as one button
 * family with the trailing "+"/action button instead of a bare arrow next to
 * a fully-chipped icon. A single-line bold 22sp title, an optional
 * [subtitle] below it, and an optional [trailing] slot (e.g. a "+" add
 * button) sit at the end of the row. This is a first-item-in-the-scroll-list
 * Row, not a sticky/frosted overlay — the caller wraps its outer container in
 * `.systemBarsPadding()`/`.statusBarsPadding()`, not this Row itself.
 */
@Composable
fun StatusStylePageHeaderRow(
    title: String,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    trailing: (@Composable () -> Unit)? = null,
) {
    val strings = LocalStrings.current
    Row(modifier = modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        CircleIconButton(
            icon = Icons.AutoMirrored.Filled.ArrowBack,
            onClick = onBack,
            contentDescription = strings.navBackDescription,
        )
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(
                title,
                style = MaterialTheme.typography.titleLarge.copy(fontSize = 22.sp, lineHeight = 28.sp),
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    subtitle,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        if (trailing != null) {
            Spacer(Modifier.width(12.dp))
            trailing()
        }
    }
}
