package site.tapiz.student.ui.attendance

import site.tapiz.student.ui.theme.AppColors
import android.Manifest
import android.content.pm.PackageManager
import android.view.HapticFeedbackConstants
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Login
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.HourglassEmpty
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import site.tapiz.student.ui.components.CircleIconButton
import site.tapiz.student.ui.components.GlassButton
import site.tapiz.student.ui.components.GlassCard
import site.tapiz.student.ui.components.GlassGhostButton
import java.util.concurrent.Executors

@Composable
fun ScanScreen(
    onDone: () -> Unit,
    vm: ScanViewModel = hiltViewModel(),
) {
    val context = LocalContext.current
    val status by vm.status.collectAsStateWithLifecycle()

    // A confirm buzz the moment a scan/login succeeds — tactile feedback that the
    // action landed without looking back at the screen.
    val view = LocalView.current
    LaunchedEffect(status) {
        if (status is ScanStatus.Success) {
            view.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
        }
    }

    var hasPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
        )
    }
    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted -> hasPermission = granted }

    LaunchedEffect(Unit) {
        if (!hasPermission) permissionLauncher.launch(Manifest.permission.CAMERA)
    }

    Box(modifier = Modifier.fillMaxSize()) {
        if (hasPermission && status == ScanStatus.Scanning) {
            CameraPreview(onQr = vm::onQrDetected)
            Box(
                Modifier
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            listOf(Color.Black.copy(alpha = 0.42f), Color.Transparent, Color.Black.copy(alpha = 0.58f))
                        )
                    )
            )
            Box(
                modifier = Modifier
                    .size(248.dp)
                    .align(Alignment.Center)
                    .border(2.dp, Color.White.copy(alpha = 0.92f), RoundedCornerShape(32.dp)),
            )
        }

        // Top bar: back button + centered title in one row, so the title card no
        // longer sits under the back button (the previous overlap). The back
        // button stays available even without permission so the student can leave.
        Row(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(start = 16.dp, end = 16.dp, top = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            CircleIconButton(
                icon = Icons.Outlined.ChevronLeft,
                onClick = onDone,
                contentDescription = "Nazad",
            )
            if (hasPermission && status == ScanStatus.Scanning) {
                GlassCard(
                    modifier = Modifier.weight(1f).padding(start = 12.dp),
                    shape = RoundedCornerShape(20.dp),
                    contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 18.dp, vertical = 12.dp),
                ) {
                    Text(
                        "QR skener",
                        color = AppColors.textPrimary,
                        style = MaterialTheme.typography.titleMedium,
                        modifier = Modifier.fillMaxWidth(),
                        textAlign = TextAlign.Center,
                    )
                }
            } else {
                Spacer(Modifier.weight(1f))
            }
        }

        // Status / result overlay
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.BottomCenter)
                .navigationBarsPadding()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            when (val s = status) {
                ScanStatus.Scanning -> {
                    if (!hasPermission) {
                        GlassCard(modifier = Modifier.fillMaxWidth()) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                StatusIcon(Icons.Outlined.CameraAlt, AppColors.primary)
                                Text(
                                    "Potrebna je dozvola za kameru",
                                    color = AppColors.textPrimary,
                                    style = MaterialTheme.typography.titleMedium,
                                    textAlign = TextAlign.Center,
                                )
                                Text(
                                    "Kamera se koristi samo za očitavanje QR koda na času.",
                                    color = AppColors.textMuted,
                                    style = MaterialTheme.typography.bodyMedium,
                                    textAlign = TextAlign.Center,
                                )
                                GlassButton("Dozvoli kameru", onClick = { permissionLauncher.launch(Manifest.permission.CAMERA) }, icon = Icons.Outlined.CameraAlt)
                            }
                        }
                    } else {
                        GlassCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                "Postavi QR kod unutar okvira",
                                color = AppColors.textSecondary,
                                style = MaterialTheme.typography.bodyLarge,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }
                }
                ScanStatus.Submitting -> ResultCard("Obrađujem…", AppColors.primary, Icons.Outlined.HourglassEmpty, onDone, vm::reset, showRetry = false)
                is ScanStatus.LoginPrompt -> LoginApproveCard(
                    onApprove = { vm.confirmLogin(s.token) },
                    onCancel = vm::reset,
                )
                is ScanStatus.Success -> ResultCard(s.message, AppColors.mint, Icons.Outlined.CheckCircle, onDone, vm::reset, showRetry = false, showClose = true)
                is ScanStatus.Error -> ResultCard(s.message, AppColors.coral, Icons.Outlined.ErrorOutline, onDone, vm::reset, showRetry = true, showClose = true)
            }
        }
    }
}

@Composable
private fun LoginApproveCard(onApprove: () -> Unit, onCancel: () -> Unit) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp)) {
            StatusIcon(Icons.AutoMirrored.Outlined.Login, AppColors.primary)
            Text(
                "Prijava na tapiz.site",
                color = AppColors.textPrimary,
                style = MaterialTheme.typography.titleMedium,
                textAlign = TextAlign.Center,
            )
            Text(
                "Skenirao si QR kod sa veb prijave. Želiš li da odobriš prijavu na svoj nalog?",
                color = AppColors.textMuted,
                style = MaterialTheme.typography.bodyMedium,
                textAlign = TextAlign.Center,
            )
            GlassButton("Odobri prijavu", onClick = onApprove, icon = Icons.Outlined.CheckCircle)
            GlassGhostButton("Odustani", onClick = onCancel, icon = Icons.Outlined.Close)
        }
    }
}

@Composable
private fun ResultCard(
    message: String,
    color: Color,
    icon: ImageVector,
    onDone: () -> Unit,
    onRetry: () -> Unit,
    showRetry: Boolean = false,
    showClose: Boolean = false,
) {
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
            StatusIcon(icon, color)
            Text(message, color = color, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
            if (showRetry) GlassButton("Pokušaj ponovo", onClick = onRetry, icon = Icons.Outlined.Refresh)
            if (showClose) GlassGhostButton("Zatvori", onClick = onDone, icon = Icons.Outlined.Close)
        }
    }
}

@Composable
private fun StatusIcon(icon: ImageVector, color: Color) {
    Box(
        modifier = Modifier
            .size(52.dp)
            .background(color.copy(alpha = 0.14f), CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = null, tint = color, modifier = Modifier.size(26.dp))
    }
}

@Composable
private fun CameraPreview(onQr: (String) -> Unit) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val analysisExecutor = remember { Executors.newSingleThreadExecutor() }
    val previewView = remember { PreviewView(context) }

    DisposableEffect(Unit) {
        onDispose { analysisExecutor.shutdown() }
    }

    AndroidView(
        modifier = Modifier.fillMaxSize(),
        factory = { previewView },
        update = { view ->
            val providerFuture = ProcessCameraProvider.getInstance(context)
            providerFuture.addListener({
                val provider = providerFuture.get()
                val preview = Preview.Builder().build().also {
                    it.setSurfaceProvider(view.surfaceProvider)
                }
                val analysis = ImageAnalysis.Builder()
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                    .also { it.setAnalyzer(analysisExecutor, QrAnalyzer(onQr)) }

                provider.unbindAll()
                provider.bindToLifecycle(
                    lifecycleOwner,
                    CameraSelector.DEFAULT_BACK_CAMERA,
                    preview,
                    analysis,
                )
            }, ContextCompat.getMainExecutor(context))
        },
    )
}
