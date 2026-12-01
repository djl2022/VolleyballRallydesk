param(
    [Parameter(Mandatory=$true)][string]$InnoCompiler,
    [Parameter(Mandatory=$true)][string]$WebViewPackage,
    [string]$OutputDirectory
)
$ErrorActionPreference = 'Stop'
$sourceDir = $PSScriptRoot
$repoDir = (Resolve-Path (Join-Path $sourceDir '../..')).Path
if (!$OutputDirectory) { $OutputDirectory = Split-Path $repoDir -Parent }
$outDir = (Resolve-Path $OutputDirectory).Path
$iscc = (Resolve-Path $InnoCompiler).Path
$sdk = (Resolve-Path $WebViewPackage).Path
$sdkHash = 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $sdk).Hash -ne $sdkHash) {
    throw 'Expected the official Microsoft.Web.WebView2 1.0.2903.40 package.'
}
$csc = Join-Path $env:WINDIR 'Microsoft.NET/Framework/v4.0.30319/csc.exe'
$tempBase = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$stage = Join-Path $tempBase ('RallyDesk-compile-' + [Guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $stage

function Write-ApplicationIcon([string]$InputPng, [string]$OutputIco) {
    Add-Type -AssemblyName System.Drawing
    $source = [Drawing.Image]::FromFile($InputPng)
    $sizes = @(16, 24, 32, 48, 64, 128, 256)
    $images = @()
    try {
        foreach ($size in $sizes) {
            $bitmap = [Drawing.Bitmap]::new($size, $size)
            $graphics = [Drawing.Graphics]::FromImage($bitmap)
            $memory = [IO.MemoryStream]::new()
            try {
                $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                $graphics.DrawImage($source, 0, 0, $size, $size)
                $bitmap.Save($memory, [Drawing.Imaging.ImageFormat]::Png)
                $images += ,$memory.ToArray()
            } finally { $memory.Dispose(); $graphics.Dispose(); $bitmap.Dispose() }
        }
    } finally { $source.Dispose() }
    $writer = [IO.BinaryWriter]::new([IO.File]::Create($OutputIco))
    try {
        $writer.Write([uint16]0); $writer.Write([uint16]1); $writer.Write([uint16]$sizes.Count)
        $offset = 6 + 16 * $sizes.Count
        for ($i = 0; $i -lt $sizes.Count; $i++) {
            $dimension = [byte]($sizes[$i] % 256)
            $writer.Write($dimension); $writer.Write($dimension); $writer.Write([uint16]0)
            $writer.Write([uint16]1); $writer.Write([uint16]32)
            $writer.Write([uint32]$images[$i].Length); $writer.Write([uint32]$offset)
            $offset += $images[$i].Length
        }
        foreach ($bytes in $images) { $writer.Write([byte[]]$bytes) }
    } finally { $writer.Dispose() }
}

try {
    $siteDir = New-Item -ItemType Directory -Path (Join-Path $stage 'site')
    Copy-Item -LiteralPath (Join-Path $repoDir 'dist/downloads/RallyDesk.html') -Destination (Join-Path $siteDir.FullName 'index.html')
    Write-ApplicationIcon (Join-Path $repoDir 'dist/app-icons/icon-512.png') (Join-Path $stage 'RallyDesk.ico')
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::OpenRead($sdk)
    try {
        $entries = @{
            'lib/net462/Microsoft.Web.WebView2.Core.dll' = 'Microsoft.Web.WebView2.Core.dll'
            'lib/net462/Microsoft.Web.WebView2.WinForms.dll' = 'Microsoft.Web.WebView2.WinForms.dll'
            'runtimes/win-x86/native/WebView2Loader.dll' = 'WebView2Loader.dll'
            'LICENSE.txt' = 'WebView2-LICENSE.txt'
        }
        foreach ($pair in $entries.GetEnumerator()) {
            [IO.Compression.ZipFileExtensions]::ExtractToFile($zip.GetEntry($pair.Key), (Join-Path $stage $pair.Value))
        }
    } finally { $zip.Dispose() }
    $compilerArgs = @('/nologo', '/target:winexe', '/platform:x86', '/optimize+', '/codepage:65001',
        "/win32icon:$stage/RallyDesk.ico", "/out:$stage/RallyDesk.exe", '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll',
        "/r:$stage/Microsoft.Web.WebView2.Core.dll", "/r:$stage/Microsoft.Web.WebView2.WinForms.dll",
        (Join-Path $sourceDir 'Desktop.cs'))
    & $csc @compilerArgs
    if ($LASTEXITCODE -ne 0) { throw "C# compiler exited with $LASTEXITCODE" }
    & $iscc '/Qp' "/DStage=$stage" "/DOutput=$outDir" (Join-Path $sourceDir 'RallyDesk.iss')
    if ($LASTEXITCODE -ne 0) { throw "Inno Setup exited with $LASTEXITCODE" }
    Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $outDir 'RallyDesk-Setup.exe')
} finally {
    $resolved = (Resolve-Path -LiteralPath $stage).Path
    if ([IO.Path]::GetDirectoryName($resolved).TrimEnd('\') -eq $tempBase.TrimEnd('\') -and
        [IO.Path]::GetFileName($resolved) -match '^RallyDesk-compile-[a-f0-9]{32}$') {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
