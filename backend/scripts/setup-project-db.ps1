param(
    [int]$Port = 3306
)

$ErrorActionPreference = 'Stop'

$backendRoot = Split-Path -Parent $PSScriptRoot
$mysqlExe = 'C:\xampp\mysql\bin\mysql.exe'
$sqlFile = Join-Path $backendRoot 'reporting_system.sql'

if (!(Test-Path $mysqlExe)) {
    throw "XAMPP mysql client not found at $mysqlExe"
}

if (!(Test-Path $sqlFile)) {
    throw "SQL setup file not found at $sqlFile"
}

Get-Content -Raw -Path $sqlFile | & $mysqlExe --host=127.0.0.1 --port=$Port --user=root

if ($LASTEXITCODE -ne 0) {
    throw "Failed to load reporting_system.sql into MariaDB on port $Port"
}

Write-Host "reporting_system schema loaded successfully on port $Port"
