package com.company.mdm.ui.home

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Divider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.company.mdm.data.local.entity.DeviceInfoEntity
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun HomeScreen(
    onOpenProfile: () -> Unit,
    viewModel: HomeViewModel = hiltViewModel()
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val deviceInfo by viewModel.deviceInfo.collectAsStateWithLifecycle()
    val unsyncedHits by viewModel.unsyncedHits.collectAsStateWithLifecycle()

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Device Dashboard", style = MaterialTheme.typography.titleLarge)

        StatusCard(deviceInfo = deviceInfo, batteryLevel = state.batteryLevel, unsyncedHits = unsyncedHits)

        Button(
            onClick = viewModel::syncNow,
            enabled = !state.syncing,
            modifier = Modifier.fillMaxWidth()
        ) {
            if (state.syncing) {
                CircularProgressIndicator(modifier = Modifier.padding(end = 8.dp), strokeWidth = 2.dp)
            }
            Text(if (state.syncing) "Syncing…" else "Sync now")
        }

        Button(
            onClick = onOpenProfile,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text("View profile & permissions")
        }

        if (state.message != null) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = state.message!!,
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.padding(16.dp)
                )
            }
        }
    }
}

@Composable
private fun StatusCard(
    deviceInfo: DeviceInfoEntity?,
    batteryLevel: Int,
    unsyncedHits: Int
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            InfoRow("Enrollment", if (deviceInfo?.serverDeviceId != null) "Enrolled (#${deviceInfo.serverDeviceId})" else "Not enrolled")
            InfoRow("Status", deviceInfo?.status ?: "unknown")
            InfoRow("Owner", deviceInfo?.ownerUsername ?: "unbound")
            Divider()
            InfoRow("Model", deviceInfo?.model ?: "-")
            InfoRow("Manufacturer", deviceInfo?.manufacturer ?: "-")
            InfoRow("OS version", deviceInfo?.osVersion ?: "-")
            InfoRow("App version", deviceInfo?.appVersion ?: "-")
            Divider()
            InfoRow("Battery", if (batteryLevel >= 0) "$batteryLevel%" else "unknown")
            InfoRow("Un-synced hits", unsyncedHits.toString())
            InfoRow(
                "Last heartbeat",
                deviceInfo?.lastHeartbeatAt?.let { formatTime(it) } ?: "never"
            )
        }
    }
}

@Composable
private fun InfoRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
    }
}

private fun formatTime(millis: Long): String =
    SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault()).format(Date(millis))
