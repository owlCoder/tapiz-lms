package rs.tapizlabs.lms.admin.ui.institutions

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.HideImage
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.LocationCity
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.ShortText
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.components.Refreshable
import rs.tapizlabs.lms.admin.ui.components.SkeletonList
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
import rs.tapizlabs.lms.admin.ui.theme.SheetHeader
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.AdminInstitutionListChairsByDepartment200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminInstitutionListDepartmentsByFaculty200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListFacultiesByUniversity200ResponseInner
import rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner
import java.io.ByteArrayOutputStream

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
private fun adminSwitchColors() = SwitchDefaults.colors(
    checkedThumbColor = AppColors.onHero,
    checkedTrackColor = AppColors.hero,
    uncheckedThumbColor = AppColors.textSecondary,
    uncheckedTrackColor = AppColors.cardAlt,
    uncheckedBorderColor = AppColors.border,
)

/**
 * Nested drill-down: Universities → Faculties → Departments → Chairs. Uses
 * local state ([InstitutionsLevel]) rather than a NavHost — the tree is
 * shallow and fixed-depth, so this stays simpler than wiring routes/args.
 */
@OptIn(ExperimentalMaterial3Api::class)
private data class PendingDelete(val id: Int, val label: String, val kind: String)

@Composable
fun InstitutionsScreen(vm: InstitutionsViewModel = hiltViewModel(), onExit: () -> Unit = {}, onOverlayVisibleChange: (Boolean) -> Unit = {}) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var showCreateDialog by rememberSaveable { mutableStateOf(false) }
    var pendingDelete by remember { mutableStateOf<PendingDelete?>(null) }
    var deleteInProgress by remember { mutableStateOf(false) }

    LaunchedEffect(showCreateDialog, pendingDelete) {
        onOverlayVisibleChange(showCreateDialog || pendingDelete != null)
    }

    // No visible back arrow in sheet headers (design decision) — system back steps one
    // drill level up instead of dismissing the whole sheet while inside the hierarchy.
    androidx.activity.compose.BackHandler(enabled = state.level !is InstitutionsLevel.Universities) { vm.back() }

    BlurredBackdrop(blurred = showCreateDialog || pendingDelete != null) {
        // Directional drill transition: going deeper slides in from the right,
        // stepping back slides in from the left — mirrors the hierarchy.
        AnimatedContent(
            targetState = state.level,
            transitionSpec = {
                val dir = if (targetState.depth() >= initialState.depth()) 1 else -1
                (fadeIn(tween(200, delayMillis = 40)) + slideInHorizontally(tween(220, delayMillis = 40)) { dir * it / 6 }) togetherWith
                    (fadeOut(tween(100)) + slideOutHorizontally(tween(100)) { -dir * it / 6 })
            },
            label = "institutionsLevel",
        ) { level ->
        Column(
            modifier = Modifier
                .wrapContentHeight()
                ,
        ) {
            val title = when (level) {
                is InstitutionsLevel.Universities -> stringResource(R.string.institutions_title_universities)
                is InstitutionsLevel.Faculties -> level.university.name
                is InstitutionsLevel.Departments -> level.faculty.name
                is InstitutionsLevel.Chairs -> level.department.name
            }
            SheetHeader(icon = Icons.Filled.AccountBalance, title = title)
            Spacer(Modifier.height(Spacing.md))
            Button(
                onClick = { showCreateDialog = true },
                shape = RoundedCornerShape(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.size(6.dp))
                Text(stringResource(R.string.institutions_add), fontWeight = FontWeight.Bold)
            }
            when {
                state.isLoading -> SkeletonList(modifier = Modifier.padding(top = Spacing.sm))
                state.error != null -> Box(Modifier.fillMaxWidth().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                    Text(state.error.orEmpty(), color = AppColors.danger)
                }
                level.isEmpty(state) -> Box(Modifier.fillMaxWidth().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                    Text(level.emptyMessage(), color = AppColors.textSecondary)
                }
                else -> Refreshable(refreshing = state.refreshing, onRefresh = vm::refresh, modifier = Modifier.wrapContentHeight()) {
                    when (level) {
                        is InstitutionsLevel.Universities -> UniversityList(
                            state.universities,
                            onClick = vm::openFaculties,
                            onDelete = { uni -> pendingDelete = PendingDelete(uni.id.toInt(), uni.name, "univerzitet") },
                        )
                        is InstitutionsLevel.Faculties -> FacultyList(
                            state.faculties,
                            onClick = { vm.openDepartments(it) },
                            onDelete = { faculty -> pendingDelete = PendingDelete(faculty.id.toInt(), faculty.name, "fakultet") },
                            onLogoPicked = { faculty, base64 -> vm.uploadFacultyLogo(faculty.id.toInt(), base64) {} },
                            onDeleteLogo = { vm.deleteFacultyLogo(it.id.toInt()) {} },
                        )
                        is InstitutionsLevel.Departments -> DepartmentList(
                            state.departments,
                            onClick = { dept -> vm.openChairsFrom(level.faculty, dept) },
                            onToggleActive = { dept, active -> vm.toggleDepartmentActive(dept.id.toInt(), active) {} },
                        )
                        is InstitutionsLevel.Chairs -> ChairList(
                            state.chairs,
                            onToggleActive = { chair, active -> vm.toggleChairActive(chair.id.toInt(), active) {} },
                        )
                    }
                }
            }
        }
        }
    }

    rs.tapizlabs.lms.admin.ui.components.AdminConfirmDialog(
        visible = pendingDelete != null,
        onDismissRequest = { if (!deleteInProgress) pendingDelete = null },
    ) {
        val target = pendingDelete
        Column(modifier = Modifier.fillMaxWidth().padding(vertical = 12.dp)) {
            Text(stringResource(R.string.institutions_delete_dialog_title, target?.kind ?: ""), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.sm))
            Text(
                target?.let { stringResource(R.string.institutions_delete_confirm_message, it.label) } ?: "",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(
                    onClick = { pendingDelete = null },
                    enabled = !deleteInProgress,
                    colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                    modifier = Modifier.weight(1f),
                ) { Text(stringResource(R.string.common_cancel)) }
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.danger.copy(alpha = 0.16f), contentColor = AppColors.danger),
                    shape = RoundedCornerShape(16.dp),
                    enabled = !deleteInProgress,
                    modifier = Modifier.weight(2f),
                    onClick = {
                        val current = target ?: return@Button
                        deleteInProgress = true
                        when (current.kind) {
                            "univerzitet" -> vm.deleteUniversity(current.id) { deleteInProgress = false; pendingDelete = null }
                            else -> vm.deleteFaculty(current.id) { deleteInProgress = false; pendingDelete = null }
                        }
                    },
                ) {
                    if (deleteInProgress) {
                        CircularProgressIndicator(modifier = Modifier.size(16.dp), color = AppColors.danger, strokeWidth = 2.dp)
                    } else {
                        Icon(Icons.Filled.Delete, contentDescription = null, modifier = Modifier.size(16.dp))
                    }
                    Spacer(Modifier.size(6.dp))
                    Text(stringResource(R.string.institutions_delete_confirm_button), fontWeight = FontWeight.Bold)
                }
            }
        }
    }

    when (val level = state.level) {
        is InstitutionsLevel.Universities -> UniversityFormDialog(
            visible = showCreateDialog,
            onDismiss = { showCreateDialog = false },
            error = state.formError,
            inProgress = state.formInProgress,
            onSave = { name, shortName, city -> vm.createUniversity(name, shortName, city) { showCreateDialog = false } },
        )
        is InstitutionsLevel.Faculties -> FacultyFormDialog(
            visible = showCreateDialog,
            onDismiss = { showCreateDialog = false },
            error = state.formError,
            inProgress = state.formInProgress,
            onSave = { name, shortName, city -> vm.createFaculty(level.university.id.toInt(), name, shortName, city) { showCreateDialog = false } },
        )
        is InstitutionsLevel.Departments -> NameFormDialog(
            visible = showCreateDialog,
            title = stringResource(R.string.institutions_new_department_title),
            onDismiss = { showCreateDialog = false },
            error = state.formError,
            inProgress = state.formInProgress,
            onSave = { name, shortName -> vm.createDepartment(level.faculty.id.toInt(), name, shortName) { showCreateDialog = false } },
        )
        is InstitutionsLevel.Chairs -> NameFormDialog(
            visible = showCreateDialog,
            title = stringResource(R.string.institutions_new_chair_title),
            onDismiss = { showCreateDialog = false },
            error = state.formError,
            inProgress = state.formInProgress,
            onSave = { name, shortName -> vm.createChair(level.department.id.toInt(), name, shortName) { showCreateDialog = false } },
        )
    }
}

