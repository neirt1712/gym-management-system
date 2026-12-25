# Chạy toàn bộ hệ thống gym trên một máy Windows bằng một lệnh (dùng để demo).
# Cách dùng: bấm đúp chay-demo.bat, hoặc mở PowerShell ở thư mục repo rồi chạy: .\chay-demo.ps1
# Cần cài trước: Node.js 20+, và một trong hai: Docker Desktop HOẶC PostgreSQL 16.
# Chạy lại nhiều lần vẫn an toàn: dữ liệu mẫu dùng upsert, không nhân đôi.

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$be = Join-Path $root 'backend'
$fe = Join-Path $root 'frontend'
$dbUrl = 'postgresql://gym:gym@localhost:5432/gym?schema=public'

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }
function Fail($text) { Write-Host "`nLỖI: $text" -ForegroundColor Red; Read-Host 'Bấm Enter để đóng'; exit 1 }

Step 'Kiểm tra Node.js'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail 'Chưa có Node.js. Cài bản 20 trở lên ở https://nodejs.org rồi chạy lại.' }
$major = [int]((node -v).TrimStart('v').Split('.')[0])
if ($major -lt 20) { Fail "Node.js đang là $(node -v), cần bản 20 trở lên." }

Step 'Chuẩn bị cơ sở dữ liệu PostgreSQL'
$dockerOk = $false
if (Get-Command docker -ErrorAction SilentlyContinue) {
  docker info *> $null
  if ($LASTEXITCODE -eq 0) { $dockerOk = $true }
}
if ($dockerOk) {
  Push-Location $root
  docker compose up -d postgres mailhog
  Pop-Location
  Write-Host 'Đang đợi PostgreSQL trong Docker sẵn sàng...'
  Start-Sleep -Seconds 8
} else {
  $port = Test-NetConnection localhost -Port 5432 -WarningAction SilentlyContinue
  if (-not $port.TcpTestSucceeded) {
    Fail ("Không có Docker và cũng không thấy PostgreSQL ở cổng 5432.`n" +
      "Cách 1: cài Docker Desktop, mở nó lên rồi chạy lại.`n" +
      "Cách 2: cài PostgreSQL 16 (winget install -e --id PostgreSQL.PostgreSQL.16), rồi tạo tài khoản bằng:`n" +
      "  & 'C:\Program Files\PostgreSQL\16\bin\psql.exe' -U postgres -h localhost -c `"CREATE USER gym WITH PASSWORD 'gym' CREATEDB;`" -c `"CREATE DATABASE gym OWNER gym;`" -c `"ALTER DATABASE gym SET timezone TO 'UTC';`"")
  }
  Write-Host 'Dùng PostgreSQL đã cài trên máy (cổng 5432, tài khoản gym/gym).'
}

Step 'Tạo file cấu hình backend/.env nếu chưa có'
$envFile = Join-Path $be '.env'
if (-not (Test-Path $envFile)) {
  Copy-Item (Join-Path $be '.env.example') $envFile
  $secret = -join ((1..64) | ForEach-Object { '{0:x}' -f (Get-Random -Maximum 16) })
  $want = @{ DATABASE_URL = $dbUrl; JWT_SECRET = $secret; SEED_DEFAULT_PASSWORD = 'Demo@123' }
  $lines = [System.Collections.Generic.List[string]](Get-Content $envFile)
  foreach ($key in $want.Keys) {
    $i = $lines.FindIndex([Predicate[string]] { param($l) $l -match "^\s*$key\s*=" })
    if ($i -ge 0) { $lines[$i] = "$key=$($want[$key])" } else { $lines.Add("$key=$($want[$key])") }
  }
  Set-Content -Path $envFile -Value $lines -Encoding utf8
  Write-Host 'Đã tạo backend/.env (mật khẩu tài khoản mẫu: Demo@123).'
} else {
  Write-Host 'Đã có backend/.env, giữ nguyên.'
}

Step 'Cài thư viện backend, tạo bảng, nạp dữ liệu mẫu'
Push-Location $be
npm ci --no-audit --no-fund; if ($LASTEXITCODE) { Fail 'npm ci ở backend bị lỗi.' }
npx prisma migrate deploy; if ($LASTEXITCODE) { Fail 'Tạo bảng bị lỗi. Kiểm tra PostgreSQL và DATABASE_URL trong backend/.env.' }
npm run seed; if ($LASTEXITCODE) { Fail 'Nạp dữ liệu mẫu bị lỗi.' }
npm run seed:demo; if ($LASTEXITCODE) { Fail 'Nạp dữ liệu demo bị lỗi.' }
Pop-Location

Step 'Cài thư viện frontend'
Push-Location $fe
npm ci --no-audit --no-fund; if ($LASTEXITCODE) { Fail 'npm ci ở frontend bị lỗi.' }
Pop-Location

Step 'Bật backend và frontend (2 cửa sổ mới, đừng tắt chúng khi đang demo)'
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$be'; npm run start:dev"
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$fe'; `$env:VITE_AUTH_MODE='http'; npm run dev -- --strictPort"

Write-Host 'Đợi máy chủ khởi động...'
for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Seconds 3
  try { Invoke-WebRequest 'http://localhost:5173' -UseBasicParsing -TimeoutSec 3 *> $null; break } catch { }
}
Start-Process 'http://localhost:5173/login'

Write-Host "`nXONG. Web: http://localhost:5173" -ForegroundColor Green
Write-Host 'Đăng nhập (mật khẩu Demo@123): Admin 0900000001 · Quầy 0900000011 · PT 0900000021 · Hội viên 0910000001'
Write-Host 'Kịch bản demo: docs/handoff/kich-ban-demo.md'
Read-Host 'Bấm Enter để đóng cửa sổ này (web vẫn chạy ở 2 cửa sổ kia)'
