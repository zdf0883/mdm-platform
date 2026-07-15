package com.company.mdm.domain

import com.company.mdm.data.local.entity.KeywordEntity
import java.util.regex.PatternSyntaxException
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Result of matching a single keyword against a piece of text.
 */
data class MatchResult(
    val keywordId: Long?,
    val keywordTerm: String,
    val matchedText: String,
    val context: String,
    val severity: Severity
)

/**
 * Mirrors the server-side keyword matching logic:
 *  - CONTAINS: case-insensitive substring match
 *  - EXACT:    case-insensitive equality of the whole text (trimmed)
 *  - REGEX:    Kotlin Regex with IGNORE_CASE; PatternSyntaxException is caught and treated as no-match
 */
@Singleton
class KeywordMatcher @Inject constructor() {

    private val contextRadius = 24

    fun match(text: String, keywords: List<KeywordEntity>): List<MatchResult> {
        if (text.isEmpty()) return emptyList()
        val results = mutableListOf<MatchResult>()
        for (keyword in keywords) {
            if (!keyword.enabled) continue
            when (MatchType.fromString(keyword.matchType)) {
                MatchType.CONTAINS -> matchContains(text, keyword)?.let { results.add(it) }
                MatchType.EXACT -> matchExact(text, keyword)?.let { results.add(it) }
                MatchType.REGEX -> matchRegex(text, keyword)?.let { results.add(it) }
            }
        }
        return results
    }

    private fun matchContains(text: String, keyword: KeywordEntity): MatchResult? {
        val term = keyword.term
        if (term.isEmpty()) return null
        val index = text.indexOf(term, ignoreCase = true)
        if (index < 0) return null
        val matched = text.substring(index, index + term.length)
        return build(keyword, matched, contextOf(text, index, matched.length))
    }

    private fun matchExact(text: String, keyword: KeywordEntity): MatchResult? {
        val trimmed = text.trim()
        if (trimmed.equals(keyword.term.trim(), ignoreCase = true)) {
            return build(keyword, trimmed, trimmed)
        }
        return null
    }

    private fun matchRegex(text: String, keyword: KeywordEntity): MatchResult? {
        return try {
            val regex = Regex(keyword.term, RegexOption.IGNORE_CASE)
            val found = regex.find(text) ?: return null
            build(keyword, found.value, contextOf(text, found.range.first, found.value.length))
        } catch (e: PatternSyntaxException) {
            null
        } catch (e: IllegalArgumentException) {
            null
        }
    }

    private fun build(keyword: KeywordEntity, matched: String, context: String): MatchResult =
        MatchResult(
            keywordId = keyword.id,
            keywordTerm = keyword.term,
            matchedText = matched,
            context = context,
            severity = Severity.fromString(keyword.severity)
        )

    private fun contextOf(text: String, index: Int, length: Int): String {
        val start = (index - contextRadius).coerceAtLeast(0)
        val end = (index + length + contextRadius).coerceAtMost(text.length)
        val prefix = if (start > 0) "…" else ""
        val suffix = if (end < text.length) "…" else ""
        return prefix + text.substring(start, end) + suffix
    }
}