private fun InstitutionsLevel.depth(): Int = when (this) {
    is InstitutionsLevel.Universities -> 0
    is InstitutionsLevel.Faculties -> 1
    is InstitutionsLevel.Departments -> 2
    is InstitutionsLevel.Chairs -> 3
}

private fun InstitutionsLevel.isEmpty(state: InstitutionsUiState): Boolean = when (this) {
    is InstitutionsLevel.Universities -> state.universities.isEmpty()
    is InstitutionsLevel.Faculties -> state.faculties.isEmpty()
    is InstitutionsLevel.Departments -> state.departments.isEmpty()
    is InstitutionsLevel.Chairs -> state.chairs.isEmpty()
}

@Composable
private fun InstitutionsLevel.emptyMessage(): String = when (this) {
    is InstitutionsLevel.Universities -> stringResource(R.string.institutions_empty_universities)
    is InstitutionsLevel.Faculties -> stringResource(R.string.institutions_empty_faculties)
    is InstitutionsLevel.Departments -> stringResource(R.string.institutions_empty_departments)
    is InstitutionsLevel.Chairs -> stringResource(R.string.institutions_empty_chairs)
}

@Composable
private fun UniversityList(
    items: List<InstitutionListUniversities200ResponseInner>,
    onClick: (InstitutionListUniversities200ResponseInner) -> Unit,
    onDelete: (InstitutionListUniversities200ResponseInner) -> Unit,
) {
    LazyColumn(contentPadding = PaddingValues(top = Spacing.sm, bottom = NavBarClearance), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        items(items, key = { it.id }) { uni ->
            RowCard(
                title = uni.name,
                subtitle = listOfNotNull(uni.shortName, uni.city).joinToString(" · "),
                onClick = { onClick(uni) },
                onDelete = { onDelete(uni) },
            )
        }
    }
}

