package com.company.mdm.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "keywords")
data class KeywordEntity(
    @PrimaryKey val id: Long,
    val term: String,
    val categoryId: Long?,
    val categoryName: String?,
    val severity: String,
    val matchType: String,
    val enabled: Boolean,
    val description: String?,
    val version: Int,
    val updatedAt: Long = System.currentTimeMillis()
)
