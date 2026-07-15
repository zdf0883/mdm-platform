package com.company.mdm.ui.logs

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.company.mdm.data.local.dao.LogDao
import com.company.mdm.data.local.entity.LogEntity
import com.company.mdm.data.log.Logger
import com.company.mdm.data.repository.Resource
import com.company.mdm.data.repository.SyncRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

data class LogsUiState(
    val uploading: Boolean = false,
    val message: String? = null,
    val error: String? = null
)

@HiltViewModel
class LogsViewModel @Inject constructor(
    private val syncRepository: SyncRepository,
    private val logger: Logger,
    logDao: LogDao
) : ViewModel() {

    val logs: StateFlow<List<LogEntity>> =
        logDao.observeRecent().stateIn(
            viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList()
        )

    private val _state = MutableStateFlow(LogsUiState())
    val state: StateFlow<LogsUiState> = _state.asStateFlow()

    fun addTestLog() {
        logger.i("UI", "Manual test log entry created at ${System.currentTimeMillis()}")
        _state.value = _state.value.copy(message = "Test log written")
    }

    fun uploadLogs() {
        _state.value = _state.value.copy(uploading = true, error = null, message = null)
        viewModelScope.launch {
            when (val result = syncRepository.uploadLogs()) {
                is Resource.Success ->
                    _state.value = _state.value.copy(uploading = false, message = "Uploaded ${result.data} log(s)")
                is Resource.Error ->
                    _state.value = _state.value.copy(uploading = false, error = result.message)
            }
        }
    }

    fun clearMessage() {
        _state.value = _state.value.copy(message = null, error = null)
    }
}
