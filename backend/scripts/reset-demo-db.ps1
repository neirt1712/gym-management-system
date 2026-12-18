<#
  Đặt lại dữ liệu demo trên DB local trong container Docker: xóa sạch, chạy lại migration, seed, seed:demo.
  Chỉ trỏ tới localhost:5432 (container gym-postgres), KHÔNG dùng DATABASE_URL trong .env (có thể là Neon).
  Chạy ở thư mục backend/:   powershell -File scripts/reset-demo-db.ps1 [-Database gym] [-Force]
  Cần SEED_DEFAULT_PASSWORD trong backend/.env (mật khẩu chung của tài khoản mẫu).
#>
param(
  [string]$Database = 'gym',
  [string]$Container = 'gym-postgres',
  [switch]$Force
)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

$running = docker ps --filter "name=^$Container$" --format '{{.Names}}'
if ($running -ne $Container) { throw "Container $Container chưa chạy. Chạy: docker compose up -d postgres" }
if (-not $Force) {
  $answer = Read-Host "Sẽ XÓA SẠCH DB '$Database' trong container $Container rồi tạo lại dữ liệu demo. Gõ đúng tên DB để tiếp tục"
  if ($answer -ne $Database) { Write-Host 'Đã hủy.'; exit 1 }
}

# Biến môi trường của tiến trình được ưu tiên hơn .env, nên chắc chắn chỉ đụng DB local
$env:DATABASE_URL = "postgresql://gym:gym@localhost:5432/${Database}?schema=public"

npx prisma migrate reset --force --skip-seed
if ($LASTEXITCODE -ne 0) { throw 'prisma migrate reset lỗi' }
npm run seed
if ($LASTEXITCODE -ne 0) { throw 'seed lỗi (đã đặt SEED_DEFAULT_PASSWORD trong .env chưa?)' }
npm run seed:demo
if ($LASTEXITCODE -ne 0) { throw 'seed:demo lỗi' }
Write-Host "Đã đặt lại dữ liệu demo cho DB '$Database'."
