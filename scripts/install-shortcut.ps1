# Creates assets\blockfall.ico and a "Blockfall" shortcut on the desktop. Run it with: npm run shortcut
# Set BLOCKFALL_DESKTOP to put the shortcut somewhere else.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'assets'
New-Item -ItemType Directory -Force $assets | Out-Null
$icoPath = Join-Path $assets 'blockfall.ico'

# --- draw the icon (the same mark as the app's own, web/public/blockfall.svg) and wrap the PNG in an .ico
Add-Type -AssemblyName System.Drawing
$size = 256
$bmp = New-Object System.Drawing.Bitmap $size, $size
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)
$s = $size / 32.0 # the drawing is laid out on a 32 by 32 grid, like the svg
function Brush($hex) { New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($hex)) }
function RoundRect($x, $y, $w, $h, $r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddArc($x, $y, $r * 2, $r * 2, 180, 90); $p.AddArc($x + $w - $r * 2, $y, $r * 2, $r * 2, 270, 90)
  $p.AddArc($x + $w - $r * 2, $y + $h - $r * 2, $r * 2, $r * 2, 0, 90); $p.AddArc($x, $y + $h - $r * 2, $r * 2, $r * 2, 90, 90)
  $p.CloseFigure(); return $p
}
$g.FillPath((Brush '#141a26'), (RoundRect 0 0 $size $size (7 * $s)))
$g.FillPath((Brush '#f2a65a'), (RoundRect (5 * $s) (5 * $s) (10 * $s) (10 * $s) (2 * $s)))
$g.FillPath((Brush '#5aa9e6'), (RoundRect (17 * $s) (5 * $s) (10 * $s) (10 * $s) (2 * $s)))
$g.FillPath((Brush '#7bd389'), (RoundRect (17 * $s) (17 * $s) (10 * $s) (10 * $s) (2 * $s)))
$g.FillPath((Brush '#1c2433'), (RoundRect (5 * $s) (17 * $s) (10 * $s) (10 * $s) (2 * $s)))
$g.Dispose()
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$png = $ms.ToArray()
$bmp.Dispose()

$fs = [System.IO.File]::Create($icoPath)
$w = New-Object System.IO.BinaryWriter $fs
$w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]1)              # ICONDIR: reserved, type = icon, count = 1
$w.Write([Byte]0); $w.Write([Byte]0); $w.Write([Byte]0); $w.Write([Byte]0) # 256 by 256 (0 means 256), no palette
$w.Write([UInt16]1); $w.Write([UInt16]32)                                  # planes, bits per pixel
$w.Write([UInt32]$png.Length); $w.Write([UInt32]22)                        # size, offset
$w.Write($png)
$w.Close()

# --- the shortcut
$desktop = if ($env:BLOCKFALL_DESKTOP) { $env:BLOCKFALL_DESKTOP } else { [Environment]::GetFolderPath('Desktop') }
$lnkPath = Join-Path $desktop 'Blockfall.lnk'
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($lnkPath)
$lnk.TargetPath = Join-Path $env:WINDIR 'System32\wscript.exe'
$lnk.Arguments = '"' + (Join-Path $root 'scripts\launch.vbs') + '"'
$lnk.WorkingDirectory = $root
$lnk.IconLocation = "$icoPath,0"
$lnk.Description = 'Blockfall: learn JavaScript game development by building a falling-block game'
$lnk.Save()

Write-Output "Created $lnkPath"
