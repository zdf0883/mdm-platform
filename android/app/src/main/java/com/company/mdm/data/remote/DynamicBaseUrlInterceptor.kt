package com.company.mdm.data.remote

import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Rewrites every request's scheme/host/port to the current value in [BaseUrlHolder], so the
 * effective backend can be changed at runtime from the Settings screen. Retrofit is created with
 * a placeholder base URL that only supplies the relative path resolution.
 */
@Singleton
class DynamicBaseUrlInterceptor @Inject constructor() : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val original = chain.request()
        val base = BaseUrlHolder.getBaseUrl().toHttpUrlOrNull() ?: return chain.proceed(original)

        val newUrl = original.url.newBuilder()
            .scheme(base.scheme)
            .host(base.host)
            .port(base.port)
            .build()

        val request = original.newBuilder().url(newUrl).build()
        return chain.proceed(request)
    }
}
