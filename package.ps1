$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$game = Get-Item -LiteralPath (Join-Path $PSScriptRoot '守卫我的电脑桌面.html')
$stream = [System.IO.File]::Create((Join-Path $PSScriptRoot '守卫我的电脑桌面-网页包.zip'))
try {
    $zip = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $game.FullName, 'index.html')
    } finally {
        $zip.Dispose()
    }
} finally {
    $stream.Dispose()
}