@Composable
private fun FacultyList(
    items: List<InstitutionListFacultiesByUniversity200ResponseInner>,
    onClick: (InstitutionListFacultiesByUniversity200ResponseInner) -> Unit,
    onDelete: (InstitutionListFacultiesByUniversity200ResponseInner) -> Unit,
    onLogoPicked: (InstitutionListFacultiesByUniversity200ResponseInner, String) -> Unit,
    onDeleteLogo: (InstitutionListFacultiesByUniversity200ResponseInner) -> Unit,
) {
    val context = LocalContext.current
    var pendingLogoTarget by remember { mutableStateOf<InstitutionListFacultiesByUniversity200ResponseInner?>(null) }
    val pickMedia = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        val target = pendingLogoTarget
        pendingLogoTarget = null
        if (uri == null || target == null) return@rememberLauncherForActivityResult
        val bytes = context.contentResolver.openInputStream(uri)?.use { input ->
            val buffer = ByteArrayOutputStream()
            input.copyTo(buffer)
            buffer.toByteArray()
        }
        if (bytes != null) {
            val base64 = android.util.Base64.encodeToString(bytes, android.util.Base64.NO_WRAP)
            onLogoPicked(target, base64)
        }
    }

    LazyColumn(contentPadding = PaddingValues(top = Spacing.sm, bottom = NavBarClearance), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        items(items, key = { it.id }) { faculty ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(AppColors.card)
                    .border(1.dp, AppColors.border, RoundedCornerShape(16.dp))
                    .clickable { onClick(faculty) }
                    .padding(horizontal = Spacing.lg, vertical = Spacing.md),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(faculty.name, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(faculty.shortName, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                IconButton(onClick = { pendingLogoTarget = faculty; pickMedia.launch("image/*") }) {
                    Icon(Icons.Filled.Image, contentDescription = stringResource(R.string.institutions_set_logo), tint = AppColors.hero, modifier = Modifier.size(20.dp))
                }
                if (faculty.logoUrl != null) {
                    IconButton(onClick = { onDeleteLogo(faculty) }) {
                        Icon(Icons.Filled.HideImage, contentDescription = stringResource(R.string.institutions_delete_logo), tint = AppColors.textSecondary, modifier = Modifier.size(20.dp))
                    }
                }
                IconButton(onClick = { onDelete(faculty) }) {
                    Icon(Icons.Filled.Delete, contentDescription = stringResource(R.string.institutions_delete_cd), tint = AppColors.danger, modifier = Modifier.size(20.dp))
                }
                Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = AppColors.textSecondary)
            }
        }
    }
}

