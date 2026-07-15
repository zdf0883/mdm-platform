package com.company.mdm.data.repository

import com.company.mdm.data.local.dao.HitDao
import com.company.mdm.data.local.dao.KeywordDao
import com.company.mdm.data.local.entity.HitEntity
import com.company.mdm.data.local.entity.KeywordEntity
import com.company.mdm.data.remote.ApiService
import com.company.mdm.domain.KeywordMatcher
import com.company.mdm.domain.MatchResult
import kotlinx.coroutines.flow.Flow

class KeywordRepository(
    private val api: ApiService,
    private val keywordDao: KeywordDao,
    private val hitDao: HitDao,
    private val matcher: KeywordMatcher
) {
    fun observeKeywords(): Flow<List<KeywordEntity>> = keywordDao.observeAll()

    fun observeHits(): Flow<List<HitEntity>> = hitDao.observeAll()

    suspend fun keywordCount(): Int = keywordDao.count()

    /**
     * Fetches enabled keywords from the server and replaces the local cache.
     */
    suspend fun syncKeywords(): Resource<Int> {
        val result = safeApiCall { api.keywords() }
        return when (result) {
            is Resource.Success -> {
                val entities = result.data
                    .filter { it.enabled != false && it.term != null }
                    .map { dto ->
                        KeywordEntity(
                            id = dto.id,
                            term = dto.term ?: "",
                            categoryId = dto.categoryId,
                            categoryName = dto.category?.name,
                            severity = dto.severity ?: "MEDIUM",
                            matchType = dto.matchType ?: "CONTAINS",
                            enabled = dto.enabled ?: true,
                            description = dto.description,
                            version = dto.version ?: 1
                        )
                    }
                keywordDao.clear()
                keywordDao.upsertAll(entities)
                Resource.Success(entities.size)
            }
            is Resource.Error -> result
        }
    }

    /**
     * Runs the local matcher against [text] and records any matches as un-synced hits.
     * Returns the list of match results found.
     */
    suspend fun scan(text: String, sourceModule: String): List<MatchResult> {
        val keywords = keywordDao.getEnabled()
        val matches = matcher.match(text, keywords)
        if (matches.isNotEmpty()) {
            val now = System.currentTimeMillis()
            hitDao.insertAll(
                matches.map { m ->
                    HitEntity(
                        keywordId = m.keywordId,
                        keywordTerm = m.keywordTerm,
                        sourceModule = sourceModule,
                        matchedText = m.matchedText,
                        context = m.context,
                        severity = m.severity.name,
                        occurredAt = now,
                        synced = false
                    )
                }
            )
        }
        return matches
    }
}
