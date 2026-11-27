# 青芽智医 Web 版 · 本地一键启动（Windows PowerShell）
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File .\start-demo.ps1
#
# 首次运行会自动安装依赖、构建前端；之后直接启动。

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

Write-Host '===========================================' -ForegroundColor Cyan
Write-Host '  青芽智医 Web 版 · 本地演示启动' -ForegroundColor Cyan
Write-Host '===========================================' -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host '未找到 Node.js，请先安装 Node 18/20/22。' -ForegroundColor Red
  exit 1
}

# 1) 后端依赖
if (-not (Test-Path (Join-Path $root 'server\node_modules'))) {
  Write-Host '[1/3] 安装后端依赖...' -ForegroundColor Yellow
  Push-Location (Join-Path $root 'server')
  npm install
  Pop-Location
}

# 2) 环境变量
$envFile = Join-Path $root 'server\.env'
if (-not (Test-Path $envFile)) {
  Copy-Item (Join-Path $root 'server\.env.example') $envFile
  Write-Host '[2/3] 已创建 server\.env（默认知识库检索模式；接同济 AI 请填写 AI_* 变量）' -ForegroundColor Yellow
} else {
  Write-Host '[2/3] 已存在 server\.env' -ForegroundColor Green
}

# 3) 前端构建
if (-not (Test-Path (Join-Path $root 'client\dist\index.html'))) {
  Write-Host '[3/3] 构建前端...' -ForegroundColor Yellow
  Push-Location (Join-Path $root 'client')
  npm install
  npm run build
  Pop-Location
} else {
  Write-Host '[3/3] 前端已构建（改了前端代码请删掉 client\dist 后重跑，或手动 npm run build）' -ForegroundColor Green
}

# 打印访问地址
$port = 3001
Write-Host ''
Write-Host '本机访问: ' -NoNewline; Write-Host "http://localhost:$port" -ForegroundColor Green
$ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
  Select-Object -ExpandProperty IPAddress -Unique
foreach ($ip in $ips) {
  Write-Host '同一 Wi-Fi 手机访问: ' -NoNewline; Write-Host "http://${ip}:$port" -ForegroundColor Green
}
Write-Host ''
Write-Host '扫码页面: http://localhost:' -NoNewline
Write-Host "$port/#/qr" -ForegroundColor Green
Write-Host '按 Ctrl+C 停止服务。' -ForegroundColor DarkGray

Start-Process "http://localhost:$port" | Out-Null

Push-Location (Join-Path $root 'server')
try {
  npm start
} finally {
  Pop-Location
}
