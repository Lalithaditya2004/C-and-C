# Local Android AAB Build Instructions

This guide explains how to create a locally built, Play Console-ready Android
App Bundle (`.aab`) for Two Oceans: Logic Puzzle on Windows.

The build:

- uses the existing EAS/Google Play upload key;
- includes 64-bit ARM (`arm64-v8a`) and 32-bit ARM (`armeabi-v7a`);
- excludes emulator-only `x86` and `x86_64` binaries;
- can use test ads for Play internal testing or real ads for production.

## Prerequisites

- Node.js and the project dependencies are installed.
- Java and the Android SDK/NDK are installed.
- EAS CLI is logged into the Expo account that owns the project.
- The project is linked to `@aditya221204/continental-connect`.

Run commands from PowerShell unless stated otherwise.

## One-time: download the EAS signing credentials

This is only necessary if either of these files is missing:

```text
credentials.json
credentials/android/keystore.jks
```

From the project directory:

```powershell
cd "D:\Projects\Mobile games\Continental connect"
npx eas-cli@latest credentials -p android
```

In the interactive menu:

1. Select the `play_internal` build profile.
2. Select **credentials.json: Upload/Download credentials between EAS servers and your local json**.
3. Select **Download credentials from EAS to credentials.json**.
4. Select the default Android build credentials if prompted.

The expected signing-certificate SHA-1 is:

```text
2B:A9:B6:1A:31:4C:88:17:94:BB:56:05:B7:CD:22:FF:36:6F:51:09
```

Both credential paths must remain in `.gitignore`. Never commit or share the
keystore, its aliases, or its passwords.

## Increase the Android version

Google Play requires a new, higher `versionCode` for every uploaded bundle.
Once a version code has been uploaded, it cannot be reused.

Open `android/app/build.gradle` and find:

```groovy
defaultConfig {
    // ...
    versionCode 9
    versionName "1.2.0"
}
```

For the next upload, change it to a higher integer:

```groovy
versionCode 10
versionName "1.2.1"
```

- `versionCode` is the private integer Google Play uses to order releases.
- `versionName` is the version users see.

Example progression:

| Release | versionCode | versionName |
| --- | ---: | --- |
| Earlier internal build | 6 | 1.0.1 |
| Earlier closed-test build | 7 | 1.1.0 |
| Earlier feature release | 8 | 1.1.1 |
| Current test release | 9 | 1.2.0 |
| Next patch build | 10 | 1.2.1 |

## Confirm the release signing configuration

Near the top of `android/app/build.gradle`, the file should load the downloaded
credentials without hard-coding secrets:

```groovy
import groovy.json.JsonSlurper

def projectRoot = rootDir.getAbsoluteFile().getParentFile().getAbsolutePath()
def localCredentialsFile = rootProject.file("../credentials.json")
def localAndroidCredentials = localCredentialsFile.exists()
    ? new JsonSlurper().parseText(localCredentialsFile.text).android.keystore
    : null
```

The `signingConfigs` block should contain:

```groovy
signingConfigs {
    debug {
        storeFile file("debug.keystore")
        storePassword "android"
        keyAlias "androiddebugkey"
        keyPassword "android"
    }
    release {
        if (localAndroidCredentials != null) {
            storeFile rootProject.file("../${localAndroidCredentials.keystorePath}")
            storePassword localAndroidCredentials.keystorePassword
            keyAlias localAndroidCredentials.keyAlias
            keyPassword localAndroidCredentials.keyPassword
        }
    }
}
```

The build types must use their matching configurations:

```groovy
buildTypes {
    debug {
        signingConfig signingConfigs.debug
    }
    release {
        signingConfig signingConfigs.release
        // Other release settings...
    }
}
```

Do not build for Google Play if the release block says:

```groovy
signingConfig signingConfigs.debug
```

## Build an internal-testing AAB with test ads

From PowerShell:

```powershell
cd "D:\Projects\Mobile games\Continental connect\android"

.\gradlew.bat --stop

$env:NODE_ENV = "production"
$env:EXPO_PUBLIC_USE_TEST_ADS = "true"
$env:CMAKE_BUILD_PARALLEL_LEVEL = "1"

.\gradlew.bat bundleRelease `
  --no-daemon `
  --no-parallel `
  --max-workers=1 `
  '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a'
```

