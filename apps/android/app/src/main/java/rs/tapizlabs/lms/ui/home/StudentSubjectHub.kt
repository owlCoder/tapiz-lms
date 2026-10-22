package rs.tapizlabs.lms.ui.home

import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.testTag
import rs.tapizlabs.lms.data.model.Subject
import rs.tapizlabs.lms.ui.components.*
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/** Mirrors the web subject-first dashboard with native destinations for every daily activity. */
@Composable
internal fun StudentSubjectHub(
    state: HomeUiState, onOpen: (Subject, String) -> Unit,
    onSubjects: () -> Unit,
) {
    val s = LocalStrings.current
    var selectedId by rememberSaveable { mutableStateOf<Int?>(null) }
    val selected = state.subjects.firstOrNull { it.id == selectedId } ?: state.subjects.firstOrNull()
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        SectionHeader(s.navSubjectsTitle, Icons.AutoMirrored.Outlined.MenuBook)
        GlassCard(contentPadding = PaddingValues(16.dp)) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (selected == null) {
                    EmptyState(s.subjectsEmptyEnrolledTitle, s.subjectsEmptyEnrolledSubtitle, Icons.AutoMirrored.Outlined.MenuBook)
                } else {
                    GlassDropdown(state.subjects, selected, { selectedId = it.id }, { "${it.name} · ${it.academicYear}" }, s.navSubjectsTitle, modifier = Modifier.testTag("home-subject-picker"))
                    state.perSubjectAttendance.firstOrNull { it.subject.id == selected.id }?.let { attendance ->
                        Text("${s.navAttendanceTitle}: ${attendance.attended} / ${attendance.total}", style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                    }
                    val activities = listOf(
                        Triple(s.subjectTabPosts, "Objave", Icons.Outlined.Campaign),
                        Triple(s.subjectTabMaterials, "Materijali", Icons.Outlined.Description),
                        Triple(s.subjectTabOfficeHours, "Konsultacije", Icons.Outlined.Schedule),
                        Triple(s.practical.title, "Prakticni", Icons.Outlined.UploadFile),
                        Triple(s.subjectTabQuizzes, "Kvizovi", Icons.Outlined.Quiz),
                        Triple(s.subjectTabForms, "Forme", Icons.AutoMirrored.Outlined.Assignment),
                        Triple(s.learning.exams, "@exams", Icons.Outlined.Event),
                        Triple(s.learning.team, "@team", Icons.Outlined.Groups),
                        Triple(s.learning.syllabus, "@syllabus", Icons.Outlined.ViewWeek),
                        Triple(s.subjectTabTermini, "Termini", Icons.Outlined.CheckCircle),
                    )
                    activities.chunked(2).forEach { row ->
                        Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            row.forEach { (label, tab, icon) ->
                                NavigationTile(label, icon, {
                                    onOpen(selected, when (tab) { "@exams" -> "Ispiti"; "@team" -> "Tim"; "@syllabus" -> "Program"; else -> tab })
                                }, modifier = Modifier.weight(1f).fillMaxHeight().testTag("subject-action:$tab"))
                            }
                            if (row.size == 1) Spacer(Modifier.weight(1f))
                        }
                    }
                }
                GlassGhostButton(s.homeQuickActionSubjects, onSubjects, icon = Icons.Outlined.ArrowOutward)
            }
        }
    }
}
