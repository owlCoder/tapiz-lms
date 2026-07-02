package rs.tapizlabs.lms.admin.ui.users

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
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.AdminUserListAssistants200ResponseDataInner
import rs.tapizlms.sdk.generated.models.AdminUserListManagers200ResponseInner
import rs.tapizlms.sdk.generated.models.AdminUserListStudents200ResponseDataInner

@Composable
private fun adminTextFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = AppColors.hero,
    unfocusedBorderColor = AppColors.border,
    focusedLabelColor = AppColors.hero,
    unfocusedLabelColor = AppColors.textSecondary,
    focusedPlaceholderColor = AppColors.textSecondary,
    unfocusedPlaceholderColor = AppColors.textSecondary,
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

@Composable
fun UsersScreen(vm: UsersViewModel = hiltViewModel()) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var showCreateManager by rememberSaveable { mutableStateOf(false) }

    AdminGlowBackground {
        Scaffold(
            containerColor = Color.Transparent,
            floatingActionButton = {
                if (state.tab == 2) {
                    FloatingActionButton(onClick = { showCreateManager = true }, containerColor = AppColors.hero, contentColor = AppColors.onHero) {
                        Icon(Icons.Filled.Add, contentDescription = "Novi menadžer")
                    }
                }
            },
        ) { padding ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding)
                    .systemBarsPadding()
                    .padding(horizontal = Spacing.xxl),
            ) {
                Spacer(Modifier.height(Spacing.xxl))
                Text("Korisnici", style = MaterialTheme.typography.displayMedium, color = AppColors.textPrimary)
                Spacer(Modifier.height(Spacing.lg))
                TabStrip(
                    tabs = listOf("Asistenti", "Studenti", "Menadžeri"),
                    selected = state.tab,
                    onSelect = vm::selectTab,
                )
                Spacer(Modifier.height(Spacing.md))
                when (state.tab) {
                    0 -> AssistantsTab(state, vm)
                    1 -> StudentsTab(state, vm)
                    else -> ManagersTab(state, vm)
                }
            }
        }
    }

    if (showCreateManager) {
        ManagerFormDialog(
            title = "Novi menadžer",
            error = state.actionError,
            inProgress = state.actionInProgress,
            onDismiss = { showCreateManager = false; vm.clearActionError() },
            onSave = { facultyId, email, first, last, password ->
                vm.createManager(facultyId, email, first, last, password.ifBlank { "Tapiz123!" }) { ok -> if (ok) showCreateManager = false }
            },
        )
    }

    state.resetPasswordResult?.let { temp ->
        TemporaryPasswordDialog(password = temp, onDismiss = vm::dismissResetPasswordResult)
    }
}

@Composable
private fun TabStrip(tabs: List<String>, selected: Int, onSelect: (Int) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(999.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(999.dp))
            .padding(Spacing.xs),
        horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        tabs.forEachIndexed { index, title ->
            val active = selected == index
            Box(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(999.dp))
                    .background(if (active) AppColors.hero else Color.Transparent)
                    .clickable { onSelect(index) }
                    .padding(vertical = Spacing.sm),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    title,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = if (active) AppColors.onHero else AppColors.textSecondary,
                )
            }
        }
    }
}

@Composable
private fun SearchField(value: String, onValueChange: (String) -> Unit, onSearch: () -> Unit) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        placeholder = { Text("Pretraga…") },
        singleLine = true,
        shape = RoundedCornerShape(14.dp),
        colors = adminTextFieldColors(),
        modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm),
        keyboardActions = KeyboardActions(onSearch = { onSearch() }),
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
    )
}

