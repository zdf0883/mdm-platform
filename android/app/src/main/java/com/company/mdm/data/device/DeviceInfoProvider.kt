package com.company.mdm.data.device

import android.annotation.SuppressLint
import android.content.Context
import android.os.BatteryManager
import android.os.Build
import android.provider.Settings
import com.company.mdm.BuildConfig
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Collects device identity + runtime information used for enrollment and heartbeats.
 */
@Singleton
class DeviceInfoProvider @Inject constructor(
    @ApplicationContext private val context: Context
) {
    @SuppressLint("HardwareIds")
    val deviceUid: String =
        Settings.Secure.getString(context.contentResolver, Settings.Secure.ANDROID_ID)
            ?: "unknown-${Build.MODEL}"

    val model: String = Build.MODEL ?: "unknown"

    val manufacturer: String = Build.MANUFACTURER ?: "unknown"

    val osVersion: String = Build.VERSION.RELEASE ?: Build.VERSION.SDK_INT.toString()

    val appVersion: String = BuildConfig.VERSION_NAME

    val appVersionCode: Int = BuildConfig.VERSION_CODE

    val deviceName: String = "${Build.MANUFACTURER} ${Build.MODEL}"

    val serialNumber: String? = try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Build.getSerial() else Build.SERIAL
    } catch (e: SecurityException) {
        null
    } catch (e: Exception) {
        null
    }

    fun batteryLevel(): Int {
        return try {
            val bm = context.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
            bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: -1
        } catch (e: Exception) {
            -1
        }
    }
}
