package site.tapiz.student.ui.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassDropdown
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.GlassSurface
import site.tapiz.student.ui.components.GlassTextField
import site.tapiz.student.ui.theme.AppColors

@Composable
fun RegisterScreen(
    onRegistered: () -> Unit,
    onBackToLogin: () -> Unit,
    vm: RegisterViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()

    // After a successful register, drop back to the login screen.
    LaunchedEffect(state.done) { if (state.done) onRegistered() }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
            .padding(horizontal = 24.dp, vertical = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Column(
            modifier = Modifier.widthIn(max = 520.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            GlassSurface(modifier = Modifier.size(64.dp), shape = CircleShape) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text("T", style = MaterialTheme.typography.headlineSmall, color = AppColors.primary, fontWeight = FontWeight.Bold)
                }
            }
            Spacer(Modifier.height(16.dp))
            Text(
                "Napravi studentski nalog",
                style = MaterialTheme.typography.headlineSmall,
                color = AppColors.textPrimary,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(6.dp))
            Text(
                "Izaberi instituciju i smer — email se generiše automatski.",
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(24.dp))

            GlassCard(
                modifier = Modifier.fillMaxWidth(),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(24.dp),
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Field("Univerzitet") {
                        GlassDropdown(
                            options = state.universities,
                            selected = state.university,
                            onSelect = vm::selectUniversity,
                            label = { "${it.name} (${it.shortName})" },
                            placeholder = "Izaberi univerzitet",
                        )
                    }

                    Field("Fakultet") {
                        GlassDropdown(
                            options = state.faculties,
                            selected = state.faculty,
                            onSelect = vm::selectFaculty,
                            label = { "${it.name} (${it.shortName})" },
                            placeholder = if (state.loadingFaculties) "Učitavanje…" else "Izaberi fakultet",
                            enabled = state.university != null && !state.loadingFaculties,
                        )
                    }

                    Field("Smer") {
                        GlassDropdown(
                            options = state.studyPrograms,
                            selected = state.studyProgram,
                            onSelect = vm::selectStudyProgram,
                            label = { sp -> sp.shortName + (sp.name.takeIf { it.isNotBlank() }?.let { " — $it" } ?: "") },
                            placeholder = if (state.loadingPrograms) "Učitavanje…" else "Izaberi smer",
                            enabled = state.faculty != null && !state.loadingPrograms,
                        )
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Field("Broj indeksa", Modifier.weight(1f)) {
                            GlassTextField(state.indexNumber, vm::setIndexNumber, "npr. 55", keyboardType = KeyboardType.Number)
                        }
                        Field("Godina upisa", Modifier.weight(1f)) {
                            GlassDropdown(
                                options = state.enrollmentYears,
                                selected = state.enrollmentYear,
                                onSelect = vm::setEnrollmentYear,
                                label = { it },
                                placeholder = "Godina",
                            )
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Field("Ime", Modifier.weight(1f)) {
                            GlassTextField(state.firstName, vm::setFirstName, "Ime")
                        }
                        Field("Prezime", Modifier.weight(1f)) {
                            GlassTextField(state.lastName, vm::setLastName, "Prezime")
                        }
                    }

                    Field("Grupa (opciono)") {
                        GlassTextField(state.grupa, vm::setGrupa, "npr. 1", keyboardType = KeyboardType.Number)
                    }

                    Field("Email (generisan, možeš izmeniti)") {
                        GlassTextField(state.email, vm::setEmail, "ime.smer.godina@uns.ac.rs", keyboardType = KeyboardType.Email)
                    }

                    Field("Lozinka") {
                        GlassTextField(state.password, vm::setPassword, "Lozinka (min 8)", isPassword = true)
                    }

                    Text(
                        "Nakon registracije, fakultet potvrđuje nalog pre prve prijave.",
                        style = MaterialTheme.typography.bodySmall,
                        color = AppColors.textMuted,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth(),
                    )

                    state.error?.let { ErrorBanner(it) }

                    GlassButton(
                        text = "Kreiraj nalog",
                        icon = Icons.Outlined.PersonAdd,
                        loading = state.loading,
                        loadingText = "Kreiranje…",
                        onClick = vm::submit,
                    )
                    GlassGhostButton(text = "Nazad na prijavu", onClick = onBackToLogin, icon = Icons.AutoMirrored.Outlined.ArrowBack)
                }
            }
        }
    }
}

/** A labelled field group: small label above its input, tightly spaced. */
@Composable
private fun Field(label: String, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(
            label,
            style = MaterialTheme.typography.labelLarge,
            color = AppColors.textSecondary,
            fontWeight = FontWeight.Medium,
        )
        content()
    }
}
