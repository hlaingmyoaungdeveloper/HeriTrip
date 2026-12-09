# Starts a private workspace MySQL 8 instance for local development on Windows.
$ErrorActionPreference = "Stop"
$project = Split-Path $PSScriptRoot -Parent
$local = Join-Path $project ".local"
$data = Join-Path $local "mysql-data"
$envFile = Join-Path $project ".env"
$config = Join-Path $local "mysql.ini"
$bootstrap = Join-Path $local "bootstrap.sql"
$bin = Join-Path $env:ProgramFiles "MySQL\MySQL Server 8.0\bin\mysqld.exe"
if (!(Test-Path -LiteralPath $bin)) { throw "Install MySQL Server 8.0 or configure DATABASE_URL for an existing server." }
function Secret { [Guid]::NewGuid().ToString("N") + [Guid]::NewGuid().ToString("N") }
function Ready {
  $socket = New-Object Net.Sockets.TcpClient
  try { $socket.Connect("127.0.0.1",33307); return $true } catch { return $false } finally { $socket.Dispose() }
}
if (Ready) {
  if ((Test-Path $config) -and (Test-Path (Join-Path $data "haritrip_dev"))) { Write-Output "Workspace MySQL is running on port 33307."; return }
  throw "Port 33307 is already in use."
}
if (!(Test-Path $data)) {
  if (Test-Path $envFile) { throw "An existing .env is configured. Use that database or choose a fresh workspace." }
  New-Item -ItemType Directory -Force -Path $data | Out-Null
  $base = (Split-Path (Split-Path $bin -Parent) -Parent).Replace('\','/')
  $directory = $data.Replace('\','/')
  @("[mysqld]", "basedir=`"$base`"", "datadir=`"$directory`"", "bind-address=127.0.0.1", "port=33307", "mysqlx=0", "character-set-server=utf8mb4", "log-error=haritrip.log") | Set-Content $config -Encoding ascii
  & $bin "--defaults-file=$config" --initialize-insecure
  if ($LASTEXITCODE -ne 0) { throw "Database initialization failed. Inspect .local/mysql-data/haritrip.log." }
  $secret = Secret
  $rootSecret = Secret
  $demo = (Secret).Substring(0,18)
  @("ALTER USER 'root'@'localhost' IDENTIFIED BY '$rootSecret';", "CREATE DATABASE haritrip_dev CHARACTER SET utf8mb4;", "CREATE USER 'haritrip'@'127.0.0.1' IDENTIFIED BY '$secret';", "GRANT ALL ON haritrip_dev.* TO 'haritrip'@'127.0.0.1';") | Set-Content $bootstrap -Encoding ascii
  @("DATABASE_URL=mysql://haritrip:${secret}@127.0.0.1:33307/haritrip_dev?connection_limit=4", "NEXTAUTH_URL=http://localhost:3000", "NEXTAUTH_SECRET=$(Secret)", "DEMO_PASSWORD=$demo", "UPLOAD_DRIVER=local") | Set-Content $envFile -Encoding ascii
}
$arguments = @("--defaults-file=`"$config`"")
if (Test-Path $bootstrap) { $arguments += "--init-file=`"$bootstrap`"" }
$process = Start-Process -FilePath $bin -ArgumentList $arguments -WindowStyle Hidden -PassThru
for ($i=0; $i -lt 60; $i++) {
  if ($process.HasExited) { throw "Workspace MySQL stopped. Check .local/mysql-data/haritrip.log." }
  if (Ready) {
    if (Test-Path $bootstrap) { Remove-Item -LiteralPath $bootstrap }
    Write-Output "Workspace MySQL ready on 127.0.0.1:33307."
    return
  }
  Start-Sleep -Milliseconds 500
}
throw "Workspace MySQL did not become ready."
