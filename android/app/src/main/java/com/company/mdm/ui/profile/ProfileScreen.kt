package com.company.mdm.ui.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.Divider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.company.mdm.ui.common.ErrorBox
import com.company.mdm.ui.common.LoadingBox

@Composable
fun ProfileScreen(
    viewModel: ProfileViewModel = hiltViewModel()
) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    when {
        state.loading -> LoadingBox()
        state.error != null -> ErrorBox(message = state.error!!, onRetry = viewModel::load)
        state.user != null -> {
            val user = state.user!!
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Text("Profile", style = MaterialTheme.typography.titleLarge)
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(user.fullName ?: user.username, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text("Username: ${user.username}", style = MaterialTheme.typography.bodyMedium)
                        Text("Email: ${user.email ?: "-"}", style = MaterialTheme.typography.bodyMedium)
                        Text("Role: ${user.role ?: "-"}", style = MaterialTheme.typography.bodyMedium)
                    }
                }
                Text("Permissions (${user.permissions?.size ?: 0})", style = MaterialTheme.typography.titleMedium)
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        val perms = user.permissions.orEmpty()
                        if (perms.isEmpty()) {
                            Text("No explicit permissions.", style = MaterialTheme.typography.bodyMedium)
                        } else {
                            perms.forEachIndexed { index, perm ->
                                Text("• $perm", style = MaterialTheme.typography.bodyMedium)
                                if (index < perms.lastIndex) Divider()
                            }
                        }
                    }
                }
            }
        }
    }
}
