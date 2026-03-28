param(
    [int]$Port = 3306
)

$ErrorActionPreference = 'Stop'

$mysqlAdminExe = 'C:\xampp\mysql\bin\mysqladmin.exe'

if (!(Test-Path $mysqlAdminExe)) {
    throw "XAMPP mysqladmin client not found at $mysqlAdminExe"
}

& $mysqlAdminExe --host=127.0.0.1 --port=$Port --user=root shutdown

if ($LASTEXITCODE -ne 0) {
    throw "Failed to stop MariaDB on port $Port"
}

Write-Host "Project MariaDB stopped on port $Port"