@Composable
private fun AssistantsTab(state: UsersUiState, vm: UsersViewModel) {
    var editing by rememberSaveable { mutableStateOf<AdminUserListAssistants200ResponseDataInner?>(null) }

    Column(modifier = Modifier.fillMaxSize()) {
        SearchField(state.assistantsSearch, vm::onAssistantsSearchChange) { vm.loadAssistants() }
        when {
            state.assistantsLoading -> LoadingBox()
            state.assistantsError != null -> ErrorBox(state.assistantsError)
            else -> LazyColumn(contentPadding = PaddingValues(bottom = Spacing.xxxl), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                items(state.assistants, key = { it.id }) { a ->
                    UserRow(
                        title = "${a.firstName} ${a.lastName}",
                        subtitle = a.email,
                        isActive = a.isActive,
                        onClick = { editing = a },
                        onToggleActive = { vm.toggleAssistantActive(a.id, it) },
                    )
                }
                item {
                    PagerRow(page = state.assistantsPage, totalPages = state.assistantsTotalPages, onPage = { vm.loadAssistants(page = it) })
                }
            }
        }
    }

    editing?.let { assistant ->
        InstitutionReassignDialog(
            title = "Institucija — ${assistant.firstName} ${assistant.lastName}",
            universities = state.universities,
            error = state.actionError,
            inProgress = state.actionInProgress,
            onDismiss = { editing = null; vm.clearActionError() },
            onSave = { universityId, facultyId ->
                vm.updateAssistantInstitution(assistant.id, universityId, facultyId, null, null) { ok -> if (ok) editing = null }
            },
        )
    }
}

@Composable
private fun StudentsTab(state: UsersUiState, vm: UsersViewModel) {
    var editing by rememberSaveable { mutableStateOf<AdminUserListStudents200ResponseDataInner?>(null) }

    Column(modifier = Modifier.fillMaxSize()) {
        SearchField(state.studentsSearch, vm::onStudentsSearchChange) { vm.loadStudents() }
        when {
            state.studentsLoading -> LoadingBox()
            state.studentsError != null -> ErrorBox(state.studentsError)
            else -> LazyColumn(contentPadding = PaddingValues(bottom = Spacing.xxxl), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                items(state.students, key = { it.id }) { s ->
                    UserRow(
                        title = "${s.firstName} ${s.lastName}",
                        subtitle = "${s.email} · ${s.smer} #${s.indexNumber}",
                        isActive = s.isActive,
                        onClick = { editing = s },
                        onToggleActive = { vm.toggleStudentActive(s.id, it) },
                    )
                }
                item {
                    PagerRow(page = state.studentsPage, totalPages = state.studentsTotalPages, onPage = { vm.loadStudents(page = it) })
                }
            }
        }
    }

    editing?.let { student ->
        InstitutionReassignDialog(
            title = "Fakultet — ${student.firstName} ${student.lastName}",
            universities = state.universities,
            error = state.actionError,
            inProgress = state.actionInProgress,
            onDismiss = { editing = null; vm.clearActionError() },
            onSave = { universityId, facultyId ->
                vm.updateStudentFaculty(student.id, universityId, facultyId) { ok -> if (ok) editing = null }
            },
        )
    }
}