@Composable
private fun DepartmentList(
    items: List<AdminInstitutionListDepartmentsByFaculty200ResponseInner>,
    onClick: (AdminInstitutionListDepartmentsByFaculty200ResponseInner) -> Unit,
    onToggleActive: (AdminInstitutionListDepartmentsByFaculty200ResponseInner, Boolean) -> Unit,
) {
    LazyColumn(contentPadding = PaddingValues(top = Spacing.sm, bottom = NavBarClearance), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        items(items, key = { it.id }) { dept ->
            ArchivableRow(
                title = dept.name,
                subtitle = dept.shortName,
                isActive = dept.isActive != false,
                onClick = { onClick(dept) },
                onToggleActive = { onToggleActive(dept, it) },
            )
        }
    }
}

@Composable
private fun ChairList(
    items: List<AdminInstitutionListChairsByDepartment200ResponseInner>,
    onToggleActive: (AdminInstitutionListChairsByDepartment200ResponseInner, Boolean) -> Unit,
) {
    LazyColumn(contentPadding = PaddingValues(top = Spacing.sm, bottom = NavBarClearance), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        items(items, key = { it.id }) { chair ->
            ArchivableRow(
                title = chair.name,
                subtitle = chair.shortName,
                isActive = chair.isActive != false,
                onClick = {},
                onToggleActive = { onToggleActive(chair, it) },
            )
        }
    }
}

@Composable
private fun RowCard(title: String, subtitle: String?, onClick: () -> Unit, onDelete: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = Spacing.lg, vertical = Spacing.md),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (!subtitle.isNullOrBlank()) Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        IconButton(onClick = onDelete) {
            Icon(Icons.Filled.Delete, contentDescription = stringResource(R.string.institutions_delete_cd), tint = AppColors.danger, modifier = Modifier.size(20.dp))
        }
        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = AppColors.textSecondary)
    }
}

@Composable
private fun ArchivableRow(title: String, subtitle: String?, isActive: Boolean, onClick: () -> Unit, onToggleActive: (Boolean) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(Spacing.lg),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (!subtitle.isNullOrBlank()) Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Text(if (isActive) stringResource(R.string.institutions_status_active) else stringResource(R.string.institutions_status_archived), style = MaterialTheme.typography.labelSmall, color = AppColors.textSecondary, maxLines = 1)
        Spacer(Modifier.width(Spacing.sm))
        Switch(checked = isActive, onCheckedChange = onToggleActive, colors = adminSwitchColors())
    }
}

