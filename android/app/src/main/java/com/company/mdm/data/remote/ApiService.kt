package com.company.mdm.data.remote

import com.company.mdm.data.remote.dto.ApiEnvelope
import com.company.mdm.data.remote.dto.BindRequest
import com.company.mdm.data.remote.dto.ConfigDto
import com.company.mdm.data.remote.dto.DeviceDto
import com.company.mdm.data.remote.dto.EnrollRequest
import com.company.mdm.data.remote.dto.EnrollResponse
import com.company.mdm.data.remote.dto.HeartbeatRequest
import com.company.mdm.data.remote.dto.HeartbeatResponse
import com.company.mdm.data.remote.dto.HitUploadRequest
import com.company.mdm.data.remote.dto.HitUploadResponse
import com.company.mdm.data.remote.dto.KeywordDto
import com.company.mdm.data.remote.dto.LogUploadRequest
import com.company.mdm.data.remote.dto.LogUploadResponse
import com.company.mdm.data.remote.dto.LoginRequest
import com.company.mdm.data.remote.dto.LoginResponse
import com.company.mdm.data.remote.dto.PolicyDto
import com.company.mdm.data.remote.dto.UserDto
import com.company.mdm.data.remote.dto.VersionCheckResponse
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Query

interface ApiService {

    // ----- Enterprise auth (user token) -----
    @POST("api/auth/login")
    suspend fun login(@Body body: LoginRequest): ApiEnvelope<LoginResponse>

    @GET("api/auth/profile")
    suspend fun profile(): ApiEnvelope<UserDto>

    // ----- Device client endpoints (device token) -----
    @POST("api/client/enroll")
    suspend fun enroll(@Body body: EnrollRequest): ApiEnvelope<EnrollResponse>

    @POST("api/client/bind")
    suspend fun bind(@Body body: BindRequest): ApiEnvelope<DeviceDto>

    @POST("api/client/heartbeat")
    suspend fun heartbeat(@Body body: HeartbeatRequest): ApiEnvelope<HeartbeatResponse>

    @GET("api/client/policies")
    suspend fun policies(): ApiEnvelope<List<PolicyDto>>

    @GET("api/client/configs")
    suspend fun configs(): ApiEnvelope<List<ConfigDto>>

    @GET("api/client/keywords")
    suspend fun keywords(): ApiEnvelope<List<KeywordDto>>

    @POST("api/client/hits")
    suspend fun uploadHits(@Body body: HitUploadRequest): ApiEnvelope<HitUploadResponse>

    @POST("api/client/logs")
    suspend fun uploadLogs(@Body body: LogUploadRequest): ApiEnvelope<LogUploadResponse>

    @GET("api/client/version")
    suspend fun checkVersion(@Query("versionCode") versionCode: Int): ApiEnvelope<VersionCheckResponse>
}
