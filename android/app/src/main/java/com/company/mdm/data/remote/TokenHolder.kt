package com.company.mdm.data.remote

import java.util.concurrent.atomic.AtomicReference

/**
 * In-memory cache of auth tokens so the AuthInterceptor can attach the correct Bearer header
 * synchronously. Backed by DataStore (see SettingsDataStore); loaded at app start and kept in
 * sync by AuthRepository.
 */
object TokenHolder {
    private val deviceToken = AtomicReference<String?>(null)
    private val userToken = AtomicReference<String?>(null)

    fun setDeviceToken(token: String?) = deviceToken.set(token)
    fun getDeviceToken(): String? = deviceToken.get()

    fun setUserToken(token: String?) = userToken.set(token)
    fun getUserToken(): String? = userToken.get()

    fun clear() {
        deviceToken.set(null)
        userToken.set(null)
    }
}