@Composable
private fun ManagersTab(state: UsersUiState, vm: UsersViewModel) {
    var editing by rememberSaveable { mutableStateOf<AdminUserListManagers200ResponseInner?>(null) }
    var pendingDelete by rememberSaveable { mutableStateOf<AdminUserListManagers200ResponseInner?>(null) }

    when {
        state.managersLoading -> LoadingBox()
        state.managersError != null -> ErrorBox(state.managersError)
        else -> LazyColumn(contentPadding = PaddingValues(top = Spacing.sm, bottom = Spacing.xxxl), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
            items(state.managers, key = { it.id }) { m ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(AppColors.card)
                        .border(1.dp, AppColors.border, RoundedCornerShape(16.dp))
                        .padding(Spacing.lg),
                ) {
                    Row(modifier = Modifier.fillMaxWidth().clickable { editing = m }, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${m.firstName} ${m.lastName}", style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold)
                            Text(m.email, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                        }
                        Switch(checked = m.isActive != false, onCheckedChange = { vm.toggleManagerActive(m.id, it) }, colors = adminSwitchColors())
                    }
                    Spacer(Modifier.height(Spacing.sm))
                    Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                        TextButton(onClick = { vm.resetManagerPassword(m.id) }) { Text("Resetuj lozinku", color = AppColors.hero) }
                        TextButton(onClick = { pendingDelete = m }) { Text("Obriši", color = AppColors.danger) }
                    }
                }
            }
        }
    }

    editing?.let { manager ->
        ManagerFormDialog(
            title = "Izmeni menadžera",
            initial = manager,
            error = state.actionError,
            inProgress = state.actionInProgress,
            onDismiss = { editing = null; vm.clearActionError() },
            onSave = { _, email, first, last, _ ->
                vm.updateManager(manager.id, first, last, email) { ok -> if (ok) editing = null }
            },
        )
    }

    pendingDelete?.let { manager ->
        AlertDialog(
            containerColor = AppColors.card,
            titleContentColor = AppColors.textPrimary,
            textContentColor = AppColors.textSecondary,
            onDismissRequest = { pendingDelete = null },
            title = { Text("Obriši menadžera") },
            text = { Text("Da li sigurno želiš da obrišeš ${manager.firstName} ${manager.lastName}?") },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.danger.copy(alpha = 0.16f), contentColor = AppColors.danger),
                    onClick = { vm.deleteManager(manager.id) { pendingDelete = null } },
                ) { Text("Obriši") }
            },
            dismissButton = { TextButton(onClick = { pendingDelete = null }) { Text("Otkaži", color = AppColors.textSecondary) } },
        )
    }
}

@Composable
private fun LoadingBox() = Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator(color = AppColors.hero) }

@Composable
private fun ErrorBox(message: String?) = Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
    Text(message.orEmpty(), color = AppColors.danger)
}

@Composable
private fun UserRow(title: String, subtitle: String, isActive: Boolean, onClick: () -> Unit, onToggleActive: (Boolean) -> Unit) {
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
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
        }
        Switch(checked = isActive, onCheckedChange = onToggleActive, colors = adminSwitchColors())
    }
}

@Composable
private fun PagerRow(page: Int, totalPages: Int, onPage: (Int) -> Unit) {
    if (totalPages <= 1) return
    Row(modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        TextButton(onClick = { if (page > 1) onPage(page - 1) }, enabled = page > 1) { Text("Prethodna", color = AppColors.hero) }
        Text("$page / $totalPages", modifier = Modifier.padding(horizontal = Spacing.sm), color = AppColors.textSecondary)
        TextButton(onClick = { if (page < totalPages) onPage(page + 1) }, enabled = page < totalPages) { Text("Sledeća", color = AppColors.hero) }
    }
}

