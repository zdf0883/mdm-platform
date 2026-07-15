package com.company.mdm.data.remote

import java.util.concurrent.atomic.AtomicReference

/**
 * Holds the currently-active backend base URL. OkHttp reads this on every request via a
 * dynamic base-url interceptor so that changing the URL in Settings takes effect without
 * rebuilding the Retrofit instance.
 */
object BaseUrlHolder {
    const val DEFAULT_BASE_URL = "http://10.0.2.2:8080/"

    private val baseUrl = AtomicReference(DEFAULT_BASE_URL)

    fun setBaseUrl(url: String?) {
        if (url.isNullOrBlank()) {
            baseUrl.set(DEFAULT_BASE_URL)
            return
        }
        baseUrl.set(if (url.endsWith("/")) url else "$url/")
    }

    fun getBaseUrl(): String = baseUrl.get()
}
