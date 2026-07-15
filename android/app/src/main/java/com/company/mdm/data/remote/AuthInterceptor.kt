package com.company.mdm.data.remote

import okhttp3.Interceptor
import okhttp3.Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Injects the correct Bearer token based on the request path:
 *  - client endpoints  -> device token
 *  - auth profile       -> user token
 *  - auth login         -> no token
 * Also rewrites the request to point at the currently-configured base URL host.
 */
@Singleton
class AuthInterceptor @Inject constructor() : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val original = chain.request()
        val path = original.url.encodedPath

        val builder = original.newBuilder()

        val token: String? = when {
            path.contains("/api/client/") -> TokenHolder.getDeviceToken()
            path.contains("/api/auth/profile") -> TokenHolder.getUserToken()
            else -> null
        }

        if (!token.isNullOrBlank()) {
            builder.header("Authorization", "Bearer $token")
        }
        builder.header("Accept", "application/json")

        return chain.proceed(builder.build())
    }
}
