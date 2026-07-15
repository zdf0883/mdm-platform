package com.company.mdm.data.remote.dto

// ---------- Auth ----------

data class LoginRequest(
    val username: String,
    val password: String
)

data class UserDto(
    val id: Long,
    val username: String,
    val fullName: String?,
    val email: String?,
    val role: String?,
    val permissions: List<String>?
)

data class LoginResponse(
    val token: String,
    val user: UserDto
)

// ---------- Enrollment / Device ----------

data class EnrollRequest(
    val deviceUid: String,
    val name: String,
    val model: String,
    val manufacturer: String,
    val osVersion: String,
    val appVersion: String,
    val imei: String?,
    val serialNumber: String?,
    val ownerUsername: String?
)

data class DeviceDto(
    val id: Long,
    val deviceUid: String?,
    val name: String?,
    val model: String?,
    val manufacturer: String?,
    val osVersion: String?,
    val appVersion: String?,
    val status: String?,
    val ownerUsername: String?
)

data class EnrollResponse(
    val token: String,
    val device: DeviceDto
)

data class BindRequest(
    val ownerUsername: String
)

// ---------- Heartbeat ----------

data class HeartbeatRequest(
    val batteryLevel: Int,
    val appVersion: String?,
    val osVersion: String?
)

data class HeartbeatResponse(
    val serverTime: String?,
    val status: String?,
    val syncIntervalSeconds: Long?
)

// ---------- Policies / Configs ----------

data class PolicyDto(
    val id: Long,
    val name: String?,
    val description: String?,
    val payload: String?,
    val enabled: Boolean?,
    val version: Int?
)

data class ConfigDto(
    val id: Long,
    val configKey: String?,
    val configValue: String?,
    val description: String?,
    val category: String?,
    val enabled: Boolean?,
    val version: Int?
)

// ---------- Keywords ----------

data class KeywordCategoryDto(
    val name: String?
)

data class KeywordDto(
    val id: Long,
    val term: String?,
    val categoryId: Long?,
    val severity: String?,
    val matchType: String?,
    val enabled: Boolean?,
    val description: String?,
    val version: Int?,
    val category: KeywordCategoryDto?
)

// ---------- Hits ----------

data class HitDto(
    val keywordId: Long?,
    val keywordTerm: String,
    val sourceModule: String,
    val matchedText: String,
    val context: String?,
    val severity: String,
    val occurredAt: String?
)

data class HitUploadRequest(
    val hits: List<HitDto>
)

data class HitUploadResponse(
    val inserted: Int?
)

// ---------- Logs ----------

data class LogDto(
    val level: String,
    val tag: String,
    val message: String,
    val occurredAt: String?
)

data class LogUploadRequest(
    val logs: List<LogDto>
)

data class LogUploadResponse(
    val inserted: Int?
)

// ---------- Version ----------

data class VersionLatestDto(
    val versionName: String?,
    val versionCode: Int?,
    val downloadUrl: String?,
    val changelog: String?,
    val forceUpdate: Boolean?
)

data class VersionCheckResponse(
    val hasUpdate: Boolean?,
    val latest: VersionLatestDto?
)
