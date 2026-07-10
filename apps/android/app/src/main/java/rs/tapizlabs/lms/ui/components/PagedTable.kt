package rs.tapizlabs.lms.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import kotlin.math.ceil

/**
 * Generic client-side-paginated list: slices [items] into pages of [pageSize]
 * and renders [header] + [row] for the current page's slice, plus a footer
 * with page-number buttons and a "Showing X-Y of Z" caption. [page] is
 * 1-indexed; the caller owns page state and receives changes via [onPageChange].
 */
@Composable
fun <T> PagedTable(
    items: List<T>,
    page: Int,
    pageSize: Int,
    onPageChange: (Int) -> Unit,
    emptyMessage: String,
    header: @Composable () -> Unit,
    row: @Composable (T) -> Unit,
    modifier: Modifier = Modifier,
) {
    if (items.isEmpty()) {
        EmptyState(title = emptyMessage, modifier = modifier)
        return
    }

    val pages = remember(items, pageSize) { items.chunked(pageSize) }
    val totalPages = ceil(items.size / pageSize.toDouble()).toInt()
    val pageItems = pages.getOrElse(page - 1) { emptyList() }

    Column(modifier = modifier.fillMaxWidth()) {
        header()
        Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            pageItems.forEach { item -> row(item) }
        }

        if (totalPages > 1) {
            Spacer(Modifier.height(12.dp))
            // Prev / current-page-of-total / next — reads clearly at any page count
            // without a scrolling row of number buttons that gets unwieldy past a
            // handful of pages.
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                PageStepButton(
                    icon = Icons.AutoMirrored.Outlined.KeyboardArrowLeft,
                    enabled = page > 1,
                    contentDescription = LocalStrings.current.pagedTablePreviousDescription,
                    onClick = { onPageChange(page - 1) },
                )
                Text(
                    LocalStrings.current.pagedTablePageOfFormat(page, totalPages),
                    style = MaterialTheme.typography.labelLarge,
                    color = AppColors.textPrimary,
                    fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold,
                )
                PageStepButton(
                    icon = Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                    enabled = page < totalPages,
                    contentDescription = LocalStrings.current.pagedTableNextDescription,
                    onClick = { onPageChange(page + 1) },
                )
            }
        }

        if (items.isNotEmpty()) {
            val from = (page - 1) * pageSize + 1
            val to = ((page - 1) * pageSize + pageItems.size).coerceAtLeast(from)
            Spacer(Modifier.height(8.dp))
            Text(
                LocalStrings.current.pagedTableShowingFormat(from, to, items.size),
                style = MaterialTheme.typography.bodySmall,
                color = AppColors.textMuted,
            )
        }
    }
}

/**
 * A single prev/next step button — web btn-primary geometry (4dp radius, inverse-
 * surface fill when active) so pagination reads as the same button family as the
 * rest of the app, not a bespoke pill shape.
 */
@Composable
fun PageStepButton(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    enabled: Boolean,
    contentDescription: String,
    onClick: () -> Unit,
) {
    val c = AppColors
    val shape = RoundedCornerShape(4.dp)
    Box(
        modifier = Modifier
            .size(40.dp)
            .clip(shape)
            .then(
                if (enabled) {
                    Modifier.background(c.surfaceInverse).clickable(onClick = onClick)
                } else {
                    Modifier.background(c.cardSubtle).border(1.dp, c.stroke, shape)
                },
            ),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            icon,
            contentDescription = contentDescription,
            tint = if (enabled) c.textInverse else c.textMuted,
            modifier = Modifier.size(20.dp),
        )
    }
}
