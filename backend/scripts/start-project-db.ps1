param(
    [int]$Port = 3306
)

$ErrorActionPreference = 'Stop'

$backendRoot = Split-Path -Parent $PSScriptRoot
$xamppRoot = 'C:\xampp\mysql'
$mysqldExe = Join-Path $xamppRoot 'bin\mysqld.exe'
$mysqlAdminExe = Join-Path $xamppRoot 'bin\mysqladmin.exe'
$backupDataDir = Join-Path $xamppRoot 'backup'
$projectDataDir = Join-Path $backendRoot '.mysql-data'
$projectTmpDir = Join-Path $backendRoot '.mysql-tmp'
$projectConfig = Join-Path $backendRoot '.mysql-project.ini'
$projectLog = Join-Path $backendRoot '.mysql-project.log'
$projectPid = Join-Path $backendRoot '.mysql-project.pid'

function Convert-ToMySqlPath {
    param(
        [string]$PathValue
    )

    return $PathValue -replace '\\', '/'
}

if (!(Test-Path $mysqldExe)) {
    throw "XAMPP MariaDB binary not found at $mysqldExe"
}

if (!(Test-Path $backupDataDir)) {
    throw "XAMPP backup data directory not found at $backupDataDir"
}

if (!(Test-Path $projectDataDir)) {
    New-Item -ItemType Directory -Path $projectDataDir | Out-Null
}

if (!(Test-Path $projectTmpDir)) {
    New-Item -ItemType Directory -Path $projectTmpDir | Out-Null
}

$mysqlSystemDir = Join-Path $projectDataDir 'mysql'
if (!(Test-Path $mysqlSystemDir)) {
    Copy-Item -Path (Join-Path $backupDataDir '*') -Destination $projectDataDir -Recurse -Force
}

$mysqlSocketPath = Convert-ToMySqlPath (Join-Path $backendRoot 'mysql-project.sock')
$mysqlBaseDir = Convert-ToMySqlPath $xamppRoot
$mysqlDataDir = Convert-ToMySqlPath $projectDataDir
$mysqlTmpDir = Convert-ToMySqlPath $projectTmpDir
$mysqlPidPath = Convert-ToMySqlPath $projectPid
$mysqlLogPath = Convert-ToMySqlPath $projectLog
$mysqlPluginDir = Convert-ToMySqlPath (Join-Path $xamppRoot 'lib\plugin')

$configContent = @"
[client]
port=$Port
socket="$mysqlSocketPath"

[mysqld]
port=$Port
bind-address=127.0.0.1
socket="$mysqlSocketPath"
basedir="$mysqlBaseDir"
datadir="$mysqlDataDir"
tmpdir="$mysqlTmpDir"
pid_file="$mysqlPidPath"
log_error="$mysqlLogPath"
plugin_dir="$mysqlPluginDir"
character-set-server=utf8mb4
collation-server=utf8mb4_general_ci
sql_mode=NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION
innodb_data_home_dir="$mysqlDataDir"
innodb_data_file_path=ibdata1:10M:autoextend
innodb_log_group_home_dir="$mysqlDataDir"
innodb_buffer_pool_size=64M
innodb_log_file_size=16M
innodb_log_buffer_size=8M
max_allowed_packet=64M
key_buffer_size=16M
server-id=1
"@

Set-Content -Path $projectConfig -Value $configContent -Encoding ASCII

function Test-DatabaseReady {
    & $mysqlAdminExe --host=127.0.0.1 --port=$Port --user=root ping 2>$null | Out-Null
    return $LASTEXITCODE -eq 0
}

try {
    if (Test-DatabaseReady) {
        Write-Host "MariaDB is already running on port $Port."
        exit 0
    }
} catch {
}

if (Test-Path $projectLog) {
    Remove-Item -Path $projectLog -Force -ErrorAction SilentlyContinue
}

$cmdArgs = "/c start `"project-mariadb`" /min `"$mysqldExe`" --defaults-file=`"$projectConfig`" --standalone --console"
Start-Process -FilePath 'cmd.exe' -ArgumentList $cmdArgs -WindowStyle Hidden | Out-Null

$started = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    Start-Sleep -Milliseconds 1000

    try {
        if (Test-DatabaseReady) {
            $started = $true
            break
        }
    } catch {
    }
}

if (-not $started) {
    if (Test-Path $projectLog) {
        Get-Content -Path $projectLog | Select-Object -Last 40
    }
    throw "Project MariaDB failed to start. Check $projectLog for details."
}

Write-Host "Project MariaDB started on 127.0.0.1:$Port"
