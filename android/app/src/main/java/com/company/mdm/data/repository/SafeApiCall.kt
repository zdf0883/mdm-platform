package com.company.mdm.data.repository

import com.company.mdm.data.remote.dto.ApiEnvelope
import retrofit2.HttpException
import java.io.IOException

/**
 * Executes an API call returning an [ApiEnvelope] and unwraps it into a [Resource].
 * Treats code == 0 as success (per the backend contract).
 */
suspend fun <T> safeApiCall(block: suspend () -> ApiEnvelope<T>): Resource<T> {
    return try {
        val envelope = block()
        if (envelope.code == 0 && envelope.data != null) {
            Resource.Success(envelope.data)
        } else if (envelope.code == 0 && envelope.data == null) {
            @Suppress("UNCHECKED_CAST")
            Resource.Success(Unit as T)
        } else {
            Resource.Error(envelope.message ?: "Server returned code ${envelope.code}")
        }
    } catch (e: HttpException) {
        Resource.Error("HTTP ${e.code()}: ${e.message()}")
    } catch (e: IOException) {
        Resource.Error("Network error: ${e.message ?: "unable to reach server"}")
    } catch (e: Exception) {
        Resource.Error(e.message ?: "Unexpected error")
    }
}
