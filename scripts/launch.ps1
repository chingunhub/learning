# Run by the desktop shortcut (launch.vbs keeps this console hidden). The launcher itself is app.mjs.
# --stop-on-close: the server stops by itself once the Blockfall window has been closed.
$root = Split-Path -Parent $PSScriptRoot
$node = Join-Path (Split-Path -Parent $root) 'runtime\node\node.exe' # an installed copy's own Node
if (-not (Test-Path $node)) { $node = (Get-Command node -ErrorAction SilentlyContinue).Source }
if (-not $node) {
  Add-Type -AssemblyName PresentationFramework
  [System.Windows.MessageBox]::Show('Node.js was not found. Install Node 24 or newer from nodejs.org and try again.', 'Blockfall') | Out-Null
  exit 1
}
Set-Location $root
$output = & $node (Join-Path $root 'scripts\app.mjs') --stop-on-close 2>&1
if ($LASTEXITCODE -ne 0) {
  # The launcher says why in plain words. With no console to print to, show it in a box.
  Add-Type -AssemblyName PresentationFramework
  [System.Windows.MessageBox]::Show(($output | Out-String).Trim(), 'Blockfall could not start') | Out-Null
  exit 1
}
