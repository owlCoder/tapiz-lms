package rs.tapizlabs.lms.admin.ui.users

import androidx.compose.animation.animateColorAsState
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.ManageAccounts
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.ui.components.AdminBottomSheet
import rs.tapizlabs.lms.admin.ui.components.AdminConfirmDialog
import rs.tapizlabs.lms.admin.ui.components.BlurredBackdrop
import rs.tapizlabs.lms.admin.ui.components.Refreshable
import rs.tapizlabs.lms.admin.ui.components.SkeletonList
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.SheetHeader
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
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
fun UsersScreen(vm: UsersViewModel = hiltViewModel(), onBack: () -> Unit = {}, onOverlayVisibleChange: (Boolean) -> Unit = {}) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    var showCreateManager by rememberSaveable { mutableStateOf(false) }
    var assistantsOverlay by rememberSaveable { mutableStateOf(false) }
    var studentsOverlay by rememberSaveable { mutableStateOf(false) }
    var managersOverlay by rememberSaveable { mutableStateOf(false) }

    val anyOverlayOpen = showCreateManager ||
        assistantsOverlay ||
        studentsOverlay ||
        managersOverlay ||
        state.resetPasswordResult != null

    LaunchedEffect(anyOverlayOpen) { onOverlayVisibleChange(anyOverlayOpen) }

    BlurredBackdrop(blurred = anyOverlayOpen) {
        Column(
            modifier = Modifier
                .wrapContentHeight()
                ,
        ) {
            SheetHeader(icon = Icons.Filled.Group, title = stringResource(R.string.users_title))
            Spacer(Modifier.height(Spacing.md))
            TabStrip(
                tabs = listOf(
                    stringResource(R.string.users_tab_assistants) to Icons.Filled.Badge,
                    stringResource(R.string.users_tab_students) to Icons.Filled.School,
                    stringResource(R.string.users_tab_managers) to Icons.Filled.ManageAccounts,
                ),
                selected = state.tab,
                onSelect = vm::selectTab,
            )
            Spacer(Modifier.height(Spacing.md))
            when (state.tab) {
                0 -> AssistantsTab(state, vm, onOverlayVisibleChange = { assistantsOverlay = it })
                1 -> StudentsTab(state, vm, onOverlayVisibleChange = { studentsOverlay = it })
                else -> ManagersTab(state, vm, onAddManager = { showCreateManager = true }, onOverlayVisibleChange = { managersOverlay = it })
            }
        }
    }

    ManagerFormDialog(
        visible = showCreateManager,
        title = stringResource(R.string.users_new_manager_title),
        error = state.actionError,
        inProgress = state.actionInProgress,
        onDismiss = { showCreateManager = false; vm.clearActionError() },
        onSave = { facultyId, email, first, last, password ->
            vm.createManager(facultyId, email, first, last, password.ifBlank { "Tapiz123!" }) { ok -> if (ok) showCreateManager = false }
        },
    )

    TemporaryPasswordDialog(
        visible = state.resetPasswordResult != null,
        password = state.resetPasswordResult.orEmpty(),
        onDismiss = vm::dismissResetPasswordResult,
    )
}

