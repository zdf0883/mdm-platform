package com.company.mdm.ui.logs

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.company.mdm.data.local.entity.LogEntity
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun LogsScreen(
    viewModel: LogsViewModel = hiltViewModel()
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val logs by viewModel.logs.collectAsStateWithLifecycle()

    LazyColumn(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        item { Text("Logs", style = MaterialTheme.typography.titleLarge) }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                Button(
                    onClick = viewModel::uploadLogs,
                    enabled = !state.uploading,
                    modifier = Modifier.weight(1f)
                ) {
                    if (state.uploading) CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.padding(end = 8.dp))
                    Text("Upload logs")
                }
                OutlinedButton(onClick = viewModel::addTestLog, modifier = Modifier.weight(1f)) {
                    Text("Add test log")
                }
            }
        }

        if (state.message != null) {
            item { Text(state.message!!, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodyMedium) }
        }
        if (state.error != null) {
            item { Text(state.error!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium) }
        }

        if (logs.isEmpty()) {
            item { Text("No logs recorded yet.", style = MaterialTheme.typography.bodyMedium) }
        } else {
            items(logs) { log -> LogCard(log) }
        }
    }
}

@Composable
private fun LogCard(log: LogEntity) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(
                    log.level,
                    color = levelColor(log.level),
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.labelSmall
                )
                Text(
                    formatTime(log.occurredAt) + if (log.synced) "  ✓" else "  ·",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Text("[${log.tag}] ${log.message}", style = MaterialTheme.typography.bodyMedium)
        }
    }
}

private fun levelColor(level: String): Color = when (level.uppercase()) {
    "ERROR" -> Color(0xFFC62828)
    "WARN" -> Color(0xFFEF6C00)
    "INFO" -> Color(0xFF1565C0)
    else -> Color(0xFF616161)
}

private fun formatTime(millis: Long): String =
    SimpleDateFormat("MM-dd HH:mm:ss", Locale.getDefault()).format(Date(millis))
