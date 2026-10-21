package rs.tapizlabs.lms.ui.components

import android.graphics.Typeface
import androidx.core.text.htmlEncode
import android.text.Html
import android.text.style.StyleSpan
import android.text.style.URLSpan
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import rs.tapizlabs.lms.ui.theme.AppColors

/** Wrap plain editor input so entities and literal < / > survive rendering and later edits. */
internal fun plainTextAsHtml(content: String): String = "<p>${content.htmlEncode().replace("\n", "<br>")}</p>"

/** Keeps basic formatting and links readable without embedding a web editor/runtime. */
@Composable
fun HtmlText(content: String) {
    val linkColor = AppColors.link
    val text = remember(content, linkColor) {
        if (!Regex("<[a-zA-Z!/][^>]*>").containsMatchIn(content)) AnnotatedString(content)
        else {
            val html = Html.fromHtml(content, Html.FROM_HTML_MODE_LEGACY)
            val builder = AnnotatedString.Builder(html.toString())
            html.getSpans(0, html.length, StyleSpan::class.java).forEach { span ->
                val style = SpanStyle(
                    fontWeight = if (span.style and Typeface.BOLD != 0) FontWeight.Bold else FontWeight.Normal,
                    fontStyle = if (span.style and Typeface.ITALIC != 0) FontStyle.Italic else FontStyle.Normal,
                )
                builder.addStyle(style, html.getSpanStart(span), html.getSpanEnd(span))
            }
            html.getSpans(0, html.length, URLSpan::class.java).forEach { span ->
                val scheme = runCatching { java.net.URI(span.url).scheme?.lowercase() }.getOrNull()
                if (scheme in setOf("https", "http", "mailto")) builder.addLink(
                    LinkAnnotation.Url(span.url, TextLinkStyles(SpanStyle(color = linkColor, textDecoration = TextDecoration.Underline))),
                    html.getSpanStart(span), html.getSpanEnd(span),
                )
            }
            builder.toAnnotatedString()
        }
    }
    Text(text, style = MaterialTheme.typography.bodyLarge, color = AppColors.textPrimary)
}
