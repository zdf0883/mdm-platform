package com.company.mdm.di

import android.content.Context
import androidx.room.Room
import com.company.mdm.data.local.AppDatabase
import com.company.mdm.data.local.dao.DeviceInfoDao
import com.company.mdm.data.local.dao.HitDao
import com.company.mdm.data.local.dao.KeywordDao
import com.company.mdm.data.local.dao.LogDao
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object DatabaseModule {

    @Provides
    @Singleton
    fun provideDatabase(@ApplicationContext context: Context): AppDatabase =
        Room.databaseBuilder(context, AppDatabase::class.java, AppDatabase.NAME)
            .fallbackToDestructiveMigration()
            .build()

    @Provides
    fun provideKeywordDao(db: AppDatabase): KeywordDao = db.keywordDao()

    @Provides
    fun provideHitDao(db: AppDatabase): HitDao = db.hitDao()

    @Provides
    fun provideLogDao(db: AppDatabase): LogDao = db.logDao()

    @Provides
    fun provideDeviceInfoDao(db: AppDatabase): DeviceInfoDao = db.deviceInfoDao()
}
