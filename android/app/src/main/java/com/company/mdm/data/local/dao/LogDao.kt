package com.company.mdm.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import com.company.mdm.data.local.entity.LogEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface LogDao {

    @Query("SELECT * FROM logs ORDER BY occurredAt DESC LIMIT 500")
    fun observeRecent(): Flow<List<LogEntity>>

    @Query("SELECT * FROM logs WHERE synced = 0 ORDER BY occurredAt ASC")
    suspend fun getUnsynced(): List<LogEntity>

    @Insert
    suspend fun insert(log: LogEntity): Long

    @Query("UPDATE logs SET synced = 1 WHERE id IN (:ids)")
    suspend fun markSynced(ids: List<Long>)

    @Query("DELETE FROM logs")
    suspend fun clear()

    @Query("SELECT COUNT(*) FROM logs")
    suspend fun count(): Int
}
