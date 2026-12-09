# Builds the Android APK (debug-signed, installable by sideloading).
# Usage (from the project root):  powershell -ExecutionPolicy Bypass -File tools\build-android.ps1
# Needs: Node, the Android SDK (Android Studio), and a JDK 21 (auto-detected below).
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# 1. Copy the web app into the Capacitor web dir
$www = Join-Path $root 'android-app\www'
if (Test-Path $www) { Remove-Item -Recurse -Force $www }
New-Item -ItemType Directory -Force $www | Out-Null
Copy-Item index.html, manifest.webmanifest $www
foreach ($d in 'css', 'js', 'vendor', 'fonts', 'icons') { Copy-Item $d (Join-Path $www $d) -Recurse }
New-Item -ItemType Directory -Force (Join-Path $www 'content') | Out-Null
Get-ChildItem content\*.md | Where-Object Name -ne 'FORMAT.md' | Copy-Item -Destination (Join-Path $www 'content')

# 2. Sync into the native project
Set-Location (Join-Path $root 'android-app')
if (-not (Test-Path node_modules)) { npm install --silent }
npx cap sync android

# 3. Build with a JDK 21 (Gradle 8.x cannot run on newer JDKs)
$jdkCandidates = @("$env:LOCALAPPDATA\nightshift-jdk21", $env:JAVA_HOME, 'C:\Program Files\Android\Android Studio\jbr') | Where-Object { $_ -and (Test-Path "$_\bin\java.exe") }
foreach ($j in $jdkCandidates) { $v = (cmd /c "`"$j\bin\java.exe`" -version 2>&1" | Select-Object -First 1) -join ''; if ($v -match '"21') { $env:JAVA_HOME = $j; break } }
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
Set-Location (Join-Path $root 'android-app\android')
.\gradlew.bat assembleDebug --no-daemon -q

# 4. Copy the APK to dist/
$apk = Join-Path $root 'android-app\android\app\build\outputs\apk\debug\app-debug.apk'
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
Copy-Item $apk (Join-Path $dist 'NIGHTSHIFT.apk') -Force
Write-Host "APK ready: $dist\NIGHTSHIFT.apk"