@Composable
private fun InstitutionReassignDialog(
    title: String,
    universities: List<rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner>,
    error: String?,
    inProgress: Boolean,
    onDismiss: () -> Unit,
    onSave: (Int?, Int?) -> Unit,
) {
    var universityId by rememberSaveable { mutableStateOf<Int?>(universities.firstOrNull()?.id?.toInt()) }
    var facultyIdText by rememberSaveable { mutableStateOf("") }

    AlertDialog(
        containerColor = AppColors.card,
        titleContentColor = AppColors.textPrimary,
        textContentColor = AppColors.textSecondary,
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column {
                Text("Univerzitet", style = MaterialTheme.typography.labelMedium, color = AppColors.textSecondary)
                Column {
                    universities.forEach { uni ->
                        Row(
                            modifier = Modifier.fillMaxWidth().clickable { universityId = uni.id.toInt() }.padding(vertical = Spacing.xs),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            RadioButton(
                                selected = universityId == uni.id.toInt(),
                                onClick = { universityId = uni.id.toInt() },
                                colors = RadioButtonDefaults.colors(selectedColor = AppColors.hero, unselectedColor = AppColors.textSecondary),
                            )
                            Text(uni.name, color = AppColors.textPrimary)
                        }
                    }
                }
                Spacer(Modifier.height(Spacing.sm))
                OutlinedTextField(
                    value = facultyIdText,
                    onValueChange = { facultyIdText = it.filter(Char::isDigit) },
                    label = { Text("ID fakulteta (opciono)") },
                    shape = RoundedCornerShape(14.dp),
                    colors = adminTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
                if (error != null) {
                    Spacer(Modifier.height(Spacing.sm))
                    Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
                }
            }
        },
        confirmButton = {
            Button(
                enabled = !inProgress,
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                onClick = { onSave(universityId, facultyIdText.toIntOrNull()) },
            ) {
                if (inProgress) CircularProgressIndicator(color = AppColors.onHero, modifier = Modifier.padding(Spacing.xs)) else Text("Sačuvaj", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži", color = AppColors.textSecondary) } },
    )
}

@Composable
private fun ManagerFormDialog(
    title: String,
    initial: AdminUserListManagers200ResponseInner? = null,
    error: String?,
    inProgress: Boolean,
    onDismiss: () -> Unit,
    onSave: (Int, String, String, String, String) -> Unit,
) {
    var facultyId by rememberSaveable { mutableStateOf(initial?.facultyId?.toString() ?: "") }
    var email by rememberSaveable { mutableStateOf(initial?.email ?: "") }
    var firstName by rememberSaveable { mutableStateOf(initial?.firstName ?: "") }
    var lastName by rememberSaveable { mutableStateOf(initial?.lastName ?: "") }
    var password by rememberSaveable { mutableStateOf("") }

    AlertDialog(
        containerColor = AppColors.card,
        titleContentColor = AppColors.textPrimary,
        textContentColor = AppColors.textSecondary,
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column {
                if (initial == null) {
                    OutlinedTextField(value = facultyId, onValueChange = { facultyId = it.filter(Char::isDigit) }, label = { Text("ID fakulteta") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                    Spacer(Modifier.height(Spacing.sm))
                }
                OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text("Email") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(Spacing.sm))
                OutlinedTextField(value = firstName, onValueChange = { firstName = it }, label = { Text("Ime") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(Spacing.sm))
                OutlinedTextField(value = lastName, onValueChange = { lastName = it }, label = { Text("Prezime") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                if (initial == null) {
                    Spacer(Modifier.height(Spacing.sm))
                    OutlinedTextField(value = password, onValueChange = { password = it }, label = { Text("Lozinka (opciono)") }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                }
                if (error != null) {
                    Spacer(Modifier.height(Spacing.sm))
                    Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
                }
            }
        },
        confirmButton = {
            Button(
                enabled = !inProgress && email.isNotBlank() && firstName.isNotBlank() && lastName.isNotBlank() && (initial != null || facultyId.isNotBlank()),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                onClick = { onSave(facultyId.toIntOrNull() ?: 0, email, firstName, lastName, password) },
            ) {
                if (inProgress) CircularProgressIndicator(color = AppColors.onHero, modifier = Modifier.padding(Spacing.xs)) else Text("Sačuvaj", fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Otkaži", color = AppColors.textSecondary) } },
    )
}

@Composable
private fun TemporaryPasswordDialog(password: String, onDismiss: () -> Unit) {
    val clipboard = LocalClipboardManager.current
    AlertDialog(
        containerColor = AppColors.card,
        titleContentColor = AppColors.textPrimary,
        textContentColor = AppColors.textSecondary,
        onDismissRequest = onDismiss,
        title = { Text("Privremena lozinka") },
        text = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(password, style = MaterialTheme.typography.labelLarge, fontFamily = FontFamily.Monospace, color = AppColors.textPrimary, modifier = Modifier.weight(1f))
                IconButton(onClick = { clipboard.setText(AnnotatedString(password)) }) {
                    Icon(Icons.Filled.ContentCopy, contentDescription = "Kopiraj", tint = AppColors.hero)
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("U redu", color = AppColors.hero) } },
    )
}
