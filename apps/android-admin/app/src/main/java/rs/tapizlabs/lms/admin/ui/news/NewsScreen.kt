package rs.tapizlabs.lms.admin.ui.news

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Article
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Save
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.core.DateFormat
import rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.components.SkeletonList
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.SheetHeader
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.NewsListPublic200ResponseInner

@Composable
private fun adminTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border,
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedContainerColor = AppColors.card,
    unfocusedContainerColor = AppColors.card,
    focusedTextColor = AppColors.textPrimary,
    unfocusedTextColor = AppColors.textPrimary,
    cursorColor = AppColors.hero,
)

@Composable
fun NewsScreen(vm: NewsViewModel = hiltViewModel(), onBack: () -> Unit = {}) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val anyOverlayOpen = state.showCreate || state.editing != null || state.pendingDelete != null

    BlurredBackdrop(blurred = anyOverlayOpen) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = Spacing.xxl),
        ) {
            SheetHeader(icon = Icons.AutoMirrored.Filled.Article, title = "Vesti")
            Spacer(Modifier.height(Spacing.md))
            Button(
                onClick = vm::startCreate,
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.size(6.dp))
                Text("Nova vest", fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(Spacing.lg))
            when {
                state.isLoading -> SkeletonList(modifier = Modifier.padding(top = Spacing.sm))
                state.error != null -> Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                    Text(state.error.orEmpty(), color = AppColors.danger)
                }
                state.items.isEmpty() -> Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                    Text("Nema vesti.", color = AppColors.textSecondary)
                }
                else -> LazyColumn(
                    contentPadding = PaddingValues(bottom = NavBarClearance),
                    verticalArrangement = Arrangement.spacedBy(Spacing.md),
                ) {
                    items(state.items, key = { it.id }) { news ->
                        NewsCard(news, onEdit = { vm.startEdit(news) }, onDelete = { vm.requestDelete(news) })
                    }
                }
            }
        }
    }

    NewsFormDialog(
        visible = state.showCreate || state.editing != null,
        existing = state.editing,
        error = state.saveError,
        inProgress = state.saveInProgress,
        onDismiss = vm::dismissForm,
        onCreate = vm::create,
        onUpdate = vm::update,
    )

    AdminBottomSheet(visible = state.pendingDelete != null, onDismissRequest = { vm.requestDelete(null) }) {
        Column(modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp)) {
            Text("Obriši vest", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.sm))
            Text(
                state.pendingDelete?.let { "Da li sigurno želiš da obrišeš \"${it.title}\"?" } ?: "",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(
                    onClick = { vm.requestDelete(null) },
                    colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                    modifier = Modifier.weight(1f),
                ) { Text("Otkaži") }
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.danger.copy(alpha = 0.16f), contentColor = AppColors.danger),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    onClick = { val news = state.pendingDelete ?: return@Button; vm.delete(news.id) },
                ) {
                    Icon(Icons.Filled.Delete, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text("Obriši", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun NewsCard(news: NewsListPublic200ResponseInner, onEdit: () -> Unit, onDelete: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .clickable(onClick = onEdit)
            .padding(Spacing.lg),
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Top) {
            Text(news.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold, color = AppColors.textPrimary, modifier = Modifier.weight(1f))
            Spacer(Modifier.height(Spacing.sm))
            StatusPill(published = news.published)
        }
        Spacer(Modifier.height(Spacing.sm))
        Text(news.summary, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 2, overflow = TextOverflow.Ellipsis)
        Spacer(Modifier.height(Spacing.sm))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text(DateFormat.dateTime(news.createdAt), style = MaterialTheme.typography.labelSmall, color = AppColors.textSecondary)
            TextButton(onClick = onDelete) { Text("Obriši", color = AppColors.danger) }
        }
    }
}

@Composable
private fun StatusPill(published: Boolean) {
    val tint = if (published) AppColors.hero else AppColors.textSecondary
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(tint.copy(alpha = 0.16f))
            .padding(horizontal = Spacing.md, vertical = Spacing.xs),
    ) {
        Text(
            if (published) "Objavljeno" else "Nacrt",
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.SemiBold,
            color = tint,
        )
    }
}

@Composable
private fun NewsFormDialog(
    visible: Boolean,
    existing: NewsListPublic200ResponseInner?,
    error: String?,
    inProgress: Boolean,
    onDismiss: () -> Unit,
    onCreate: (String, String, String, Boolean) -> Unit,
    onUpdate: (Int, String, String, String, Boolean) -> Unit,
) {
    var title by rememberSaveable(existing) { mutableStateOf(existing?.title ?: "") }
    var summary by rememberSaveable(existing) { mutableStateOf(existing?.summary ?: "") }
    var body by rememberSaveable(existing) { mutableStateOf(existing?.contentMarkdown ?: "") }
    var published by rememberSaveable(existing) { mutableStateOf(existing?.published ?: false) }

    AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            Text(
                if (existing == null) "Nova vest" else "Izmeni vest",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
            )
            Spacer(Modifier.height(Spacing.md))
            OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Naslov") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(value = summary, onValueChange = { summary = it }, label = { Text("Kratak opis") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(value = body, onValueChange = { body = it }, label = { Text("Sadržaj") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth().heightIn(min = 100.dp))
            Spacer(Modifier.height(Spacing.sm))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(
                    checked = published,
                    onCheckedChange = { published = it },
                    colors = CheckboxDefaults.colors(checkedColor = AppColors.hero, checkmarkColor = AppColors.onHero, uncheckedColor = AppColors.textSecondary),
                )
                Text("Objavljeno", color = AppColors.textPrimary)
            }
            if (error != null) {
                Spacer(Modifier.height(Spacing.sm))
                Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
            }
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(
                    onClick = onDismiss,
                    colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                    modifier = Modifier.weight(1f),
                ) { Text("Otkaži") }
                Button(
                    enabled = !inProgress && title.isNotBlank() && summary.isNotBlank() && body.isNotBlank(),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                    onClick = {
                        if (existing == null) onCreate(title, summary, body, published) else onUpdate(existing.id, title, summary, body, published)
                    },
                ) {
                    if (inProgress) {
                        CircularProgressIndicator(color = AppColors.onHero, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                    } else {
                        Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Sačuvaj", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}
