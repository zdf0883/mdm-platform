package com.company.mdm.ui.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.company.mdm.data.local.entity.DeviceInfoEntity
import com.company.mdm.data.repository.DeviceRepository
import com.company.mdm.data.repository.KeywordRepository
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

data class HomeUiState(
    val syncing: Boolean = false,
    val message: String? = null,
    val batteryLevel: Int = -1
)

@HiltViewModel
class HomeViewModel @Inject constructor(
    private val deviceRepository: DeviceRepository,
    private val syncRepository: SyncRepository,
    private val keywordRepository: KeywordRepository
) : ViewModel() {

    val deviceInfo: StateFlow<DeviceInfoEntity?> =
        deviceRepository.observeDeviceInfo().stateIn(
            viewModelScope, SharingStarted.WhileSubscribed(5_000), null
        )

    val unsyncedHits: StateFlow<Int> =
        syncRepository.observeUnsyncedHitCount().stateIn(
            viewModelScope, SharingStarted.WhileSubscribed(5_000), 0
        )

    private val _state = MutableStateFlow(HomeUiState())
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    init {
        refreshBattery()
    }

    fun refreshBattery() {
        _state.value = _state.value.copy(
            batteryLevel = deviceRepository.deviceInfoProvider.batteryLevel()
        )
    }

    fun syncNow() {
        _state.value = _state.value.copy(syncing = true, message = null)
        viewModelScope.launch {
            // Ensure the device is enrolled first — device-scoped endpoints
            // (heartbeat, configs, keywords, hits, logs) require a device token.
            val enroll = deviceRepository.ensureEnrolled()
            if (enroll is Resource.Error) {
                _state.value = _state.value.copy(
                    syncing = false,
                    message = "Enrollment failed: ${enroll.message}"
                )
                return@launch
            }
            val heartbeat = deviceRepository.heartbeat()
            val configs = syncRepository.fetchAndApplyConfigs()
            val keywords = keywordRepository.syncKeywords()
            val hits = syncRepository.uploadHits()
            val logs = syncRepository.uploadLogs()
            refreshBattery()
            val msg = buildString {
                append(
                    when (heartbeat) {
                        is Resource.Success -> "Heartbeat OK (${heartbeat.data.status ?: "active"})"
                        is Resource.Error -> "Heartbeat failed: ${heartbeat.message}"
                    }
                )
                if (keywords is Resource.Success) append("\nSynced ${keywords.data} keyword(s)")
                if (keywords is Resource.Error) append("\nKeywords: ${keywords.message}")
                if (configs is Resource.Error) append("\nConfigs: ${configs.message}")
                if (hits is Resource.Success) append("\nUploaded ${hits.data} hit(s)")
                if (hits is Resource.Error) append("\nHits: ${hits.message}")
                if (logs is Resource.Success && logs.data > 0) append("\nUploaded ${logs.data} log(s)")
            }
            _state.value = _state.value.copy(syncing = false, message = msg)
        }
    }

    fun clearMessage() {
        _state.value = _state.value.copy(message = null)
    }
}
