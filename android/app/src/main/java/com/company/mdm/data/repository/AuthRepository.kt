package com.company.mdm.data.repository

import com.company.mdm.data.prefs.SettingsDataStore
import com.company.mdm.data.remote.ApiService
import com.company.mdm.data.remote.TokenHolder
import com.company.mdm.data.remote.dto.LoginRequest
import com.company.mdm.data.remote.dto.LoginResponse
import com.company.mdm.data.remote.dto.UserDto
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first

class AuthRepository(
    private val api: ApiService,
    private val settings: SettingsDataStore
) {
    val userTokenFlow: Flow<String?> = settings.userTokenFlow
    val deviceTokenFlow: Flow<String?> = settings.deviceTokenFlow
    val usernameFlow: Flow<String?> = settings.usernameFlow
    val baseUrlFlow: Flow<String> = settings.baseUrlFlow

    /** Persist the backend base URL (and update the live in-memory holder). */
    suspend fun setBaseUrl(url: String) = settings.setBaseUrl(url)

    /** Current stored backend base URL. */
    suspend fun currentBaseUrl(): String = settings.baseUrlFlow.first()

    /**
     * Loads persisted tokens into the in-memory TokenHolder. Call at app/session start.
     */
    suspend fun restoreTokens() {
        TokenHolder.setUserToken(settings.userTokenFlow.first())
        TokenHolder.setDeviceToken(settings.deviceTokenFlow.first())
    }

    suspend fun login(username: String, password: String): Resource<LoginResponse> {
        val result = safeApiCall { api.login(LoginRequest(username, password)) }
        if (result is Resource.Success) {
            val token = result.data.token
            TokenHolder.setUserToken(token)
            settings.setUserToken(token)
            settings.setUsername(result.data.user.username)
        }
        return result
    }

    suspend fun getProfile(): Resource<UserDto> = safeApiCall { api.profile() }

    suspend fun isLoggedIn(): Boolean = !settings.userTokenFlow.first().isNullOrBlank()

    suspend fun isEnrolled(): Boolean = !settings.deviceTokenFlow.first().isNullOrBlank()

    suspend fun logout() {
        TokenHolder.clear()
        settings.clearEnrollment()
    }
}
