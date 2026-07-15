package com.company.mdm.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.company.mdm.data.local.entity.DeviceInfoEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface DeviceInfoDao {

    @Query("SELECT * FROM device_info WHERE id = 1")
    fun observe(): Flow<DeviceInfoEntity?>

    @Query("SELECT * FROM device_info WHERE id = 1")
    suspend fun get(): DeviceInfoEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(info: DeviceInfoEntity)

    @Query("DELETE FROM device_info")
    suspend fun clear()
}
