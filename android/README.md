# MDM Android Client

Android client for the enterprise MDM (Mobile Device Management) platform.
Application id / namespace: `com.company.mdm`.

## Architecture

MVVM + Hilt DI + Repository pattern, Jetpack Compose (Material3), single-activity with
bottom-navigation.

```
com.company.mdm
├── data
│   ├── device      DeviceInfoProvider (Build.*, ANDROID_ID, battery)
│   ├── local       Room: AppDatabase, entities, DAOs
│   ├── log         Logger (writes LogEntity rows)
│   ├── prefs       SettingsDataStore (token, base URL, sync interval, log toggle)
│   ├── remote      Retrofit ApiService, DTOs, AuthInterceptor, DynamicBaseUrlInterceptor
│   └── repository  AuthRepository, DeviceRepository, SyncRepository, KeywordRepository
├── di              NetworkModule, DatabaseModule, RepositoryModule
├── domain          KeywordMatcher (CONTAINS / EXACT / REGEX), enums
├── ui              login, home, devices, keywords, logs, settings, profile, navigation, theme
├── worker          SyncWorker (WorkManager) + SyncScheduler
├── MdmApplication  (@HiltAndroidApp, WorkManager Configuration.Provider)
└── MainActivity    (@AndroidEntryPoint)
```

## Tech stack (verified compiling)

| Component | Version |
|-----------|---------|
| Gradle | 8.7 |
| Android Gradle Plugin | 8.5.2 |
| Kotlin | 1.9.24 |
| Compose Compiler | 1.5.14 |
| Compose BOM | 2024.06.00 |
| compileSdk / targetSdk | 34 |
| minSdk | 26 |
| Hilt | 2.51.1 (via KSP) |
| KSP | 1.9.24-1.0.20 |
| Room | 2.6.1 (KSP, `exportSchema = false`) |
| Retrofit | 2.11.0 (+ converter-gson) |
| OkHttp | 4.12.0 (+ logging-interceptor) |
| Gson | 2.10.1 |
| Coroutines | 1.8.1 |
| DataStore preferences | 1.1.1 |
| navigation-compose | 2.7.7 |
| WorkManager | 2.9.0 (+ androidx.hilt:hilt-work 1.2.0) |

DI for Hilt and code-gen for Room both use **KSP** (no kapt).

## Building

There is no `gradle` on PATH and no `JAVA_HOME`; use the bundled wrapper with explicit env vars:

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="/Users/facai/Library/Android/sdk"
export ANDROID_SDK_ROOT="/Users/facai/Library/Android/sdk"

cd /Users/facai/mdm-platform/android
./gradlew assembleDebug --no-daemon
```

Output APK: `app/build/outputs/apk/debug/app-debug.apk`

Install on a running emulator/device:

```bash
"$ANDROID_HOME/platform-tools/adb" install -r app/build/outputs/apk/debug/app-debug.apk
```

`local.properties` already contains `sdk.dir=/Users/facai/Library/Android/sdk`.

## Pointing the app at the backend

Default base URL is `http://10.0.2.2:8080/` — this is the Android emulator's alias for the host
machine's `localhost`, so it targets a backend running on your Mac at port 8080.

- To change it at runtime: open **Settings → Backend Base URL**, enter e.g.
  `http://10.0.2.2:8080` (a trailing slash is added automatically) and tap **Save URL**.
- The change takes effect immediately: `DynamicBaseUrlInterceptor` reads the current value from
  `BaseUrlHolder` on every request, so Retrofit does not need to be rebuilt.
- The value is persisted in DataStore and reloaded into `BaseUrlHolder` at app start
  (`MdmApplication.onCreate`).
- Cleartext HTTP is enabled for dev via `android:usesCleartextTraffic="true"` plus
  `res/xml/network_security_config.xml` (allows 10.0.2.2, localhost, 127.0.0.1).

On a physical device on the same LAN, set the base URL to your host's LAN IP, e.g.
`http://192.168.1.20:8080`.

## Feature map

| Feature | Where |
|---------|-------|
| Enterprise login (`/api/auth/login`) | `ui/login`, `AuthRepository` |
| Profile + permissions (`/api/auth/profile`) | `ui/profile` |
| Device enroll / bind (`/api/client/enroll`, `/bind`) | `ui/devices`, `DeviceRepository` |
| Heartbeat + "Sync now" (`/api/client/heartbeat`) | `ui/home`, `SyncWorker` |
| Policies (`/api/client/policies`) | `ui/devices` |
| Configs + apply (`/api/client/configs`) | `SyncRepository.fetchAndApplyConfigs` |
| Keyword sync (`/api/client/keywords`) | `KeywordRepository`, `ui/keywords` |
| Local matching (CONTAINS/EXACT/REGEX) | `domain/KeywordMatcher` |
| Hit upload (`/api/client/hits`) | `SyncRepository.uploadHits`, `SyncWorker` |
| Log upload (`/api/client/logs`, toggle-gated) | `Logger`, `SyncRepository.uploadLogs` |
| Settings (base URL, interval, log toggle, token, logout) | `ui/settings` |
| Auto update check (`/api/client/version`) | `ui/settings` (dialog → browser Intent) |

### Token handling
- `POST /api/auth/login` returns a **user JWT** → stored as `userToken` (used for `/api/auth/profile`).
- `POST /api/client/enroll` returns a **device JWT** → stored as `deviceToken` (used for all
  `/api/client/*` calls).
- `AuthInterceptor` chooses the correct Bearer token per request path. Both tokens live in
  DataStore and are mirrored into an in-memory `TokenHolder` for synchronous interceptor access.

### Background sync
`SyncWorker` (periodic, WorkManager) runs: heartbeat → apply configs → sync keywords →
upload hits → upload logs. Interval comes from configs/heartbeat (`sync.interval.seconds`),
persisted to DataStore; WorkManager enforces a 15-minute minimum. "Sync now" on Home performs the
network cycle immediately from the ViewModel.

## Notes / warnings
Build emits only deprecation warnings (`Build.SERIAL`, Compose `Divider` → `HorizontalDivider`);
these are non-fatal and intentionally left to keep min-SDK-compatible call sites.
