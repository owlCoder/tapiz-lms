package rs.tapizlabs.lms.ui.auth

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
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowLeft
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.outlined.PersonAdd
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Tag
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassDropdown
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GlassTextField
import rs.tapizlabs.lms.ui.components.PasswordStrengthMeter
import rs.tapizlabs.lms.ui.components.Stepper
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.i18n.Strings
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

private data class RegisterStepInfo(val label: String, val desc: String)

private fun registerSteps(strings: Strings) = listOf(
    RegisterStepInfo(strings.registerStepInstitutionLabel, strings.registerStepInstitutionDesc),
    RegisterStepInfo(strings.registerStepStudiesLabel, strings.registerStepStudiesDesc),
    RegisterStepInfo(strings.registerStepPersonalLabel, strings.registerStepPersonalDesc),
    RegisterStepInfo(strings.registerStepPasswordLabel, strings.registerStepPasswordDesc),
)

@Composable
fun RegisterScreen(
    onRegistered: () -> Unit,
    onBackToLogin: () -> Unit,
    vm: RegisterViewModel = hiltViewModel(),
) {
    val strings = LocalStrings.current
    val registerSteps = remember(strings) { registerSteps(strings) }
    val state by vm.state.collectAsStateWithLifecycle()
    var step by rememberSaveable { mutableIntStateOf(0) }
    val lastStep = registerSteps.lastIndex

    // After a successful register, drop back to the login screen.
    LaunchedEffect(state.done) { if (state.done) onRegistered() }

    AuthScaffold(
        title = strings.registerTitle,
        subtitle = strings.registerSubtitle,
    ) {
            AuthFormCard {
                Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
                    Stepper(
                        current = step,
                        total = registerSteps.size,
                        label = registerSteps[step].label,
                        desc = registerSteps[step].desc,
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
                                    text = strings.actionBack,
                                    onClick = { vm.clearError(); step-- },
                                    icon = Icons.AutoMirrored.Filled.KeyboardArrowLeft,
                                )
                            }
                        }
                        Box(Modifier.weight(1f)) {
                            if (step < lastStep) {
                                GlassButton(
                                    text = strings.actionNext,
                                    icon = Icons.AutoMirrored.Filled.ArrowForward,
                                    onClick = { if (vm.validateStep(step) == null) step++ },
                                )
                            } else {
                                GlassButton(
                                    text = strings.actionCreateAccount,
                                    icon = Icons.Outlined.PersonAdd,
                                    loading = state.loading,
                                    loadingText = strings.registerCreatingLabel,
                                    onClick = vm::submit,
                                )
                            }
                        }
                    }

                    if (step == lastStep) {
                        Text(
                            strings.registerPendingApprovalNote,
                            style = MaterialTheme.typography.bodySmall,
                            color = AppColors.textMuted,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }

                    GlassGhostButton(
                        text = strings.backToLoginAction,
                        onClick = onBackToLogin,
                        icon = Icons.AutoMirrored.Outlined.KeyboardArrowLeft,
                    )
                }
            }
    }
}

@Composable
private fun StepInstitution(state: RegisterUiState, vm: RegisterViewModel) {
    val strings = LocalStrings.current
    Field(strings.universityLabel) {
        GlassDropdown(
            options = state.universities,
            selected = state.university,
            onSelect = vm::selectUniversity,
            label = { "${it.name} (${it.shortName})" },
            placeholder = strings.universityPlaceholder,
        )
    }
    Field(strings.facultyLabel) {
        GlassDropdown(
            options = state.faculties,
            selected = state.faculty,
            onSelect = vm::selectFaculty,
            label = { "${it.name} (${it.shortName})" },
            placeholder = if (state.loadingFaculties) strings.loadingLabel else strings.facultyPlaceholder,
            enabled = state.university != null && !state.loadingFaculties,
        )
    }
    Field(strings.studyProgramLabel) {
        GlassDropdown(
            options = state.studyPrograms,
            selected = state.studyProgram,
            onSelect = vm::selectStudyProgram,
            label = { sp -> sp.shortName + (sp.name.takeIf { it.isNotBlank() }?.let { " — $it" } ?: "") },
            placeholder = if (state.loadingPrograms) strings.loadingLabel else strings.studyProgramPlaceholder,
            enabled = state.faculty != null && !state.loadingPrograms,
        )
    }
}

@Composable
private fun StepStudies(state: RegisterUiState, vm: RegisterViewModel) {
    val strings = LocalStrings.current
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Field(strings.indexNumberLabel, Modifier.weight(1f)) {
            GlassTextField(state.indexNumber, vm::setIndexNumber, strings.indexNumberPlaceholder, keyboardType = KeyboardType.Number, leadingIcon = Icons.Outlined.Tag)
        }
        Field(strings.enrollmentYearLabel, Modifier.weight(1f)) {
            GlassDropdown(
                options = state.enrollmentYears,
                selected = state.enrollmentYear,
                onSelect = vm::setEnrollmentYear,
                label = { it },
                placeholder = strings.enrollmentYearPlaceholder,
            )
        }
    }
    Field(strings.groupOptionalLabel) {
        GlassTextField(state.grupa, vm::setGrupa, strings.groupPlaceholder, keyboardType = KeyboardType.Number, leadingIcon = Icons.Outlined.Group)
    }
}

@Composable
private fun StepPersonal(state: RegisterUiState, vm: RegisterViewModel) {
    val strings = LocalStrings.current
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Field(strings.firstNameLabel, Modifier.weight(1f)) {
            GlassTextField(state.firstName, vm::setFirstName, strings.firstNamePlaceholder, imeAction = ImeAction.Next, leadingIcon = Icons.Filled.Person)
        }
        Field(strings.lastNameLabel, Modifier.weight(1f)) {
            GlassTextField(state.lastName, vm::setLastName, strings.lastNamePlaceholder, imeAction = ImeAction.Next, leadingIcon = Icons.Filled.Person)
        }
    }
    Field(strings.emailGeneratedLabel) {
        GlassTextField(state.email, vm::setEmail, "ime.smer.godina@uns.ac.rs", keyboardType = KeyboardType.Email, leadingIcon = Icons.Filled.Email)
    }
}

@Composable
private fun StepPassword(state: RegisterUiState, vm: RegisterViewModel) {
    val strings = LocalStrings.current
    Field(strings.passwordLabel) {
        GlassTextField(state.password, vm::setPassword, strings.passwordMinCharsPlaceholder, isPassword = true, leadingIcon = Icons.Filled.Lock)
    }
    PasswordStrengthMeter(strength = passwordStrength(state.password))
    Field(strings.confirmPasswordLabel) {
        GlassTextField(
            state.confirmPassword,
            vm::setConfirmPassword,
            strings.repeatPasswordPlaceholder,
            isPassword = true,
            imeAction = ImeAction.Done,
            onImeAction = vm::submit,
            leadingIcon = Icons.Filled.Lock,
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
