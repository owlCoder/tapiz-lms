package site.tapiz.student.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.TapizLogo
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassDropdown
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.GlassSurface
import site.tapiz.student.ui.components.GlassTextField
import site.tapiz.student.ui.components.PasswordStrengthMeter
import site.tapiz.student.ui.components.Stepper
import site.tapiz.student.ui.theme.AppColors
import site.tapiz.student.ui.theme.Motion

private data class RegisterStepInfo(val label: String, val desc: String)

private val REGISTER_STEPS = listOf(
    RegisterStepInfo("Institucija", "Univerzitet, fakultet i smer"),
    RegisterStepInfo("Studije", "Indeks i godina upisa"),
    RegisterStepInfo("Lični podaci", "Ime i kontakt"),
    RegisterStepInfo("Lozinka", "Pristup nalogu"),
)

@Composable
fun RegisterScreen(
    onRegistered: () -> Unit,
    onBackToLogin: () -> Unit,
    vm: RegisterViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var step by rememberSaveable { mutableIntStateOf(0) }
    val lastStep = REGISTER_STEPS.lastIndex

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
                    TapizLogo(size = 34.dp, tile = false)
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
            Spacer(Modifier.height(20.dp))

            GlassCard(
                modifier = Modifier.fillMaxWidth(),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(24.dp),
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
                    Stepper(
                        current = step,
                        total = REGISTER_STEPS.size,
                        label = REGISTER_STEPS[step].label,
                        desc = REGISTER_STEPS[step].desc,
                    )

                    AnimatedContent(
                        targetState = step,
                        transitionSpec = {
                            val forward = targetState > initialState
                            val dir = if (forward) 1 else -1
                            (slideInHorizontally(Motion.enterTween()) { full -> dir * full } +
                                fadeIn(tween(Motion.Normal)))
                                .togetherWith(
                                    slideOutHorizontally(Motion.exitTween()) { full -> -dir * full } +
                                        fadeOut(tween(Motion.Fast)),
                                )
                        },
                        label = "registerStep",
                    ) { current ->
                        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                            when (current) {
                                0 -> StepInstitution(state, vm)
                                1 -> StepStudies(state, vm)
                                2 -> StepPersonal(state, vm)
                                else -> StepPassword(state, vm)
                            }
                        }
                    }

                    state.error?.let { ErrorBanner(it) }

                    // Navigation row: Back (when past step 0) + Next / Create.
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        if (step > 0) {
                            Box(Modifier.weight(1f)) {
                                GlassGhostButton(
                                    text = "Nazad",
                                    onClick = { vm.clearError(); step-- },
                                    icon = Icons.AutoMirrored.Filled.ArrowBack,
                                )
                            }
                        }
                        Box(Modifier.weight(1f)) {
                            if (step < lastStep) {
                                GlassButton(
                                    text = "Dalje",
                                    icon = Icons.AutoMirrored.Filled.ArrowForward,
                                    onClick = { if (vm.validateStep(step) == null) step++ },
                                )
                            } else {
                                GlassButton(
                                    text = "Kreiraj nalog",
                                    icon = Icons.Outlined.PersonAdd,
                                    loading = state.loading,
                                    loadingText = "Kreiranje…",
                                    onClick = vm::submit,
                                )
                            }
                        }
                    }

                    if (step == lastStep) {
                        Text(
                            "Nakon registracije, fakultet potvrđuje nalog pre prve prijave.",
                            style = MaterialTheme.typography.bodySmall,
                            color = AppColors.textMuted,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }

                    GlassGhostButton(
                        text = "Nazad na prijavu",
                        onClick = onBackToLogin,
                        icon = Icons.AutoMirrored.Outlined.ArrowBack,
                    )
                }
            }
        }
    }
}

@Composable
private fun StepInstitution(state: RegisterUiState, vm: RegisterViewModel) {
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
}

@Composable
private fun StepStudies(state: RegisterUiState, vm: RegisterViewModel) {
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
    Field("Grupa (opciono)") {
        GlassTextField(state.grupa, vm::setGrupa, "npr. 1", keyboardType = KeyboardType.Number)
    }
}

@Composable
private fun StepPersonal(state: RegisterUiState, vm: RegisterViewModel) {
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Field("Ime", Modifier.weight(1f)) {
            GlassTextField(state.firstName, vm::setFirstName, "Ime", imeAction = ImeAction.Next)
        }
        Field("Prezime", Modifier.weight(1f)) {
            GlassTextField(state.lastName, vm::setLastName, "Prezime", imeAction = ImeAction.Next)
        }
    }
    Field("Email (generisan, možeš izmeniti)") {
        GlassTextField(state.email, vm::setEmail, "ime.smer.godina@uns.ac.rs", keyboardType = KeyboardType.Email)
    }
}

@Composable
private fun StepPassword(state: RegisterUiState, vm: RegisterViewModel) {
    Field("Lozinka") {
        GlassTextField(state.password, vm::setPassword, "Lozinka (min 8)", isPassword = true)
    }
    PasswordStrengthMeter(strength = passwordStrength(state.password))
    Field("Potvrdi lozinku") {
        GlassTextField(
            state.confirmPassword,
            vm::setConfirmPassword,
            "Ponovi lozinku",
            isPassword = true,
            imeAction = ImeAction.Done,
            onImeAction = vm::submit,
        )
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
