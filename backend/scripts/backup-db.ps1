<#
  Sao lưu DB Postgres trong container Docker ra file .dump (định dạng custom của pg_dump, khôi phục bằng restore-db.ps1).
  Chạy ở thư mục backend/:   powershell -File scripts/backup-db.ps1 [-Database gym] [-Container gym-postgres]
  File ra: backend/backups/<Database>_<yyyyMMdd-HHmm>.dump. Không commit thư mục backups/.
#>
param(
  [string]$Database = 'gym',
  [string]$Container = 'gym-postgres',
  [string]$User = 'gym'
)
$ErrorActionPreference = 'Stop'

$outDir = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\backups'))
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$file = Join-Path $outDir "${Database}_$stamp.dump"
$inContainer = "/tmp/${Database}_$stamp.dump"

docker exec $Container pg_dump -U $User -d $Database -Fc -f $inContainer
if ($LASTEXITCODE -ne 0) { throw "pg_dump lỗi (container $Container có đang chạy không?)" }
docker cp "${Container}:$inContainer" $file
docker exec $Container rm -f $inContainer | Out-Null

$size = [math]::Round((Get-Item $file).Length / 1KB, 1)
Write-Host "Đã sao lưu DB '$Database' ra $file ($size KB)"
