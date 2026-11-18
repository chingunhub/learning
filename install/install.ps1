# Blockfall installer for Windows. `npm run release` stamps the versions and hashes in below.
# Needs no admin rights and is safe to run twice. Running it again updates, after backing up progress.
# BLOCKFALL_RELEASE: where the release lives, a URL or a folder. BLOCKFALL_HOME: where to install.
& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'
  $manifest = @'
__MANIFEST__
'@ | ConvertFrom-Json

  $home_ = if ($env:BLOCKFALL_HOME) { $env:BLOCKFALL_HOME } else { Join-Path $env:LOCALAPPDATA 'Blockfall' }
  $release = if ($env:BLOCKFALL_RELEASE) { $env:BLOCKFALL_RELEASE } else { $manifest.releaseUrl }
  $runtime = Join-Path $home_ 'runtime'
  $app = Join-Path $home_ 'app'
  $data = Join-Path $home_ 'data'
  $downloads = Join-Path $home_ 'downloads'
  $node = Join-Path $runtime 'node\node.exe'
  $tar = Join-Path $env:WINDIR 'System32\tar.exe'
  $curl = Join-Path $env:WINDIR 'System32\curl.exe'

  function Step($text) { Write-Host "==> $text" -ForegroundColor Yellow }

  # stderr from a program isn't an error here, only its exit code is.
  function Native($file, [string[]]$arguments, $failure) {
    $ErrorActionPreference = 'Continue'
    & $file @arguments
    if ($LASTEXITCODE -ne 0) { throw $failure }
  }

  function HashOf($path) { (Get-FileHash $path -Algorithm SHA256).Hash.ToLower() }

  # Keeps a partial download in a .part file, so a dropped connection resumes when the line is run again.
  function Fetch($source, $path, $sha256) {
    if ((Test-Path $path) -and (HashOf $path) -eq $sha256) { return }
    Remove-Item $path -ErrorAction SilentlyContinue
    $part = "$path.part"
    if (Test-Path -LiteralPath $source) { Copy-Item -LiteralPath $source $part -Force }
    else {
      try {
        Native $curl @('-#fL', '--retry', '3', '--retry-delay', '2', '-C', '-', '-o', $part, $source) "Couldn't download $source. Check your connection and run the line again."
      } catch {
        # 33: this server can't resume, so the next run has to start from nothing.
        if ($LASTEXITCODE -eq 33) { Remove-Item $part -ErrorAction SilentlyContinue }
        throw
      }
    }
    if ((HashOf $part) -ne $sha256) {
      Remove-Item $part
      throw "The download of $(Split-Path -Leaf $path) didn't match its checksum, so it was deleted. Run the line again."
    }
    Move-Item $part $path -Force
  }

  function FromRelease($file) { if ($release -match '^https?:') { "$release/$file" } else { Join-Path $release $file } }

  if (-not $release) { throw 'This installer has no release address. Set BLOCKFALL_RELEASE.' }
  if ($env:PROCESSOR_ARCHITECTURE -ne 'AMD64') { throw "Blockfall needs 64-bit Intel or AMD Windows, and this is $env:PROCESSOR_ARCHITECTURE." }
  foreach ($tool in @($tar, $curl)) {
    if (-not (Test-Path $tool)) { throw "$tool is missing. Blockfall needs Windows 10 version 1803 or newer." }
  }
  New-Item -ItemType Directory -Force $home_, $runtime, $data, $downloads | Out-Null
  $free = [System.IO.DriveInfo]::new([System.IO.Path]::GetPathRoot((Resolve-Path $home_).Path)).AvailableFreeSpace
  if ($free -lt 1GB) { throw "Blockfall needs 1 GB of free space, and this drive has $([math]::Round($free / 1GB, 1)) GB." }

  if (Test-Path (Join-Path $app 'scripts\app.mjs')) {
    Step 'Closing the running copy'
    if (Test-Path $node) { & $node (Join-Path $app 'scripts\app.mjs') stop; Start-Sleep -Seconds 3 }
  }

  if (-not ((Test-Path $node) -and (& $node --version) -eq "v$($manifest.node.version)")) {
    Step "Downloading Node $($manifest.node.version)"
    $zip = Join-Path $downloads 'node.zip'
    Fetch $manifest.node.'win-x64'.url $zip $manifest.node.'win-x64'.sha256
    $unpacked = Join-Path $downloads 'node-unpacked'
    Remove-Item $unpacked -Recurse -Force -ErrorAction SilentlyContinue
    New-Item -ItemType Directory $unpacked | Out-Null
    Native $tar @('-xf', $zip, '-C', $unpacked) "Couldn't unpack Node."
    Remove-Item (Join-Path $runtime 'node') -Recurse -Force -ErrorAction SilentlyContinue
    Move-Item (Get-ChildItem $unpacked -Directory | Select-Object -First 1).FullName (Join-Path $runtime 'node')
    Remove-Item $unpacked, $zip -Recurse -Force
  }

  Step "Downloading Blockfall $($manifest.app.version)"
  $package = Join-Path $downloads $manifest.app.file
  Fetch (FromRelease $manifest.app.file) $package $manifest.app.sha256
  $stage = Join-Path $home_ 'app.new'
  Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
  New-Item -ItemType Directory $stage | Out-Null
  Native $tar @('-xzf', $package, '-C', $stage, '--strip-components=1') "Couldn't unpack Blockfall."
  # A failed release must never reach the learner's working copy, so this all happens in the new folder.
  $env:PATH = (Split-Path $node) + ';' + $env:PATH
  Push-Location $stage
  try {
    Step 'Installing packages'
    Native (Join-Path $runtime 'node\npm.cmd') @('ci', '--omit=dev', '--no-audit', '--no-fund', '--loglevel=error') "Couldn't install packages. Check your connection and run the line again."
  } finally { Pop-Location }

  $progress = Join-Path $data 'progress.json'
  if (Test-Path $progress) {
    $backups = Join-Path $data 'backups'
    New-Item -ItemType Directory -Force $backups | Out-Null
    Copy-Item $progress (Join-Path $backups ('progress-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.json'))
  }

  $old = Join-Path $home_ 'app.old'
  Remove-Item $old -Recurse -Force -ErrorAction SilentlyContinue
  if (Test-Path $app) { Rename-Item $app 'app.old' }
  try { Rename-Item $stage 'app' }
  catch {
    if (Test-Path $old) { Rename-Item $old 'app' }
    throw 'Blockfall is still in use. Close it and run the line again.'
  }
  Remove-Item $old -Recurse -Force -ErrorAction SilentlyContinue

  if (-not $env:BLOCKFALL_NO_ICON) {
    Step 'Adding the desktop icon'
    Native powershell.exe @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $app 'scripts\install-shortcut.ps1')) "Couldn't create the desktop icon." | Out-Null
  }

  Step 'Opening Blockfall'
  $launcher = @((Join-Path $app 'scripts\app.mjs'), '--stop-on-close')
  if ($env:BLOCKFALL_NO_OPEN) { $launcher = @((Join-Path $app 'scripts\app.mjs'), '--no-open') }
  Native $node $launcher 'Blockfall was installed but would not start.'
  Write-Host "Done. Blockfall is on your desktop, and installed in $home_" -ForegroundColor Green
}
