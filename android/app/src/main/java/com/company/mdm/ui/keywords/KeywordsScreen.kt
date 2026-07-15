package com.company.mdm.ui.keywords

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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.company.mdm.data.local.entity.KeywordEntity
import com.company.mdm.ui.theme.SeverityCritical
import com.company.mdm.ui.theme.SeverityHigh
import com.company.mdm.ui.theme.SeverityLow
import com.company.mdm.ui.theme.SeverityMedium
import androidx.compose.ui.graphics.Color

@Composable
fun KeywordsScreen(
    viewModel: KeywordsViewModel = hiltViewModel()
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val keywords by viewModel.keywords.collectAsStateWithLifecycle()

    LazyColumn(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Keywords & Scanning", style = MaterialTheme.typography.titleLarge)
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                Button(
                    onClick = viewModel::syncKeywords,
                    enabled = !state.syncing,
                    modifier = Modifier.weight(1f)
                ) {
                    if (state.syncing) CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.padding(end = 8.dp))
                    Text("Sync keywords")
                }
                OutlinedButton(
                    onClick = viewModel::scan,
                    enabled = !state.scanning,
                    modifier = Modifier.weight(1f)
                ) {
                    if (state.scanning) CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.padding(end = 8.dp))
                    Text("Scan data")
                }
            }
        }

        item {
            OutlinedTextField(
                value = state.inputText,
                onValueChange = viewModel::onInputChange,
                label = { Text("Business text to scan") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth()
            )
        }

        if (state.message != null) {
            item { Text(state.message!!, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodyMedium) }
        }
        if (state.error != null) {
            item { Text(state.error!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium) }
        }

        if (state.lastMatches.isNotEmpty()) {
            item { Text("Last scan matches", style = MaterialTheme.typography.titleMedium) }
            items(state.lastMatches) { match ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(match.keywordTerm, fontWeight = FontWeight.SemiBold)
                        Text("matched: ${match.matchedText}", style = MaterialTheme.typography.bodyMedium)
                        Text(match.context, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        SeverityChip(match.severity.name)
                    }
                }
            }
        }

        item {
            Text("Local keywords (${keywords.size})", style = MaterialTheme.typography.titleMedium)
        }
        if (keywords.isEmpty()) {
            item { Text("No keywords cached. Tap \"Sync keywords\".", style = MaterialTheme.typography.bodyMedium) }
        } else {
            items(keywords) { keyword -> KeywordCard(keyword) }
        }
    }
}

@Composable
private fun KeywordCard(keyword: KeywordEntity) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(keyword.term, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyLarge)
                SeverityChip(keyword.severity)
            }
            Text("type: ${keyword.matchType}  •  ${keyword.categoryName ?: "uncategorized"}", style = MaterialTheme.typography.labelSmall)
            if (!keyword.description.isNullOrBlank()) {
                Text(keyword.description, style = MaterialTheme.typography.bodyMedium)
            }
        }
    }
}

@Composable
private fun SeverityChip(severity: String) {
    val color: Color = when (severity.uppercase()) {
        "LOW" -> SeverityLow
        "MEDIUM" -> SeverityMedium
        "HIGH" -> SeverityHigh
        "CRITICAL" -> SeverityCritical
        else -> SeverityMedium
    }
    Text(
        text = severity,
        color = color,
        fontWeight = FontWeight.Bold,
        style = MaterialTheme.typography.labelSmall
    )
}
