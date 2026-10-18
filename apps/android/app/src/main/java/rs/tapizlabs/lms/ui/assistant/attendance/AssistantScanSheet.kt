package rs.tapizlabs.lms.ui.assistant.attendance

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay
import rs.tapizlabs.lms.ui.components.ErrorBanner
import rs.tapizlabs.lms.core.DateFormat
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.core.performConfirmationHaptic
import rs.tapizlabs.lms.ui.attendance.CameraPreview
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.i18n.LocalStrings
import rs.tapizlabs.lms.ui.theme.AppColors

/**
 * Body of the assistant's continuous scan-students sheet: a bounded camera
 * preview that keeps scanning students' personal "Moj QR" codes for [sessionId],
 * with a live feed of recorded/rejected scans beneath it. The camera stays on
 * between scans; [AssistantScanViewModel] gates submissions.
 */
@Composable
fun AssistantScanSheetContent(
    sessionId: Int,
    modifier: Modifier = Modifier,
    vm: AssistantScanViewModel = hiltViewModel(),
) {
    val context = LocalContext.current
    val strings = LocalStrings.current
    val state by vm.state.collectAsStateWithLifecycle()

    // Fresh feed/counter every time the sheet opens (VM outlives the sheet).
    DisposableEffect(sessionId) {
        vm.bindSession(sessionId)
        onDispose { vm.closeSession(sessionId) }
    }

    val lifecycleOwner = LocalLifecycleOwner.current
    LaunchedEffect(sessionId, lifecycleOwner) {
        lifecycleOwner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            while (true) { vm.refreshRoster(sessionId); delay(10_000) }
        }
    }
    // Confirmation buzz only on this device's newly accepted scans.
    val view = LocalView.current
    LaunchedEffect(state.acceptedCount) {
        if (state.acceptedCount > 0) view.performConfirmationHaptic()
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
        modifier = modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(start = 20.dp, end = 20.dp, top = 4.dp, bottom = 8.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        if (hasPermission) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(200.dp)
                    .clip(RoundedCornerShape(20.dp))
                    .background(Color.Black),
            ) {
                CameraPreview(onQr = { vm.onQrDetected(sessionId, it) }, modifier = Modifier.fillMaxSize())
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
        } else {
            GlassCard(modifier = Modifier.fillMaxWidth()) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Box(
                        modifier = Modifier.size(52.dp).background(AppColors.primary.copy(alpha = 0.14f), CircleShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(Icons.Outlined.CameraAlt, contentDescription = null, tint = AppColors.primary, modifier = Modifier.size(26.dp))
                    }
                    Text(
                        strings.scanCameraPermissionNeededTitle,
                        color = AppColors.textPrimary,
                        style = MaterialTheme.typography.titleMedium,
                    )
                    GlassButton(strings.scanAllowCameraAction, onClick = { permissionLauncher.launch(Manifest.permission.CAMERA) }, icon = Icons.Outlined.CameraAlt)
                }
            }
        }

        state.lastResult?.let { entry ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(if (entry.success) Icons.Outlined.CheckCircle else Icons.Outlined.ErrorOutline, null,
                    tint = if (entry.success) AppColors.mint else AppColors.coral, modifier = Modifier.size(20.dp))
                Text(entry.label, color = AppColors.textPrimary, style = MaterialTheme.typography.bodyMedium)
            }
        }
        Text(strings.assistantScanRosterTitle, style = MaterialTheme.typography.titleSmall, color = AppColors.textPrimary)
        Text(strings.assistantScanScannedCountFormat(state.recorded.size), style = MaterialTheme.typography.bodySmall, color = AppColors.textMuted)
        state.rosterError?.let { ErrorBanner(it) }
        if (state.rosterLoading) Text(strings.assistantScanRosterLoading, color = AppColors.textMuted)
        else if (state.recorded.isEmpty()) Text(strings.assistantScanEmptyHint, color = AppColors.textMuted, style = MaterialTheme.typography.bodySmall)
        state.recorded.forEach { entry ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Icon(Icons.Outlined.CheckCircle, null, tint = AppColors.mint, modifier = Modifier.size(18.dp))
                Column(Modifier.weight(1f)) {
                    Text(entry.student.fullName, color = AppColors.textPrimary, style = MaterialTheme.typography.bodyMedium)
                    entry.student.indexLabel?.let { Text(it, color = AppColors.textMuted, style = MaterialTheme.typography.bodySmall) }
                }
                Text(DateFormat.time(entry.recordedAt), color = AppColors.textMuted, style = MaterialTheme.typography.labelSmall)
            }
        }
    }
}
