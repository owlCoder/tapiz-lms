package rs.tapizlabs.lms.admin.ui.institutions

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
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
@Composable
fun InstitutionsScreen(vm: InstitutionsViewModel = hiltViewModel(), onExit: () -> Unit = {}) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var showCreateDialog by rememberSaveable { mutableStateOf(false) }

    val title = when (val level = state.level) {
        is InstitutionsLevel.Universities -> "Univerziteti"
        is InstitutionsLevel.Faculties -> level.university.name
        is InstitutionsLevel.Departments -> level.faculty.name
        is InstitutionsLevel.Chairs -> level.department.name
    }

    AdminGlowBackground {
        Scaffold(
            containerColor = Color.Transparent,
            topBar = {
                TopAppBar(
                    title = { Text(title, style = MaterialTheme.typography.titleLarge, color = AppColors.textPrimary) },
                    navigationIcon = {
                        IconButton(onClick = { if (!vm.back()) onExit() }) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Nazad", tint = AppColors.textPrimary)
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = Color.Transparent,
                        titleContentColor = AppColors.textPrimary,
                    ),
                )
            },
            floatingActionButton = {
                FloatingActionButton(onClick = { showCreateDialog = true }, containerColor = AppColors.hero, contentColor = AppColors.onHero) {
                    Icon(Icons.Filled.Add, contentDescription = "Dodaj")
                }
            },
        ) { padding ->
            Box(modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = Spacing.xxl)) {
                when {
                    state.isLoading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = AppColors.hero)
                    }
                    state.error != null -> Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
                        Text(state.error.orEmpty(), color = AppColors.danger)
                    }
                    else -> when (val level = state.level) {
                        is InstitutionsLevel.Universities -> UniversityList(state.universities, onClick = vm::openFaculties, onDelete = { vm.deleteUniversity(it) {} })
                        is InstitutionsLevel.Faculties -> FacultyList(
                            state.faculties,
                            onClick = { vm.openDepartments(it) },
                            onDelete = { vm.deleteFaculty(it) {} },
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

    if (showCreateDialog) {
        when (val level = state.level) {
            is InstitutionsLevel.Universities -> UniversityFormDialog(
                onDismiss = { showCreateDialog = false },
                error = state.formError,
                inProgress = state.formInProgress,
                onSave = { name, shortName, city -> vm.createUniversity(name, shortName, city) { showCreateDialog = false } },
            )
            is InstitutionsLevel.Faculties -> FacultyFormDialog(
                onDismiss = { showCreateDialog = false },
                error = state.formError,
                inProgress = state.formInProgress,
                onSave = { name, shortName, city -> vm.createFaculty(level.university.id.toInt(), name, shortName, city) { showCreateDialog = false } },
            )
            is InstitutionsLevel.Departments -> NameFormDialog(
                title = "Novi odsek",
                onDismiss = { showCreateDialog = false },
                error = state.formError,
                inProgress = state.formInProgress,
                onSave = { name, shortName -> vm.createDepartment(level.faculty.id.toInt(), name, shortName) { showCreateDialog = false } },
            )
            is InstitutionsLevel.Chairs -> NameFormDialog(
                title = "Nova katedra",
                onDismiss = { showCreateDialog = false },
                error = state.formError,
                inProgress = state.formInProgress,
                onSave = { name, shortName -> vm.createChair(level.department.id.toInt(), name, shortName) { showCreateDialog = false } },
            )
        }
    }
}

@Composable
private fun UniversityList(
    items: List<InstitutionListUniversities200ResponseInner>,
    onClick: (InstitutionListUniversities200ResponseInner) -> Unit,
    onDelete: (Int) -> Unit,
) {
    LazyColumn(contentPadding = PaddingValues(vertical = Spacing.sm), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        items(items, key = { it.id }) { uni ->
            RowCard(
                title = uni.name,
                subtitle = listOfNotNull(uni.shortName, uni.city).joinToString(" · "),
                onClick = { onClick(uni) },
                onDelete = { onDelete(uni.id.toInt()) },
            )
        }
    }
}

@Composable
private fun FacultyList(
    items: List<InstitutionListFacultiesByUniversity200ResponseInner>,
    onClick: (InstitutionListFacultiesByUniversity200ResponseInner) -> Unit,
    onDelete: (Int) -> Unit,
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

    LazyColumn(contentPadding = PaddingValues(vertical = Spacing.sm), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
        items(items, key = { it.id }) { faculty ->
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(AppColors.card)
                    .border(1.dp, AppColors.border, RoundedCornerShape(16.dp))
                    .padding(Spacing.lg),
            ) {
                Row(modifier = Modifier.fillMaxWidth().clickable { onClick(faculty) }, verticalAlignment = Alignment.CenterVertically) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(faculty.name, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                        Text(faculty.shortName, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                    }
                    Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = AppColors.textSecondary)
                }
                Spacer(Modifier.height(Spacing.sm))
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                    TextButton(onClick = { pendingLogoTarget = faculty; pickMedia.launch("image/*") }) {
                        Text("Postavi logo", color = AppColors.hero)
                    }
                    if (faculty.logoUrl != null) {
                        TextButton(onClick = { onDeleteLogo(faculty) }) { Text("Obriši logo", color = AppColors.textSecondary) }
                    }
                    TextButton(onClick = { onDelete(faculty.id.toInt()) }) {
                        Text("Obriši", color = AppColors.danger)
                    }
                }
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
    LazyColumn(contentPadding = PaddingValues(vertical = Spacing.sm), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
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
    LazyColumn(contentPadding = PaddingValues(vertical = Spacing.sm), verticalArrangement = Arrangement.spacedBy(Spacing.md)) {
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
            .padding(Spacing.lg),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
            if (!subtitle.isNullOrBlank()) Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }
        IconButton(onClick = onDelete) {
            Icon(Icons.Filled.Delete, contentDescription = "Obriši", tint = AppColors.danger)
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
            Text(title, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
            if (!subtitle.isNullOrBlank()) Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }
        Text(if (isActive) "Aktivno" else "Arhivirano", style = MaterialTheme.typography.labelSmall, color = AppColors.textSecondary)
        Spacer(Modifier.height(Spacing.sm))
        Switch(checked = isActive, onCheckedChange = onToggleActive, colors = adminSwitchColors())
    }
}

@Composable
private fun UniversityFormDialog(onDismiss: () -> Unit, error: String?, inProgress: Boolean, onSave: (String, String, String?) -> Unit) {
    NameShortNameCityDialog("Novi univerzitet", onDismiss, error, inProgress, onSave)
}

@Composable
private fun FacultyFormDialog(onDismiss: () -> Unit, error: String?, inProgress: Boolean, onSave: (String, String, String?) -> Unit) {
    NameShortNameCityDialog("Novi fakultet", onDismiss, error, inProgress, onSave)
}

@Composable
private fun NameShortNameCityDialog(title: String, onDismiss: () -> Unit, error: String?, inProgress: Boolean, onSave: (String, String, String?) -> Unit) {
    var name by rememberSaveable { mutableStateOf("") }
    var shortName by rememberSaveable { mutableStateOf("") }
    var city by rememberSaveable { mutableStateOf("") }
    AlertDialog(
        containerColor = AppColors.card,
        titleContentColor = AppColors.textPrimary,
        textContentColor = AppColors.textSecondary,
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column {
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Naziv") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(Spacing.sm))
                OutlinedTextField(value = shortName, onValueChange = { shortName = it }, label = { Text("Skraćeni naziv") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(Spacing.sm))
                OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("Grad (opciono)") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                if (error != null) {
                    Spacer(Modifier.height(Spacing.sm))
                    Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
                }
            }
        },
        confirmButton = {
            Button(
                enabled = !inProgress && name.isNotBlank() && shortName.isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                onClick = { onSave(name, shortName, city.ifBlank { null }) },
            ) {
                if (inProgress) CircularProgressIndicator(color = AppColors.onHero, modifier = Modifier.padding(Spacing.xs)) else Text("Sačuvaj", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži", color = AppColors.textSecondary) } },
    )
}

@Composable
private fun NameFormDialog(title: String, onDismiss: () -> Unit, error: String?, inProgress: Boolean, onSave: (String, String?) -> Unit) {
    var name by rememberSaveable { mutableStateOf("") }
    var shortName by rememberSaveable { mutableStateOf("") }
    AlertDialog(
        containerColor = AppColors.card,
        titleContentColor = AppColors.textPrimary,
        textContentColor = AppColors.textSecondary,
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column {
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Naziv") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(Spacing.sm))
                OutlinedTextField(value = shortName, onValueChange = { shortName = it }, label = { Text("Skraćeni naziv (opciono)") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                if (error != null) {
                    Spacer(Modifier.height(Spacing.sm))
                    Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
                }
            }
        },
        confirmButton = {
            Button(
                enabled = !inProgress && name.isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                onClick = { onSave(name, shortName.ifBlank { null }) },
            ) {
                if (inProgress) CircularProgressIndicator(color = AppColors.onHero, modifier = Modifier.padding(Spacing.xs)) else Text("Sačuvaj", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži", color = AppColors.textSecondary) } },
    )
}