@Composable
private fun UniversityFormDialog(visible: Boolean, onDismiss: () -> Unit, error: String?, inProgress: Boolean, onSave: (String, String, String?) -> Unit) {
    NameShortNameCityDialog(visible, stringResource(R.string.institutions_new_university_title), onDismiss, error, inProgress, onSave)
}

@Composable
private fun FacultyFormDialog(visible: Boolean, onDismiss: () -> Unit, error: String?, inProgress: Boolean, onSave: (String, String, String?) -> Unit) {
    NameShortNameCityDialog(visible, stringResource(R.string.institutions_new_faculty_title), onDismiss, error, inProgress, onSave)
}

@Composable
private fun NameShortNameCityDialog(visible: Boolean, title: String, onDismiss: () -> Unit, error: String?, inProgress: Boolean, onSave: (String, String, String?) -> Unit) {
    var name by rememberSaveable { mutableStateOf("") }
    var shortName by rememberSaveable { mutableStateOf("") }
    var city by rememberSaveable { mutableStateOf("") }
    AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            rs.tapizlabs.lms.admin.ui.theme.SheetHeader(
                icon = Icons.Filled.AccountBalance,
                title = title,
                subtitle = stringResource(R.string.institutions_form_name_short_city_subtitle),

            )
            Spacer(Modifier.height(16.dp))
            OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text(stringResource(R.string.common_name_label)) }, leadingIcon = { Icon(Icons.Filled.AccountBalance, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(16.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(value = shortName, onValueChange = { shortName = it }, label = { Text(stringResource(R.string.institutions_short_name_label)) }, leadingIcon = { Icon(Icons.Filled.ShortText, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(16.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text(stringResource(R.string.institutions_city_label)) }, leadingIcon = { Icon(Icons.Filled.LocationCity, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(16.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            if (error != null) {
                Spacer(Modifier.height(Spacing.sm))
                Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
            }
            Spacer(Modifier.height(Spacing.md))
            Button(
                enabled = !inProgress && name.isNotBlank() && shortName.isNotBlank(),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                onClick = { onSave(name, shortName, city.ifBlank { null }) },
            ) {
                if (inProgress) {
                    CircularProgressIndicator(color = AppColors.onHero, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                } else {
                    Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(stringResource(R.string.common_save), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun NameFormDialog(visible: Boolean, title: String, onDismiss: () -> Unit, error: String?, inProgress: Boolean, onSave: (String, String?) -> Unit) {
    var name by rememberSaveable { mutableStateOf("") }
    var shortName by rememberSaveable { mutableStateOf("") }
    AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            rs.tapizlabs.lms.admin.ui.theme.SheetHeader(
                icon = Icons.Filled.AccountBalance,
                title = title,
                subtitle = stringResource(R.string.institutions_form_name_short_subtitle),

            )
            Spacer(Modifier.height(16.dp))
            OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text(stringResource(R.string.common_name_label)) }, leadingIcon = { Icon(Icons.Filled.AccountBalance, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(16.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(value = shortName, onValueChange = { shortName = it }, label = { Text(stringResource(R.string.institutions_short_name_optional_label)) }, leadingIcon = { Icon(Icons.Filled.ShortText, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(16.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            if (error != null) {
                Spacer(Modifier.height(Spacing.sm))
                Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
            }
            Spacer(Modifier.height(Spacing.md))
            Button(
                enabled = !inProgress && name.isNotBlank(),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                onClick = { onSave(name, shortName.ifBlank { null }) },
            ) {
                if (inProgress) {
                    CircularProgressIndicator(color = AppColors.onHero, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                } else {
                    Icon(Icons.Filled.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(stringResource(R.string.common_save), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
