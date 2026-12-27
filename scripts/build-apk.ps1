$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$dest = Join-Path $env:TEMP 'LevelingBuild27'
$env:NODE_ENV = 'production'
$env:JAVA_HOME = Split-Path (Split-Path (Get-Command java.exe).Source)
$env:READER_PASS = Get-Content -LiteralPath "$root\signing\password.txt"
try {
  Push-Location $root
  robocopy . $dest /E /XD .git .expo .build manga manga_backup "$root\library" "$root\dist" .gradle .cxx "$root\android\build" "$root\android\app\build" /XF *.log *.apk *.zip *.webtoon password.txt /NFL /NDL /NJH /NJS /NP
  if ($LASTEXITCODE -gt 7) {throw 'Project copy failed'}
  Set-Location "$dest\android"
  .\gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=4 --console=plain
  if ($LASTEXITCODE -ne 0) {throw 'Gradle failed'}
  Copy-Item -LiteralPath 'app\build\outputs\apk\release\app-release.apk' -Destination "$root\LevelingOffline.apk"
} finally {
  Pop-Location
  Remove-Item Env:READER_PASS -ErrorAction SilentlyContinue
}


