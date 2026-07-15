package com.company.mdm.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

/**
 * Single-row cache of the last known device info + enrollment state.
 */
@Entity(tableName = "device_info")
data class DeviceInfoEntity(
    @PrimaryKey val id: Int = 1,
    val deviceUid: String,
    val name: String,
    val model: String,
    val manufacturer: String,
    val osVersion: String,
    val appVersion: String,
    val serverDeviceId: Long?,
    val status: String?,
    val lastHeartbeatAt: Long?,
    val ownerUsername: String?
)
