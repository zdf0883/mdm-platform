package com.company.mdm.ui.devices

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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.company.mdm.data.remote.dto.PolicyDto

@Composable
fun DevicesScreen(
    viewModel: DevicesViewModel = hiltViewModel()
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val deviceInfo by viewModel.deviceInfo.collectAsStateWithLifecycle()

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Device Registration", style = MaterialTheme.typography.titleLarge)

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    if (deviceInfo?.serverDeviceId != null) "Enrolled as device #${deviceInfo?.serverDeviceId}"
                    else "This device is not enrolled yet.",
                    style = MaterialTheme.typography.bodyLarge,
                    fontWeight = FontWeight.SemiBold
                )
                Text("Device UID: ${deviceInfo?.deviceUid ?: "-"}", style = MaterialTheme.typography.bodyMedium)
                Text("Owner: ${deviceInfo?.ownerUsername ?: "unbound"}", style = MaterialTheme.typography.bodyMedium)
                Text("Logged-in user: ${state.loggedInUsername ?: "-"}", style = MaterialTheme.typography.bodyMedium)
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
            Button(
                onClick = viewModel::enroll,
                enabled = !state.enrolling,
                modifier = Modifier.weight(1f)
            ) {
                if (state.enrolling) CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.padding(end = 8.dp))
                Text(if (deviceInfo?.serverDeviceId != null) "Re-enroll" else "Enroll device")
            }
            OutlinedButton(
                onClick = viewModel::bindToMe,
                enabled = !state.binding && deviceInfo?.serverDeviceId != null,
                modifier = Modifier.weight(1f)
            ) {
                if (state.binding) CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.padding(end = 8.dp))
                Text("Bind to me")
            }
        }

        if (state.message != null) {
            Text(state.message!!, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodyMedium)
        }
        if (state.error != null) {
            Text(state.error!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium)
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text("Policies", style = MaterialTheme.typography.titleMedium)
            OutlinedButton(onClick = viewModel::loadPolicies, enabled = !state.loadingPolicies) {
                Text("Refresh")
            }
        }

        if (state.loadingPolicies) {
            CircularProgressIndicator()
        } else if (state.policies.isEmpty()) {
            Text("No policies.", style = MaterialTheme.typography.bodyMedium)
        } else {
            state.policies.forEach { policy -> PolicyCard(policy) }
        }
    }
}

@Composable
private fun PolicyCard(policy: PolicyDto) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(policy.name ?: "Policy #${policy.id}", fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyLarge)
            if (!policy.description.isNullOrBlank()) {
                Text(policy.description, style = MaterialTheme.typography.bodyMedium)
            }
            Text("Enabled: ${policy.enabled ?: false}  •  v${policy.version ?: 1}", style = MaterialTheme.typography.labelSmall)
            if (!policy.payload.isNullOrBlank()) {
                Text(
                    text = policy.payload,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 4.dp)
                )
            }
        }
    }
}
