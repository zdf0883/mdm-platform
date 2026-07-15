package com.company.mdm.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "hits")
data class HitEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val keywordId: Long?,
    val keywordTerm: String,
    val sourceModule: String,
    val matchedText: String,
    val context: String,
    val severity: String,
    val occurredAt: Long,
    val synced: Boolean = false
)
