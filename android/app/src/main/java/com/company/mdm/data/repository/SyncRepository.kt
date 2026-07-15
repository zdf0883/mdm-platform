package com.company.mdm.data.repository

import com.company.mdm.data.local.dao.HitDao
import com.company.mdm.data.local.dao.LogDao
import com.company.mdm.data.prefs.SettingsDataStore
import com.company.mdm.data.remote.ApiService
import com.company.mdm.data.remote.dto.ConfigDto
import com.company.mdm.data.remote.dto.HitDto
import com.company.mdm.data.remote.dto.HitUploadRequest
import com.company.mdm.data.remote.dto.LogDto
import com.company.mdm.data.remote.dto.LogUploadRequest
import com.company.mdm.data.remote.dto.PolicyDto
import kotlinx.coroutines.flow.first
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

class SyncRepository(
    private val api: ApiService,
    private val hitDao: HitDao,
    private val logDao: LogDao,
    private val settings: SettingsDataStore
) {
    private val iso8601 = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply {
        timeZone = TimeZone.getTimeZone("UTC")
    }

    fun observeUnsyncedHitCount() = hitDao.observeUnsyncedCount()

    suspend fun fetchPolicies(): Resource<List<PolicyDto>> = safeApiCall { api.policies() }

    /**
     * Fetches configs, then applies sync.interval.seconds + log.upload.enabled to DataStore.
     */
    suspend fun fetchAndApplyConfigs(): Resource<List<ConfigDto>> {
        val result = safeApiCall { api.configs() }
        if (result is Resource.Success) {
            for (config in result.data) {
                if (config.enabled == false) continue
                when (config.configKey) {
                    "sync.interval.seconds" -> config.configValue?.toLongOrNull()?.let {
                        if (it > 0) settings.setSyncIntervalSeconds(it)
                    }
                    "log.upload.enabled" -> config.configValue?.let {
                        settings.setLogUploadEnabled(it.equals("true", ignoreCase = true))
                    }
                }
            }
        }
        return result
    }

    /**
     * Uploads all un-synced hits and marks them synced. Returns number uploaded.
     */
    suspend fun uploadHits(): Resource<Int> {
        val unsynced = hitDao.getUnsynced()
        if (unsynced.isEmpty()) return Resource.Success(0)
        val request = HitUploadRequest(
            hits = unsynced.map {
                HitDto(
                    keywordId = it.keywordId,
                    keywordTerm = it.keywordTerm,
                    sourceModule = it.sourceModule,
                    matchedText = it.matchedText,
                    context = it.context,
                    severity = it.severity,
                    occurredAt = iso8601.format(Date(it.occurredAt))
                )
            }
        )
        val result = safeApiCall { api.uploadHits(request) }
        return when (result) {
            is Resource.Success -> {
                hitDao.markSynced(unsynced.map { it.id })
                Resource.Success(unsynced.size)
            }
            is Resource.Error -> result
        }
    }

    /**
     * Uploads un-synced logs if log.upload.enabled is on. Returns number uploaded.
     */
    suspend fun uploadLogs(): Resource<Int> {
        val enabled = settings.logUploadEnabledFlow.first()
        if (!enabled) return Resource.Success(0)
        val unsynced = logDao.getUnsynced()
        if (unsynced.isEmpty()) return Resource.Success(0)
        val request = LogUploadRequest(
            logs = unsynced.map {
                LogDto(
                    level = it.level,
                    tag = it.tag,
                    message = it.message,
                    occurredAt = iso8601.format(Date(it.occurredAt))
                )
            }
        )
        val result = safeApiCall { api.uploadLogs(request) }
        return when (result) {
            is Resource.Success -> {
                logDao.markSynced(unsynced.map { it.id })
                Resource.Success(unsynced.size)
            }
            is Resource.Error -> result
        }
    }
}
