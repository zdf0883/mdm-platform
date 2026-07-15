package com.company.mdm.data.prefs

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.company.mdm.data.remote.BaseUrlHolder
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "mdm_settings")

@Singleton
class SettingsDataStore @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private object Keys {
        val BASE_URL = stringPreferencesKey("base_url")
        val DEVICE_TOKEN = stringPreferencesKey("device_token")
        val USER_TOKEN = stringPreferencesKey("user_token")
        val USERNAME = stringPreferencesKey("username")
        val SYNC_INTERVAL = longPreferencesKey("sync_interval_seconds")
        val LOG_UPLOAD_ENABLED = booleanPreferencesKey("log_upload_enabled")
    }

    companion object {
        const val DEFAULT_SYNC_INTERVAL_SECONDS = 900L // 15 minutes
    }

    val baseUrlFlow: Flow<String> = context.dataStore.data.map {
        it[Keys.BASE_URL] ?: BaseUrlHolder.DEFAULT_BASE_URL
    }

    val deviceTokenFlow: Flow<String?> = context.dataStore.data.map { it[Keys.DEVICE_TOKEN] }

    val userTokenFlow: Flow<String?> = context.dataStore.data.map { it[Keys.USER_TOKEN] }

    val usernameFlow: Flow<String?> = context.dataStore.data.map { it[Keys.USERNAME] }

    val syncIntervalSecondsFlow: Flow<Long> = context.dataStore.data.map {
        it[Keys.SYNC_INTERVAL] ?: DEFAULT_SYNC_INTERVAL_SECONDS
    }

    val logUploadEnabledFlow: Flow<Boolean> = context.dataStore.data.map {
        it[Keys.LOG_UPLOAD_ENABLED] ?: true
    }

    suspend fun setBaseUrl(url: String) {
        context.dataStore.edit { it[Keys.BASE_URL] = url }
        BaseUrlHolder.setBaseUrl(url)
    }

    suspend fun setDeviceToken(token: String?) {
        context.dataStore.edit {
            if (token == null) it.remove(Keys.DEVICE_TOKEN) else it[Keys.DEVICE_TOKEN] = token
        }
    }

    suspend fun setUserToken(token: String?) {
        context.dataStore.edit {
            if (token == null) it.remove(Keys.USER_TOKEN) else it[Keys.USER_TOKEN] = token
        }
    }

    suspend fun setUsername(username: String?) {
        context.dataStore.edit {
            if (username == null) it.remove(Keys.USERNAME) else it[Keys.USERNAME] = username
        }
    }

    suspend fun setSyncIntervalSeconds(seconds: Long) {
        context.dataStore.edit { it[Keys.SYNC_INTERVAL] = seconds }
    }

    suspend fun setLogUploadEnabled(enabled: Boolean) {
        context.dataStore.edit { it[Keys.LOG_UPLOAD_ENABLED] = enabled }
    }

    suspend fun clearEnrollment() {
        context.dataStore.edit {
            it.remove(Keys.DEVICE_TOKEN)
            it.remove(Keys.USER_TOKEN)
            it.remove(Keys.USERNAME)
        }
    }
}
