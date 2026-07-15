package com.company.mdm

import android.app.Application
import androidx.hilt.work.HiltWorkerFactory
import androidx.work.Configuration
import com.company.mdm.data.prefs.SettingsDataStore
import com.company.mdm.data.remote.BaseUrlHolder
import com.company.mdm.worker.SyncScheduler
import dagger.hilt.android.HiltAndroidApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltAndroidApp
class MdmApplication : Application(), Configuration.Provider {

    @Inject
    lateinit var workerFactory: HiltWorkerFactory

    @Inject
    lateinit var settingsDataStore: SettingsDataStore

    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onCreate() {
        super.onCreate()
        // Load the persisted base URL into the holder before any network call is made.
        appScope.launch {
            val baseUrl = settingsDataStore.baseUrlFlow.first()
            BaseUrlHolder.setBaseUrl(baseUrl)
            val interval = settingsDataStore.syncIntervalSecondsFlow.first()
            SyncScheduler.schedule(this@MdmApplication, interval)
        }
    }

    override val workManagerConfiguration: Configuration
        get() = Configuration.Builder()
            .setWorkerFactory(workerFactory)
            .build()
}
