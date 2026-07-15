package com.company.mdm.ui.settings

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.company.mdm.data.prefs.SettingsDataStore
import com.company.mdm.data.remote.dto.VersionCheckResponse
import com.company.mdm.data.repository.AuthRepository
import com.company.mdm.data.repository.DeviceRepository
import com.company.mdm.data.repository.Resource
import com.company.mdm.worker.SyncScheduler
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

data class SettingsUiState(
    val baseUrl: String = "",
    val syncIntervalSeconds: String = "",
    val logUploadEnabled: Boolean = true,
    val deviceToken: String? = null,
    val message: String? = null,
    val error: String? = null,
    val checkingUpdate: Boolean = false,
    val updateInfo: VersionCheckResponse? = null,
    val loggedOut: Boolean = false
)

@HiltViewModel
class SettingsViewModel @Inject constructor(
    @ApplicationContext private val context: Context,
    private val settings: SettingsDataStore,
    private val deviceRepository: DeviceRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    private val _state = MutableStateFlow(SettingsUiState())
    val state: StateFlow<SettingsUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            _state.value = _state.value.copy(
                baseUrl = settings.baseUrlFlow.first(),
                syncIntervalSeconds = settings.syncIntervalSecondsFlow.first().toString(),
                logUploadEnabled = settings.logUploadEnabledFlow.first(),
                deviceToken = settings.deviceTokenFlow.first()
            )
        }
    }

    fun onBaseUrlChange(value: String) {
        _state.value = _state.value.copy(baseUrl = value)
    }

    fun onSyncIntervalChange(value: String) {
        _state.value = _state.value.copy(syncIntervalSeconds = value.filter { it.isDigit() })
    }

    fun saveBaseUrl() {
        viewModelScope.launch {
            settings.setBaseUrl(_state.value.baseUrl.trim())
            _state.value = _state.value.copy(message = "Base URL saved")
        }
    }

    fun saveSyncInterval() {
        val seconds = _state.value.syncIntervalSeconds.toLongOrNull()
        if (seconds == null || seconds <= 0) {
            _state.value = _state.value.copy(error = "Invalid interval")
            return
        }
        viewModelScope.launch {
            settings.setSyncIntervalSeconds(seconds)
            SyncScheduler.schedule(context, seconds)
            _state.value = _state.value.copy(message = "Sync interval saved (reschedule applied)")
        }
    }

    fun toggleLogUpload(enabled: Boolean) {
        _state.value = _state.value.copy(logUploadEnabled = enabled)
        viewModelScope.launch { settings.setLogUploadEnabled(enabled) }
    }

    fun checkForUpdates() {
        _state.value = _state.value.copy(checkingUpdate = true, error = null, updateInfo = null)
        viewModelScope.launch {
            when (val result = deviceRepository.checkVersion()) {
                is Resource.Success ->
                    _state.value = _state.value.copy(
                        checkingUpdate = false,
                        updateInfo = result.data,
                        message = if (result.data.hasUpdate == true) null else "You are on the latest version"
                    )
                is Resource.Error ->
                    _state.value = _state.value.copy(checkingUpdate = false, error = result.message)
            }
        }
    }

    fun dismissUpdate() {
        _state.value = _state.value.copy(updateInfo = null)
    }

    fun logout() {
        viewModelScope.launch {
            authRepository.logout()
            _state.value = _state.value.copy(deviceToken = null, loggedOut = true, message = "Enrollment cleared")
        }
    }

    fun clearMessage() {
        _state.value = _state.value.copy(message = null, error = null)
    }
}
