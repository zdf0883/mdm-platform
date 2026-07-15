package com.company.mdm.worker

import android.content.Context
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.company.mdm.data.log.Logger
import com.company.mdm.data.prefs.SettingsDataStore
import com.company.mdm.data.remote.TokenHolder
import com.company.mdm.data.repository.DeviceRepository
import com.company.mdm.data.repository.KeywordRepository
import com.company.mdm.data.repository.Resource
import com.company.mdm.data.repository.SyncRepository
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import kotlinx.coroutines.flow.first

/**
 * Periodic worker that performs the full device sync cycle:
 *  heartbeat -> apply configs -> sync keywords -> upload hits -> upload logs.
 * All steps are best-effort; a failure in one step does not abort the others.
 */
@HiltWorker
class SyncWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted params: WorkerParameters,
    private val deviceRepository: DeviceRepository,
    private val keywordRepository: KeywordRepository,
    private val syncRepository: SyncRepository,
    private val settings: SettingsDataStore,
    private val logger: Logger
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        // Ensure tokens are loaded into the holder for this process.
        TokenHolder.setDeviceToken(settings.deviceTokenFlow.first())
        TokenHolder.setUserToken(settings.userTokenFlow.first())

        if (TokenHolder.getDeviceToken().isNullOrBlank()) {
            logger.w(TAG, "SyncWorker skipped: device not enrolled")
            return Result.success()
        }

        logger.i(TAG, "SyncWorker started")

        runStep("heartbeat") { deviceRepository.heartbeat() }
        runStep("configs") { syncRepository.fetchAndApplyConfigs() }
        runStep("keywords") { keywordRepository.syncKeywords() }
        runStep("hits") { syncRepository.uploadHits() }
        runStep("logs") { syncRepository.uploadLogs() }

        logger.i(TAG, "SyncWorker finished")
        return Result.success()
    }

    private suspend fun <T> runStep(name: String, block: suspend () -> Resource<T>) {
        when (val result = block()) {
            is Resource.Success -> logger.d(TAG, "step '$name' ok: ${result.data}")
            is Resource.Error -> logger.w(TAG, "step '$name' failed: ${result.message}")
        }
    }

    companion object {
        const val TAG = "SyncWorker"
    }
}
