param([string]$ApiOrigin = '')
$ErrorActionPreference = 'Stop'
$previous = @($env:GOOS, $env:GOARCH, $env:CGO_ENABLED, $env:VITE_API_ORIGIN)
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $env:GOOS = 'linux'
    $env:GOARCH = 'arm64'
    $env:CGO_ENABLED = '0'
    go build -trimpath -tags lambda,lambda.norpc -ldflags '-s -w' -o bin/lambda/bootstrap ./cmd/api
    if ($LASTEXITCODE) { throw 'Lambda build failed' }
    $env:GOOS, $env:GOARCH, $env:CGO_ENABLED = $previous[0..2]
    go run github.com/aws/aws-lambda-go/cmd/build-lambda-zip -o bin/lambda.zip bin/lambda/bootstrap
    if ($LASTEXITCODE) { throw 'Lambda packaging failed' }
    $env:VITE_API_ORIGIN = $ApiOrigin
    npm --prefix web run build
    if ($LASTEXITCODE) { throw 'Web build failed' }
    Compress-Archive -Path web/dist/* -DestinationPath bin/web.zip -Force
} finally {
    $env:GOOS, $env:GOARCH, $env:CGO_ENABLED, $env:VITE_API_ORIGIN = $previous
    Pop-Location
}
