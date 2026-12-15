$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$dist = (Resolve-Path (Join-Path $root 'web/dist')).Path
$output = [IO.Directory]::CreateDirectory((Join-Path $root 'bin')).FullName
$archive = Join-Path $output 'web.zip'
$temp = Join-Path $output ([IO.Path]::GetRandomFileName())

# Windows PowerShell can write backslashes into ZIP entry names.
# Amplify needs URL paths relative to the root of the compiled site.
$zip = [IO.Compression.ZipFile]::Open($temp, 'Create')
try {
    foreach ($file in Get-ChildItem -LiteralPath $dist -File -Recurse) {
        $entry = $file.FullName.Substring($dist.Length + 1).Replace('\', '/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $entry) | Out-Null
    }
} finally {
    $zip.Dispose()
}

$zip = [IO.Compression.ZipFile]::OpenRead($temp)
try {
    $required = @('index.html', 'docs/index.html', 'generated/game.wasm', 'generated/openapi.yaml')
    foreach ($page in 'index.html', 'docs/index.html') {
        $html = Get-Content -LiteralPath (Join-Path $dist $page) -Raw
        foreach ($ref in [regex]::Matches($html, '(?:src|href)="/([^"]+)"')) {
            $path = $ref.Groups[1].Value
            if (!$path.EndsWith('/')) { $required += $path }
        }
    }
    foreach ($path in $required) {
        if (!$zip.GetEntry($path).Length) { throw "Missing or empty web asset: $path" }
    }
} finally {
    $zip.Dispose()
}
[IO.File]::Copy($temp, $archive, $true)
[IO.File]::Delete($temp)
Write-Host 'Created bin/web.zip for Amplify'