@Composable
private fun TabStrip(tabs: List<Pair<String, ImageVector>>, selected: Int, onSelect: (Int) -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(999.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(999.dp))
            .padding(Spacing.xs),
        horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        tabs.forEachIndexed { index, (title, icon) ->
            val active = selected == index
            val bg by animateColorAsState(if (active) AppColors.hero else Color.Transparent, label = "userTabBg")
            val fg by animateColorAsState(if (active) AppColors.onHero else AppColors.textSecondary, label = "userTabFg")
            Row(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(999.dp))
                    .background(bg)
                    .clickable { onSelect(index) }
                    .padding(vertical = Spacing.sm),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(icon, contentDescription = null, tint = fg, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text(
                    title,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = fg,
                    maxLines = 1,
                    overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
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
        placeholder = { Text(stringResource(R.string.users_search_placeholder)) },
        singleLine = true,
        shape = RoundedCornerShape(14.dp),
        colors = adminTextFieldColors(),
        modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm),
        keyboardActions = KeyboardActions(onSearch = { onSearch() }),
        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
    )
}

@Composable
private fun AssistantsTab(state: UsersUiState, vm: UsersViewModel, onOverlayVisibleChange: (Boolean) -> Unit = {}) {
    var editing by rememberSaveable { mutableStateOf<AdminUserListAssistants200ResponseDataInner?>(null) }

    LaunchedEffect(editing) { onOverlayVisibleChange(editing != null) }

    Column(modifier = Modifier.fillMaxSize()) {
        SearchField(state.assistantsSearch, vm::onAssistantsSearchChange) { vm.loadAssistants() }
        when {
            state.assistantsLoading -> SkeletonList(modifier = Modifier.padding(top = Spacing.sm))
            state.assistantsError != null -> ErrorBox(state.assistantsError)
            state.assistants.isEmpty() -> EmptyBox(stringResource(R.string.users_empty_assistants))
            else -> Refreshable(refreshing = state.assistantsRefreshing, onRefresh = vm::refreshAssistants) {
                LazyColumn(contentPadding = PaddingValues(bottom = NavBarClearance), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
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
    }

    InstitutionReassignDialog(
        visible = editing != null,
        title = editing?.let { stringResource(R.string.users_reassign_institution_title, it.firstName, it.lastName) } ?: "",
        universities = state.universities,
        error = state.actionError,
        inProgress = state.actionInProgress,
        onDismiss = { editing = null; vm.clearActionError() },
        onSave = { universityId, facultyId ->
            val assistant = editing ?: return@InstitutionReassignDialog
            vm.updateAssistantInstitution(assistant.id, universityId, facultyId, null, null) { ok -> if (ok) editing = null }
        },
    )
}

@Composable
private fun StudentsTab(state: UsersUiState, vm: UsersViewModel, onOverlayVisibleChange: (Boolean) -> Unit = {}) {
    var editing by rememberSaveable { mutableStateOf<AdminUserListStudents200ResponseDataInner?>(null) }

    LaunchedEffect(editing) { onOverlayVisibleChange(editing != null) }

    Column(modifier = Modifier.fillMaxSize()) {
        SearchField(state.studentsSearch, vm::onStudentsSearchChange) { vm.loadStudents() }
        when {
            state.studentsLoading -> SkeletonList(modifier = Modifier.padding(top = Spacing.sm))
            state.studentsError != null -> ErrorBox(state.studentsError)
            state.students.isEmpty() -> EmptyBox(stringResource(R.string.users_empty_students))
            else -> Refreshable(refreshing = state.studentsRefreshing, onRefresh = vm::refreshStudents) {
                LazyColumn(contentPadding = PaddingValues(bottom = NavBarClearance), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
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
    }

    InstitutionReassignDialog(
        visible = editing != null,
        title = editing?.let { stringResource(R.string.users_reassign_faculty_title, it.firstName, it.lastName) } ?: "",
        universities = state.universities,
        error = state.actionError,
        inProgress = state.actionInProgress,
        onDismiss = { editing = null; vm.clearActionError() },
        onSave = { universityId, facultyId ->
            val student = editing ?: return@InstitutionReassignDialog
            vm.updateStudentFaculty(student.id, universityId, facultyId) { ok -> if (ok) editing = null }
        },
    )
}

@Composable
private fun ManagersTab(state: UsersUiState, vm: UsersViewModel, onAddManager: () -> Unit = {}, onOverlayVisibleChange: (Boolean) -> Unit = {}) {
    var editing by rememberSaveable { mutableStateOf<AdminUserListManagers200ResponseInner?>(null) }
    var pendingDelete by rememberSaveable { mutableStateOf<AdminUserListManagers200ResponseInner?>(null) }

    LaunchedEffect(editing, pendingDelete) { onOverlayVisibleChange(editing != null || pendingDelete != null) }

    Button(
        onClick = onAddManager,
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(16.dp))
        Spacer(Modifier.size(6.dp))
        Text(stringResource(R.string.users_new_manager_title), fontWeight = FontWeight.Bold)
    }
    Spacer(Modifier.height(Spacing.sm))

    when {
        state.managersLoading -> SkeletonList(modifier = Modifier.padding(top = Spacing.sm))
        state.managersError != null -> ErrorBox(state.managersError)
        state.managers.isEmpty() -> EmptyBox(stringResource(R.string.users_empty_managers))
        else -> Refreshable(refreshing = state.managersRefreshing, onRefresh = vm::refreshManagers) {
            LazyColumn(contentPadding = PaddingValues(top = Spacing.sm, bottom = NavBarClearance), verticalArrangement = Arrangement.spacedBy(Spacing.sm)) {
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
                                Text("${m.firstName} ${m.lastName}", style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                                Text(m.email, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                            }
                            Switch(checked = m.isActive != false, onCheckedChange = { vm.toggleManagerActive(m.id, it) }, colors = adminSwitchColors())
                        }
                        Spacer(Modifier.height(Spacing.sm))
                        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm)) {
                            TextButton(onClick = { vm.resetManagerPassword(m.id) }) { Text(stringResource(R.string.users_reset_password_button), color = AppColors.hero) }
                            TextButton(onClick = { pendingDelete = m }) { Text(stringResource(R.string.common_delete), color = AppColors.danger) }
                        }
                    }
                }
            }
        }
    }

    ManagerFormDialog(
        visible = editing != null,
        title = stringResource(R.string.users_edit_manager_title),
        initial = editing,
        error = state.actionError,
        inProgress = state.actionInProgress,
        onDismiss = { editing = null; vm.clearActionError() },
        onSave = { _, email, first, last, _ ->
            val manager = editing ?: return@ManagerFormDialog
            vm.updateManager(manager.id, first, last, email) { ok -> if (ok) editing = null }
        },
    )

    AdminConfirmDialog(visible = pendingDelete != null, onDismissRequest = { pendingDelete = null }) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(stringResource(R.string.users_delete_manager_dialog_title), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.sm))
            Text(
                pendingDelete?.let { stringResource(R.string.users_delete_manager_confirm_message, it.firstName, it.lastName) } ?: "",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
            )
            Spacer(Modifier.height(Spacing.md))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.sm), modifier = Modifier.fillMaxWidth()) {
                TextButton(
                    onClick = { pendingDelete = null },
                    colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                    modifier = Modifier.weight(1f),
                ) { Text(stringResource(R.string.common_cancel)) }
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = AppColors.danger.copy(alpha = 0.16f), contentColor = AppColors.danger),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(2f),
                    onClick = { val manager = pendingDelete ?: return@Button; vm.deleteManager(manager.id) { pendingDelete = null } },
                ) {
                    Icon(Icons.Filled.Delete, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(stringResource(R.string.common_delete), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun ErrorBox(message: String?) = Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
    Text(message.orEmpty(), color = AppColors.danger)
}

@Composable
private fun EmptyBox(message: String) = Box(Modifier.fillMaxSize().padding(Spacing.xxl), contentAlignment = Alignment.Center) {
    Text(message, color = AppColors.textSecondary)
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
            Text(title, style = MaterialTheme.typography.labelLarge, color = AppColors.textPrimary, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
        }
        Switch(checked = isActive, onCheckedChange = onToggleActive, colors = adminSwitchColors())
    }
}

@Composable
private fun PagerRow(page: Int, totalPages: Int, onPage: (Int) -> Unit) {
    if (totalPages <= 1) return
    Row(modifier = Modifier.fillMaxWidth().padding(vertical = Spacing.sm), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        TextButton(onClick = { if (page > 1) onPage(page - 1) }, enabled = page > 1) { Text(stringResource(R.string.common_previous_page), color = AppColors.hero) }
        Text(stringResource(R.string.common_page_indicator, page, totalPages), modifier = Modifier.padding(horizontal = Spacing.sm), color = AppColors.textSecondary)
        TextButton(onClick = { if (page < totalPages) onPage(page + 1) }, enabled = page < totalPages) { Text(stringResource(R.string.common_next_page), color = AppColors.hero) }
    }
}

@Composable
private fun InstitutionReassignDialog(
    visible: Boolean,
    title: String,
    universities: List<rs.tapizlms.sdk.generated.models.InstitutionListUniversities200ResponseInner>,
    error: String?,
    inProgress: Boolean,
    onDismiss: () -> Unit,
    onSave: (Int?, Int?) -> Unit,
) {
    var universityId by rememberSaveable { mutableStateOf<Int?>(universities.firstOrNull()?.id?.toInt()) }
    var facultyIdText by rememberSaveable { mutableStateOf("") }

    AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            rs.tapizlabs.lms.admin.ui.theme.SheetHeader(
                icon = Icons.Filled.SwapHoriz,
                title = title,
                subtitle = stringResource(R.string.users_reassign_subtitle),

            )
            Spacer(Modifier.height(16.dp))
            Text(stringResource(R.string.common_university), style = MaterialTheme.typography.labelMedium, color = AppColors.textSecondary)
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
                label = { Text(stringResource(R.string.users_faculty_id_optional_label)) },
                leadingIcon = { Icon(Icons.Filled.Badge, contentDescription = null, tint = AppColors.textSecondary) },
                shape = RoundedCornerShape(14.dp),
                colors = adminTextFieldColors(),
                modifier = Modifier.fillMaxWidth(),
            )
            if (error != null) {
                Spacer(Modifier.height(Spacing.sm))
                Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
            }
            Spacer(Modifier.height(Spacing.md))
            Button(
                enabled = !inProgress,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                onClick = { onSave(universityId, facultyIdText.toIntOrNull()) },
            ) {
                if (inProgress) {
                    CircularProgressIndicator(color = AppColors.onHero, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                } else {
                    Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(stringResource(R.string.common_save), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun ManagerFormDialog(
    visible: Boolean,
    title: String,
    initial: AdminUserListManagers200ResponseInner? = null,
    error: String?,
    inProgress: Boolean,
    onDismiss: () -> Unit,
    onSave: (Int, String, String, String, String) -> Unit,
) {
    var facultyId by rememberSaveable(initial) { mutableStateOf(initial?.facultyId?.toString() ?: "") }
    var email by rememberSaveable(initial) { mutableStateOf(initial?.email ?: "") }
    var firstName by rememberSaveable(initial) { mutableStateOf(initial?.firstName ?: "") }
    var lastName by rememberSaveable(initial) { mutableStateOf(initial?.lastName ?: "") }
    var password by rememberSaveable(initial) { mutableStateOf("") }

    AdminBottomSheet(visible = visible, onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
        ) {
            rs.tapizlabs.lms.admin.ui.theme.SheetHeader(
                icon = Icons.Filled.ManageAccounts,
                title = title,
                subtitle = stringResource(R.string.users_manager_form_subtitle),

            )
            Spacer(Modifier.height(16.dp))
            if (initial == null) {
                OutlinedTextField(value = facultyId, onValueChange = { facultyId = it.filter(Char::isDigit) }, label = { Text(stringResource(R.string.users_faculty_id_label)) }, leadingIcon = { Icon(Icons.Filled.Badge, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(Spacing.sm))
            }
            OutlinedTextField(value = email, onValueChange = { email = it }, label = { Text(stringResource(R.string.common_email_label)) }, leadingIcon = { Icon(Icons.Filled.Email, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(value = firstName, onValueChange = { firstName = it }, label = { Text(stringResource(R.string.users_first_name_label)) }, leadingIcon = { Icon(Icons.Filled.Person, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(Spacing.sm))
            OutlinedTextField(value = lastName, onValueChange = { lastName = it }, label = { Text(stringResource(R.string.users_last_name_label)) }, leadingIcon = { Icon(Icons.Filled.Person, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            if (initial == null) {
                Spacer(Modifier.height(Spacing.sm))
                OutlinedTextField(value = password, onValueChange = { password = it }, label = { Text(stringResource(R.string.users_password_optional_label)) }, leadingIcon = { Icon(Icons.Filled.Lock, contentDescription = null, tint = AppColors.textSecondary) }, shape = RoundedCornerShape(14.dp), colors = adminTextFieldColors(), modifier = Modifier.fillMaxWidth())
            }
            if (error != null) {
                Spacer(Modifier.height(Spacing.sm))
                Text(error, color = AppColors.danger, style = MaterialTheme.typography.bodyMedium)
            }
            Spacer(Modifier.height(Spacing.md))
            Button(
                enabled = !inProgress && email.isNotBlank() && firstName.isNotBlank() && lastName.isNotBlank() && (initial != null || facultyId.isNotBlank()),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero, disabledContainerColor = AppColors.cardAlt, disabledContentColor = AppColors.textSecondary),
                onClick = { onSave(facultyId.toIntOrNull() ?: 0, email, firstName, lastName, password) },
            ) {
                if (inProgress) {
                    CircularProgressIndicator(color = AppColors.onHero, strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
                } else {
                    Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(stringResource(R.string.common_save), fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
private fun TemporaryPasswordDialog(visible: Boolean, password: String, onDismiss: () -> Unit) {
    val clipboard = LocalClipboardManager.current
    AdminConfirmDialog(visible = visible, onDismissRequest = onDismiss) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Text(stringResource(R.string.users_temp_password_title), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = AppColors.textPrimary)
            Spacer(Modifier.height(Spacing.md))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(password, style = MaterialTheme.typography.labelLarge, fontFamily = FontFamily.Monospace, color = AppColors.textPrimary, modifier = Modifier.weight(1f))
                IconButton(onClick = { clipboard.setText(AnnotatedString(password)) }) {
                    Icon(Icons.Filled.ContentCopy, contentDescription = stringResource(R.string.users_copy_password_cd), tint = AppColors.hero)
                }
            }
            Spacer(Modifier.height(Spacing.md))
            Button(
                onClick = onDismiss,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = AppColors.hero, contentColor = AppColors.onHero),
            ) { Text(stringResource(R.string.users_ok_button), fontWeight = FontWeight.Bold) }
        }
    }
}