The single-worker settings prevent Windows from exhausting memory while
compiling React Native C++/NDK dependencies.

## Build a production AAB with real ads

Use the same command, but set:

```powershell
$env:EXPO_PUBLIC_USE_TEST_ADS = "false"
```

Then run:

```powershell
.\gradlew.bat bundleRelease `
  --no-daemon `
  --no-parallel `
  --max-workers=1 `
  '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a'
```

## Locate and rename the bundle

Gradle writes the completed bundle here:

```text
android/app/build/outputs/bundle/release/app-release.aab
```

Copy it to the `artifacts` directory and include the version code in its name:

```powershell
cd "D:\Projects\Mobile games\Continental connect"

New-Item -ItemType Directory -Force -Path artifacts | Out-Null

Copy-Item `
  "android\app\build\outputs\bundle\release\app-release.aab" `
  "artifacts\Continental-Connect-v6.aab"
```

The repository ignores `*.aab`, so the binary will not be committed.

## Verify before uploading

Replace `v6` below with the actual version being built.

### Verify the AAB signature

```powershell
jarsigner -verify "artifacts\Continental-Connect-v6.aab"
```

Expected result:

```text
jar verified.
```

Warnings about a self-signed certificate, timestamp, or POSIX file attributes
are normal for an Android upload keystore. A verification failure is not normal.

### Verify the signing certificate

```powershell
keytool -printcert `
  -jarfile "artifacts\Continental-Connect-v6.aab" |
  Select-String "SHA1:"
```

It must print:

```text
SHA1: 2B:A9:B6:1A:31:4C:88:17:94:BB:56:05:B7:CD:22:FF:36:6F:51:09
```

Do not upload the bundle if the SHA-1 differs.

### Verify the included phone architectures

```powershell
jar tf "artifacts\Continental-Connect-v6.aab" |
  Select-String "^base/lib/" |
  ForEach-Object {
    if ($_.Line -match "^base/lib/([^/]+)/") {
      $Matches[1]
    }
  } |
  Sort-Object -Unique
```

Expected result:

```text
arm64-v8a
armeabi-v7a
```

The list should not contain `x86` or `x86_64`.

### Generate a checksum

```powershell
Get-FileHash `
  -Algorithm SHA256 `
  "artifacts\Continental-Connect-v6.aab"
```

## Upload to Google Play

1. Open Google Play Console.
2. Select Two Oceans: Logic Puzzle.
3. Open the intended testing or production track.
4. Create a new release.
5. Upload the versioned `.aab` from the `artifacts` directory.
6. Confirm that Google Play recognizes the new version code.
7. Review and publish the release to the selected track.

## Important: Expo prebuild can reset signing

Running:

```powershell
npx expo prebuild --platform android
```

can regenerate `android/app/build.gradle` and remove the custom version and
release-signing configuration.

Ordinary TypeScript, JavaScript, game-content, or asset changes do not require
`expo prebuild`. Run it only after changes to native dependencies or native Expo
configuration.

If prebuild is necessary, recheck all of these afterward:

1. `versionCode` and `versionName`
2. `JsonSlurper` and `localAndroidCredentials`
3. `signingConfigs.release`
4. `release { signingConfig signingConfigs.release }`
5. The final AAB certificate fingerprint

## Common errors

### Google Play says the certificate is different

Run the certificate verification command again. The SHA-1 must be:

```text
2B:A9:B6:1A:31:4C:88:17:94:BB:56:05:B7:CD:22:FF:36:6F:51:09
```

If it starts with `5E:8F`, the bundle was signed with the local debug key.

### Google Play says the version code was already used

Increase `versionCode`, rebuild the AAB, and upload the new file.

### Native C++ or Ninja compilation fails without a useful diagnostic

Ensure the build command contains all of:

```text
CMAKE_BUILD_PARALLEL_LEVEL=1
--no-parallel
--max-workers=1
```

Then run the build again without deleting the existing Gradle cache.
