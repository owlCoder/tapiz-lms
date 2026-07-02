package rs.tapizlabs.lms.ui.subjects

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.Campaign
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import rs.tapizlabs.lms.core.DateFormat
import rs.tapizlabs.lms.data.model.PostAttachment
import rs.tapizlabs.lms.data.model.PostSummary
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.components.clickableNoRipple

/**
 * One subject post: title + preview text, the publish date, and any attachments
 * as tappable rows. Attachments resolve a signed URL and open in an external
 * viewer/browser (posts return a URL, unlike materials which stream bytes).
 */
@Composable
internal fun PostRow(
    post: PostSummary,
    downloading: Set<Int>,
    onOpenAttachment: (PostAttachment) -> Unit,
) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(12.dp)).background(AppColors.accentSoft),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Outlined.Campaign, contentDescription = null, tint = AppColors.primary) }
                Column(Modifier.padding(start = 14.dp).weight(1f)) {
                    Text(post.title.ifBlank { strings.postDefaultTitle }, style = MaterialTheme.typography.titleMedium, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 2)
                    val date = DateFormat.dateTime(post.publishAt ?: post.createdAt)
                    if (date.isNotBlank()) {
                        Text(date, style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
                    }
                }
            }
            post.contentPreview.takeIf { it.isNotBlank() }?.let {
                Text(
                    it,
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                    modifier = Modifier.padding(top = 10.dp),
                )
            }
            post.attachments.forEach { att ->
                PostAttachmentRow(
                    att = att,
                    isDownloading = att.id in downloading,
                    onClick = { onOpenAttachment(att) },
                )
            }
        }
    }
}

@Composable
private fun PostAttachmentRow(att: PostAttachment, isDownloading: Boolean, onClick: () -> Unit) {
    val strings = LocalStrings.current
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 10.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.cardSubtle)
            .clickableNoRipple { if (!isDownloading) onClick() }
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.AttachFile, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(18.dp))
        Column(Modifier.padding(start = 10.dp).weight(1f)) {
            Text(
                att.fileName.ifBlank { strings.attachmentDefaultName },
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textPrimary,
                maxLines = 1,
            )
            att.size?.let {
                Text(formatBytes(it), style = MaterialTheme.typography.labelSmall, color = AppColors.textMuted)
            }
        }
        if (isDownloading) {
            CircularProgressIndicator(color = AppColors.primary, strokeWidth = 2.dp, modifier = Modifier.size(18.dp))
        } else {
            Icon(Icons.Outlined.Download, contentDescription = strings.attachmentOpenDescription, tint = AppColors.textMuted, modifier = Modifier.size(20.dp))
        }
    }
}

@Composable
internal fun PostsContent(
    posts: List<PostSummary>,
    downloading: Set<Int>,
    onOpenAttachment: (PostAttachment) -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp), modifier = Modifier.fillMaxWidth()) {
        posts.forEach { post -> PostRow(post = post, downloading = downloading, onOpenAttachment = onOpenAttachment) }
    }
}
