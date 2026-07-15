package com.company.mdm.data.local

import androidx.room.Database
import androidx.room.RoomDatabase
import com.company.mdm.data.local.dao.DeviceInfoDao
import com.company.mdm.data.local.dao.HitDao
import com.company.mdm.data.local.dao.KeywordDao
import com.company.mdm.data.local.dao.LogDao
import com.company.mdm.data.local.entity.DeviceInfoEntity
import com.company.mdm.data.local.entity.HitEntity
import com.company.mdm.data.local.entity.KeywordEntity
import com.company.mdm.data.local.entity.LogEntity

@Database(
    entities = [
        KeywordEntity::class,
        HitEntity::class,
        LogEntity::class,
        DeviceInfoEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun keywordDao(): KeywordDao
    abstract fun hitDao(): HitDao
    abstract fun logDao(): LogDao
    abstract fun deviceInfoDao(): DeviceInfoDao

    companion object {
        const val NAME = "mdm.db"
    }
}
