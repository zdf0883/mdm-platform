package com.company.mdm.data.log

import com.company.mdm.data.local.dao.LogDao
import com.company.mdm.data.local.entity.LogEntity
import com.company.mdm.domain.LogLevel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Persists structured log records into Room so they can be uploaded by the SyncWorker.
 */
@Singleton
class Logger @Inject constructor(
    private val logDao: LogDao
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    fun d(tag: String, message: String) = write(LogLevel.DEBUG, tag, message)
    fun i(tag: String, message: String) = write(LogLevel.INFO, tag, message)
    fun w(tag: String, message: String) = write(LogLevel.WARN, tag, message)
    fun e(tag: String, message: String) = write(LogLevel.ERROR, tag, message)

    fun write(level: LogLevel, tag: String, message: String) {
        android.util.Log.println(
            when (level) {
                LogLevel.DEBUG -> android.util.Log.DEBUG
                LogLevel.INFO -> android.util.Log.INFO
                LogLevel.WARN -> android.util.Log.WARN
                LogLevel.ERROR -> android.util.Log.ERROR
            },
            tag,
            message
        )
        scope.launch {
            logDao.insert(
                LogEntity(
                    level = level.name,
                    tag = tag,
                    message = message,
                    occurredAt = System.currentTimeMillis(),
                    synced = false
                )
            )
        }
    }
}
