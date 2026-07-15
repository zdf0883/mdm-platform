package com.company.mdm.ui.login

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.company.mdm.data.repository.AuthRepository
import com.company.mdm.data.repository.Resource
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

data class LoginUiState(
    val username: String = "",
    val password: String = "",
    val serverUrl: String = "",
    val loading: Boolean = false,
    val error: String? = null,
    val loggedIn: Boolean = false
)

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val authRepository: AuthRepository
) : ViewModel() {

    private val _state = MutableStateFlow(LoginUiState())
    val state: StateFlow<LoginUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            // Pre-fill the server URL field with the currently stored value so the
            // user can point the client at their backend before signing in. This
            // avoids the deadlock where a wrong default URL blocks login, and login
            // is the only way to reach Settings.
            _state.value = _state.value.copy(serverUrl = authRepository.currentBaseUrl())
            authRepository.restoreTokens()
            if (authRepository.isLoggedIn()) {
                _state.value = _state.value.copy(loggedIn = true)
            }
        }
    }

    fun onUsernameChange(value: String) {
        _state.value = _state.value.copy(username = value, error = null)
    }

    fun onPasswordChange(value: String) {
        _state.value = _state.value.copy(password = value, error = null)
    }

    fun onServerUrlChange(value: String) {
        _state.value = _state.value.copy(serverUrl = value, error = null)
    }

    fun login() {
        val current = _state.value
        if (current.username.isBlank() || current.password.isBlank()) {
            _state.value = current.copy(error = "Please enter username and password")
            return
        }
        if (current.serverUrl.isBlank()) {
            _state.value = current.copy(error = "Please enter the server address")
            return
        }
        _state.value = current.copy(loading = true, error = null)
        viewModelScope.launch {
            // Persist/apply the server URL first so the login request targets it.
            authRepository.setBaseUrl(normalizeUrl(current.serverUrl))
            when (val result = authRepository.login(current.username.trim(), current.password)) {
                is Resource.Success ->
                    _state.value = _state.value.copy(loading = false, loggedIn = true)
                is Resource.Error ->
                    _state.value = _state.value.copy(loading = false, error = result.message)
            }
        }
    }

    /** Ensure the URL has a scheme and a trailing slash (Retrofit requires the latter). */
    private fun normalizeUrl(raw: String): String {
        var url = raw.trim()
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            url = "http://$url"
        }
        if (!url.endsWith("/")) {
            url = "$url/"
        }
        return url
    }
}
