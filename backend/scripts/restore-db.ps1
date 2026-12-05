<#
  Khôi phục DB Postgres trong container Docker từ file .dump do backup-db.ps1 tạo.
  GHI ĐÈ toàn bộ dữ liệu của DB đích. Script hỏi xác nhận trước; thêm -Force để bỏ qua câu hỏi.
  Chạy ở thư mục backend/:   powershell -File scripts/restore-db.ps1 -File backups/gym_20261128-0900.dump [-Database gym]
#>
param(
  [Parameter(Mandatory = $true)][string]$File,
  [string]$Database = 'gym',
  [string]$Container = 'gym-postgres',
  [string]$User = 'gym',
  [switch]$Force
)
$ErrorActionPreference = 'Stop'

if (-not (Test-Path $File)) { throw "Không thấy file $File" }
if (-not $Force) {
  $answer = Read-Host "Khôi phục sẽ XÓA toàn bộ dữ liệu hiện tại của DB '$Database'. Gõ đúng tên DB để tiếp tục"
  if ($answer -ne $Database) { Write-Host 'Đã hủy.'; exit 1 }
}

$inContainer = '/tmp/restore.dump'
docker cp $File "${Container}:$inContainer"
# --clean --if-exists: xóa đối tượng cũ rồi tạo lại; --no-owner: không đòi đúng tên chủ sở hữu cũ
docker exec $Container pg_restore -U $User -d $Database --clean --if-exists --no-owner $inContainer
$code = $LASTEXITCODE
docker exec $Container rm -f $inContainer | Out-Null
if ($code -ne 0) { throw "pg_restore lỗi (mã $code)" }
Write-Host "Đã khôi phục DB '$Database' từ $File"
