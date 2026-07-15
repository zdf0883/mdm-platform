package com.company.mdm.ui.keywords

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.company.mdm.data.local.entity.KeywordEntity
import com.company.mdm.data.repository.KeywordRepository
import com.company.mdm.data.repository.Resource
import com.company.mdm.domain.MatchResult
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

data class KeywordsUiState(
    val syncing: Boolean = false,
    val scanning: Boolean = false,
    val inputText: String = "",
    val lastMatches: List<MatchResult> = emptyList(),
    val message: String? = null,
    val error: String? = null
)

@HiltViewModel
class KeywordsViewModel @Inject constructor(
    private val keywordRepository: KeywordRepository
) : ViewModel() {

    val keywords: StateFlow<List<KeywordEntity>> =
        keywordRepository.observeKeywords().stateIn(
            viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList()
        )

    private val _state = MutableStateFlow(KeywordsUiState())
    val state: StateFlow<KeywordsUiState> = _state.asStateFlow()

    // Sample business data the scanner runs over in addition to the user's input.
    private val sampleBusinessData = listOf(
        "Customer record: contact john.doe@example.com regarding invoice INV-2024-0091.",
        "Internal memo: do not share the confidential merger plan before Q3.",
        "Support ticket #4521: user reports password reset failure.",
        "Meeting notes: discuss competitor pricing and the secret roadmap."
    )

    fun onInputChange(value: String) {
        _state.value = _state.value.copy(inputText = value)
    }

    fun syncKeywords() {
        _state.value = _state.value.copy(syncing = true, error = null, message = null)
        viewModelScope.launch {
            when (val result = keywordRepository.syncKeywords()) {
                is Resource.Success ->
                    _state.value = _state.value.copy(syncing = false, message = "Synced ${result.data} keyword(s)")
                is Resource.Error ->
                    _state.value = _state.value.copy(syncing = false, error = result.message)
            }
        }
    }

    fun scan() {
        _state.value = _state.value.copy(scanning = true, error = null, message = null)
        viewModelScope.launch {
            val allMatches = mutableListOf<MatchResult>()

            val input = _state.value.inputText
            if (input.isNotBlank()) {
                allMatches += keywordRepository.scan(input, "manual-scan")
            }
            sampleBusinessData.forEach { line ->
                allMatches += keywordRepository.scan(line, "sample-data")
            }

            _state.value = _state.value.copy(
                scanning = false,
                lastMatches = allMatches,
                message = if (allMatches.isEmpty()) "No matches found" else "Found ${allMatches.size} match(es); recorded as hits"
            )
        }
    }

    fun clearMessage() {
        _state.value = _state.value.copy(message = null, error = null)
    }
}
