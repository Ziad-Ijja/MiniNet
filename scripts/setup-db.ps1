
$ErrorActionPreference = "Stop"

# Locate psql.exe
$psqlCommand = Get-Command psql.exe -ErrorAction SilentlyContinue

if ($psqlCommand) {
    $psql = $psqlCommand.Source
}
else {
    $pgRoot = "C:\Program Files\PostgreSQL"

    if (Test-Path $pgRoot) {
        $psql = Get-ChildItem $pgRoot -Directory |
            Where-Object { $_.Name -match '^\d+(\.\d+)*$' } |
            Sort-Object { [int]($_.Name -split '\.')[0] } -Descending |
            ForEach-Object { Join-Path $_.FullName "bin\psql.exe" } |
            Where-Object { Test-Path $_ } |
            Select-Object -First 1
    }
}

if (-not $psql) {
    throw "PostgreSQL not found. Add its bin directory to PATH."
}

Write-Host "PostgreSQL detected: $psql" -ForegroundColor Cyan

# Start PostgreSQL service if necessary
$pgService = Get-Service |
    Where-Object { $_.Name -match '^postgresql' } |
    Select-Object -First 1

if (-not $pgService) {
    throw "PostgreSQL service not found. Make sure PostgreSQL is installed."
}

if ($pgService.Status -ne "Running") {
    Write-Host "Starting PostgreSQL service..."
    Start-Service -Name $pgService.Name
}

# Wait for PostgreSQL to become available
$ready = $false

for ($i = 0; $i -lt 15; $i++) {
    if (Test-NetConnection localhost -Port 5432 -InformationLevel Quiet) {
        $ready = $true
        break
    }

    Start-Sleep -Seconds 1
}

if (-not $ready) {
    throw "PostgreSQL is not responding on port 5432."
}

Write-Host "PostgreSQL service is running." -ForegroundColor Green
Write-Host "Initializing MiniNet database..."

$sql = @"
SELECT 'CREATE ROLE mininet WITH LOGIN PASSWORD ''mininet'''
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mininet')
\gexec

ALTER ROLE mininet WITH LOGIN PASSWORD 'mininet';

SELECT 'CREATE DATABASE mininet OWNER mininet'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'mininet')
\gexec

ALTER DATABASE mininet OWNER TO mininet;
"@

$sql | & $psql -U postgres -h localhost -p 5432 -d postgres -v ON_ERROR_STOP=1

if ($LASTEXITCODE -ne 0) {
    throw "Failed to initialize PostgreSQL."
}

Write-Host "MiniNet database initialized successfully." -ForegroundColor Green
