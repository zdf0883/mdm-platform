package com.company.mdm.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import com.company.mdm.data.local.entity.HitEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface HitDao {

    @Query("SELECT * FROM hits ORDER BY occurredAt DESC")
    fun observeAll(): Flow<List<HitEntity>>

    @Query("SELECT * FROM hits WHERE synced = 0 ORDER BY occurredAt ASC")
    suspend fun getUnsynced(): List<HitEntity>

    @Insert
    suspend fun insert(hit: HitEntity): Long

    @Insert
    suspend fun insertAll(hits: List<HitEntity>)

    @Query("UPDATE hits SET synced = 1 WHERE id IN (:ids)")
    suspend fun markSynced(ids: List<Long>)

    @Query("SELECT COUNT(*) FROM hits WHERE synced = 0")
    fun observeUnsyncedCount(): Flow<Int>

    @Query("DELETE FROM hits")
    suspend fun clear()
}
