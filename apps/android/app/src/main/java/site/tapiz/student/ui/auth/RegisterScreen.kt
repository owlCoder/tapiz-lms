package site.tapiz.student.ui.auth

import site.tapiz.student.ui.theme.AppColors
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import site.tapiz.student.data.model.RegisterRequest
import site.tapiz.student.ui.components.ErrorBanner
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassGhostButton
import site.tapiz.student.ui.components.GlassTextField

@Composable
fun RegisterScreen(
    onRegistered: () -> Unit,
    onBackToLogin: () -> Unit,
    vm: AuthViewModel = hiltViewModel(),
) {
    val state by vm.state.collectAsStateWithLifecycle()

    var firstName by rememberSaveable { mutableStateOf("") }
    var lastName by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var indexNumber by rememberSaveable { mutableStateOf("") }
    var enrollmentYear by rememberSaveable { mutableStateOf("") }
    var smer by rememberSaveable { mutableStateOf("") }

    // After a successful register, drop back to the login screen.
    LaunchedEffect(state.registeredOk) {
        if (state.registeredOk) onRegistered()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 56.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
            Text("Registracija", style = MaterialTheme.typography.headlineSmall, color = AppColors.textPrimary)
            Spacer(Modifier.height(20.dp))

            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        GlassTextField(firstName, { firstName = it; vm.clearError() }, "Ime", Modifier.weight(1f))
                        GlassTextField(lastName, { lastName = it; vm.clearError() }, "Prezime", Modifier.weight(1f))
                    }
                    GlassTextField(email, { email = it; vm.clearError() }, "Email (ac.rs / edu.rs)", keyboardType = KeyboardType.Email)
                    GlassTextField(password, { password = it; vm.clearError() }, "Lozinka (min 8)", isPassword = true)
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        GlassTextField(indexNumber, { indexNumber = it; vm.clearError() }, "Broj indeksa", Modifier.weight(1f), keyboardType = KeyboardType.Number)
                        GlassTextField(enrollmentYear, { enrollmentYear = it; vm.clearError() }, "Godina upisa", Modifier.weight(1f), keyboardType = KeyboardType.Number)
                    }
                    GlassTextField(smer, { smer = it; vm.clearError() }, "Smer")

                    Text(
                        "Nalog odobrava asistent/fakultet pre prve prijave.",
                        style = MaterialTheme.typography.labelSmall,
                        color = AppColors.textMuted,
                    )

                    state.error?.let { ErrorBanner(it) }

                    GlassButton(
                        text = "Kreiraj nalog",
                        loading = state.loading,
                        onClick = {
                            vm.register(
                                RegisterRequest(
                                    firstName = firstName.trim(),
                                    lastName = lastName.trim(),
                                    email = email.trim(),
                                    password = password,
                                    indexNumber = indexNumber.trim(),
                                    enrollmentYear = enrollmentYear.trim(),
                                    smer = smer.trim(),
                                ),
                                onDone = {},
                            )
                        },
                    )
                    GlassGhostButton(text = "Nazad na prijavu", onClick = onBackToLogin)
                }
            }
    }
}
