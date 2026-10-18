package rs.tapizlabs.lms.ui.attendance

import rs.tapizlabs.lms.ui.theme.AppColors
import android.Manifest
import android.content.pm.PackageManager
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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.ui.draw.clip
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Login
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.CheckCircle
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
import androidx.compose.runtime.rememberUpdatedState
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
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.core.performConfirmationHaptic
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import java.util.concurrent.Executors

/**
 * QR scanner body for a bottom-sheet overlay: a bounded, rounded camera preview
 * with the scan frame on top, and the status / result / login-approve cards
 * stacked beneath it. The sheet chrome (scrim, slide-up, back arrow + title) is
 * provided by [SheetOverlay] in MainScaffold, so this content has no top bar.
 */
@Composable
fun ScanSheetContent(
    onDone: () -> Unit,
    attendanceOnly: Boolean = false,
    vm: ScanViewModel = hiltViewModel(),
) {
    DisposableEffect(vm, attendanceOnly) {
        vm.reset()
        onDispose { vm.reset() }
    }
    val context = LocalContext.current
    val status by vm.status.collectAsStateWithLifecycle()
    val strings = LocalStrings.current

    // A confirm buzz the moment a scan/login succeeds — tactile feedback that the
    // action landed without looking back at the screen.
    val view = LocalView.current
    LaunchedEffect(status) {
        if (status is ScanStatus.Success) {
            view.performConfirmationHaptic()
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

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 8.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        // Camera lives in a bounded, rounded box (only while actively scanning &
        // permitted). The scan frame + a soft top/bottom scrim sit on top.
        if (hasPermission && status == ScanStatus.Scanning) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(248.dp)
                    .clip(RoundedCornerShape(20.dp))
                    .background(Color.Black),
            ) {
                CameraPreview(onQr = { vm.onQrDetected(it, allowWebLogin = !attendanceOnly) }, modifier = Modifier.fillMaxSize())
                Box(
                    Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                listOf(Color.Black.copy(alpha = 0.32f), Color.Transparent, Color.Black.copy(alpha = 0.42f))
                            )
                        )
                )
                Box(
                    modifier = Modifier
                        .size(168.dp)
                        .align(Alignment.Center)
                        .border(2.dp, Color.White.copy(alpha = 0.92f), RoundedCornerShape(28.dp)),
                )
            }
        }

        // Status / result section.
        when (val s = status) {
            ScanStatus.Scanning -> {
                if (!hasPermission) {
                    GlassCard(modifier = Modifier.fillMaxWidth()) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            StatusIcon(Icons.Outlined.CameraAlt, AppColors.primary)
                            Text(
                                strings.scanCameraPermissionNeededTitle,
                                color = AppColors.textPrimary,
                                style = MaterialTheme.typography.titleMedium,
                                textAlign = TextAlign.Center,
                            )
                            Text(
                                strings.scanCameraPermissionBody,
                                color = AppColors.textMuted,
                                style = MaterialTheme.typography.bodyMedium,
                                textAlign = TextAlign.Center,
                            )
                            GlassButton(strings.scanAllowCameraAction, onClick = { permissionLauncher.launch(Manifest.permission.CAMERA) }, icon = Icons.Outlined.CameraAlt)
                        }
                    }
                } else {
                    Text(
                        strings.scanAlignQrPrompt,
                        color = AppColors.textSecondary,
                        style = MaterialTheme.typography.bodyLarge,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
            ScanStatus.Submitting -> ResultCard(strings.scanProcessingLabel, AppColors.primary, Icons.Outlined.HourglassEmpty, onDone, vm::reset, showRetry = false)
            is ScanStatus.LoginPrompt -> LoginApproveCard(
                onApprove = { vm.confirmLogin(s.token) },
                onCancel = vm::reset,
            )
            is ScanStatus.Success -> ResultCard(s.message, AppColors.mint, Icons.Outlined.CheckCircle, onDone, vm::reset, showRetry = false, showClose = true)
            is ScanStatus.Error -> ResultCard(s.message, AppColors.coral, Icons.Outlined.ErrorOutline, onDone, vm::reset, showRetry = true, showClose = true)
        }
    }
}

@Composable
private fun LoginApproveCard(onApprove: () -> Unit, onCancel: () -> Unit) {
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp)) {
            StatusIcon(Icons.AutoMirrored.Outlined.Login, AppColors.primary)
            Text(
                strings.scanApproveLoginTitle,
                color = AppColors.textPrimary,
                style = MaterialTheme.typography.titleMedium,
                textAlign = TextAlign.Center,
            )
            Text(
                strings.scanApproveLoginBody,
                color = AppColors.textMuted,
                style = MaterialTheme.typography.bodyMedium,
                textAlign = TextAlign.Center,
            )
            GlassButton(strings.scanApproveLoginAction, onClick = onApprove, icon = Icons.Outlined.CheckCircle)
            GlassGhostButton(strings.actionCancel, onClick = onCancel, icon = Icons.Outlined.Close)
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
    val strings = LocalStrings.current
    GlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
            StatusIcon(icon, color)
            Text(message, color = color, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
            if (showRetry) GlassButton(strings.actionRetry, onClick = onRetry, icon = Icons.Outlined.Refresh)
            if (showClose) GlassGhostButton(strings.actionClose, onClick = onDone, icon = Icons.Outlined.Close)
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

// Internal (not private): the assistant's scan-students sheet reuses the same
// CameraX preview + QR analyzer wiring.
@Composable
internal fun CameraPreview(onQr: (String) -> Unit, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val analysisExecutor = remember { Executors.newSingleThreadExecutor() }
    val previewView = remember { PreviewView(context) }
    val currentOnQr = rememberUpdatedState(onQr)

    DisposableEffect(context, lifecycleOwner, previewView) {
        val providerFuture = ProcessCameraProvider.getInstance(context)
        val analyzer = QrAnalyzer { currentOnQr.value(it) }
        val preview = Preview.Builder().build().also {
            it.setSurfaceProvider(previewView.surfaceProvider)
        }
        val analysis = ImageAnalysis.Builder()
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .build()
            .also { it.setAnalyzer(analysisExecutor, analyzer) }
        var provider: ProcessCameraProvider? = null
        var disposed = false

        providerFuture.addListener({
            if (!disposed) {
                provider = providerFuture.get().also {
                    it.bindToLifecycle(
                        lifecycleOwner,
                        CameraSelector.DEFAULT_BACK_CAMERA,
                        preview,
                        analysis,
                    )
                }
            }
        }, ContextCompat.getMainExecutor(context))

        onDispose {
            disposed = true
            analysis.clearAnalyzer()
            provider?.unbind(preview, analysis)
            analyzer.close()
            analysisExecutor.shutdown()
        }
    }

    AndroidView(
        modifier = modifier,
        factory = { previewView },
    )
}
