package com.company.mdm.data.repository

import com.company.mdm.data.device.DeviceInfoProvider
import com.company.mdm.data.local.dao.DeviceInfoDao
import com.company.mdm.data.local.entity.DeviceInfoEntity
import com.company.mdm.data.prefs.SettingsDataStore
import com.company.mdm.data.remote.ApiService
import com.company.mdm.data.remote.TokenHolder
import com.company.mdm.data.remote.dto.BindRequest
import com.company.mdm.data.remote.dto.DeviceDto
import com.company.mdm.data.remote.dto.EnrollRequest
import com.company.mdm.data.remote.dto.HeartbeatRequest
import com.company.mdm.data.remote.dto.HeartbeatResponse
import com.company.mdm.data.remote.dto.VersionCheckResponse
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first

class DeviceRepository(
    private val api: ApiService,
    private val deviceInfo: DeviceInfoProvider,
    private val deviceInfoDao: DeviceInfoDao,
    private val settings: SettingsDataStore
) {
    fun observeDeviceInfo(): Flow<DeviceInfoEntity?> = deviceInfoDao.observe()

    val deviceInfoProvider: DeviceInfoProvider get() = deviceInfo

    /** True if a device token is already stored (device is enrolled). */
    suspend fun isEnrolled(): Boolean = !settings.deviceTokenFlow.first().isNullOrBlank()

    /**
     * Ensures the device is enrolled before any device-scoped client API call.
     * If not yet enrolled, performs enrollment automatically, binding to the
     * currently logged-in enterprise user. Safe to call repeatedly.
     */
    suspend fun ensureEnrolled(): Resource<Unit> {
        if (isEnrolled()) return Resource.Success(Unit)
        val owner = settings.usernameFlow.first()
        return when (val result = enroll(owner)) {
            is Resource.Success -> Resource.Success(Unit)
            is Resource.Error -> result
        }
    }

    suspend fun enroll(ownerUsername: String?): Resource<DeviceDto> {
        val request = EnrollRequest(
            deviceUid = deviceInfo.deviceUid,
            name = deviceInfo.deviceName,
            model = deviceInfo.model,
            manufacturer = deviceInfo.manufacturer,
            osVersion = deviceInfo.osVersion,
            appVersion = deviceInfo.appVersion,
            imei = null,
            serialNumber = deviceInfo.serialNumber,
            ownerUsername = ownerUsername
        )
        val result = safeApiCall { api.enroll(request) }
        return when (result) {
            is Resource.Success -> {
                val token = result.data.token
                TokenHolder.setDeviceToken(token)
                settings.setDeviceToken(token)
                persistDeviceInfo(result.data.device, ownerUsername)
                Resource.Success(result.data.device)
            }
            is Resource.Error -> result
        }
    }

    suspend fun bind(ownerUsername: String): Resource<DeviceDto> {
        val result = safeApiCall { api.bind(BindRequest(ownerUsername)) }
        if (result is Resource.Success) {
            persistDeviceInfo(result.data, ownerUsername)
        }
        return result
    }

    suspend fun heartbeat(): Resource<HeartbeatResponse> {
        val request = HeartbeatRequest(
            batteryLevel = deviceInfo.batteryLevel(),
            appVersion = deviceInfo.appVersion,
            osVersion = deviceInfo.osVersion
        )
        val result = safeApiCall { api.heartbeat(request) }
        if (result is Resource.Success) {
            val existing = deviceInfoDao.get()
            if (existing != null) {
                deviceInfoDao.upsert(
                    existing.copy(
                        status = result.data.status ?: existing.status,
                        lastHeartbeatAt = System.currentTimeMillis()
                    )
                )
            }
            result.data.syncIntervalSeconds?.let { seconds ->
                if (seconds > 0) settings.setSyncIntervalSeconds(seconds)
            }
        }
        return result
    }

    suspend fun checkVersion(): Resource<VersionCheckResponse> =
        safeApiCall { api.checkVersion(deviceInfo.appVersionCode) }

    private suspend fun persistDeviceInfo(device: DeviceDto, ownerUsername: String?) {
        val existing = deviceInfoDao.get()
        deviceInfoDao.upsert(
            DeviceInfoEntity(
                id = 1,
                deviceUid = deviceInfo.deviceUid,
                name = device.name ?: deviceInfo.deviceName,
                model = device.model ?: deviceInfo.model,
                manufacturer = device.manufacturer ?: deviceInfo.manufacturer,
                osVersion = device.osVersion ?: deviceInfo.osVersion,
                appVersion = device.appVersion ?: deviceInfo.appVersion,
                serverDeviceId = device.id,
                status = device.status ?: existing?.status,
                lastHeartbeatAt = existing?.lastHeartbeatAt,
                ownerUsername = ownerUsername ?: device.ownerUsername ?: existing?.ownerUsername
            )
        )
    }
}
