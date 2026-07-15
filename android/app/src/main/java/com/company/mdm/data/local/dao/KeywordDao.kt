package com.company.mdm.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.company.mdm.data.local.entity.KeywordEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface KeywordDao {

    @Query("SELECT * FROM keywords ORDER BY severity DESC, term ASC")
    fun observeAll(): Flow<List<KeywordEntity>>

    @Query("SELECT * FROM keywords WHERE enabled = 1")
    suspend fun getEnabled(): List<KeywordEntity>

    @Query("SELECT * FROM keywords")
    suspend fun getAll(): List<KeywordEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(keywords: List<KeywordEntity>)

    @Query("DELETE FROM keywords")
    suspend fun clear()

    @Query("SELECT COUNT(*) FROM keywords")
    suspend fun count(): Int
}
