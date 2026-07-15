package com.company.mdm.di

import com.company.mdm.data.device.DeviceInfoProvider
import com.company.mdm.data.local.dao.DeviceInfoDao
import com.company.mdm.data.local.dao.HitDao
import com.company.mdm.data.local.dao.KeywordDao
import com.company.mdm.data.local.dao.LogDao
import com.company.mdm.data.prefs.SettingsDataStore
import com.company.mdm.data.remote.ApiService
import com.company.mdm.data.repository.AuthRepository
import com.company.mdm.data.repository.DeviceRepository
import com.company.mdm.data.repository.KeywordRepository
import com.company.mdm.data.repository.SyncRepository
import com.company.mdm.domain.KeywordMatcher
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object RepositoryModule {

    @Provides
    @Singleton
    fun provideAuthRepository(
        api: ApiService,
        settings: SettingsDataStore
    ): AuthRepository = AuthRepository(api, settings)

    @Provides
    @Singleton
    fun provideDeviceRepository(
        api: ApiService,
        deviceInfo: DeviceInfoProvider,
        deviceInfoDao: DeviceInfoDao,
        settings: SettingsDataStore
    ): DeviceRepository = DeviceRepository(api, deviceInfo, deviceInfoDao, settings)

    @Provides
    @Singleton
    fun provideKeywordRepository(
        api: ApiService,
        keywordDao: KeywordDao,
        hitDao: HitDao,
        matcher: KeywordMatcher
    ): KeywordRepository = KeywordRepository(api, keywordDao, hitDao, matcher)

    @Provides
    @Singleton
    fun provideSyncRepository(
        api: ApiService,
        hitDao: HitDao,
        logDao: LogDao,
        settings: SettingsDataStore
    ): SyncRepository = SyncRepository(api, hitDao, logDao, settings)
}
