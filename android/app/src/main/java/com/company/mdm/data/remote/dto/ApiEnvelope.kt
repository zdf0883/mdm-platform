package com.company.mdm.data.remote.dto

/**
 * Standard API envelope: { "code": 0, "message": "...", "data": <T> }
 */
data class ApiEnvelope<T>(
    val code: Int,
    val message: String?,
    val data: T?
)
