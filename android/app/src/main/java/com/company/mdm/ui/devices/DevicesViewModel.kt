package com.company.mdm.ui.devices

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.company.mdm.data.local.entity.DeviceInfoEntity
import com.company.mdm.data.remote.dto.PolicyDto
import com.company.mdm.data.repository.AuthRepository
import com.company.mdm.data.repository.DeviceRepository
import com.company.mdm.data.repository.Resource
import com.company.mdm.data.repository.SyncRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

data class DevicesUiState(
    val enrolling: Boolean = false,
    val binding: Boolean = false,
    val loadingPolicies: Boolean = false,
    val policies: List<PolicyDto> = emptyList(),
    val message: String? = null,
    val error: String? = null,
    val loggedInUsername: String? = null
)

@HiltViewModel
class DevicesViewModel @Inject constructor(
    private val deviceRepository: DeviceRepository,
    private val syncRepository: SyncRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    val deviceInfo: StateFlow<DeviceInfoEntity?> =
        deviceRepository.observeDeviceInfo().stateIn(
            viewModelScope, SharingStarted.WhileSubscribed(5_000), null
        )

    private val _state = MutableStateFlow(DevicesUiState())
    val state: StateFlow<DevicesUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            _state.value = _state.value.copy(loggedInUsername = authRepository.usernameFlow.first())
        }
        loadPolicies()
    }

    fun enroll() {
        _state.value = _state.value.copy(enrolling = true, error = null, message = null)
        viewModelScope.launch {
            val owner = authRepository.usernameFlow.first()
            when (val result = deviceRepository.enroll(owner)) {
                is Resource.Success ->
                    _state.value = _state.value.copy(enrolling = false, message = "Device enrolled successfully")
                is Resource.Error ->
                    _state.value = _state.value.copy(enrolling = false, error = result.message)
            }
        }
    }

    fun bindToMe() {
        _state.value = _state.value.copy(binding = true, error = null, message = null)
        viewModelScope.launch {
            val owner = authRepository.usernameFlow.first()
            if (owner.isNullOrBlank()) {
                _state.value = _state.value.copy(binding = false, error = "No logged-in user to bind to")
                return@launch
            }
            when (val result = deviceRepository.bind(owner)) {
                is Resource.Success ->
                    _state.value = _state.value.copy(binding = false, message = "Bound to $owner")
                is Resource.Error ->
                    _state.value = _state.value.copy(binding = false, error = result.message)
            }
        }
    }

    fun loadPolicies() {
        _state.value = _state.value.copy(loadingPolicies = true, error = null)
        viewModelScope.launch {
            when (val result = syncRepository.fetchPolicies()) {
                is Resource.Success ->
                    _state.value = _state.value.copy(loadingPolicies = false, policies = result.data)
                is Resource.Error ->
                    _state.value = _state.value.copy(loadingPolicies = false, error = result.message)
            }
        }
    }

    fun clearMessage() {
        _state.value = _state.value.copy(message = null, error = null)
    }
}
