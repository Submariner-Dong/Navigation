# 远程答辩：校园机器 + Cloudflare Tunnel 一键启动
#
# 前置：
#   1. 这台电脑能上校园网（能访问 agi.tongji.edu.cn）
#   2. 已安装 cloudflared：
#        winget install --id Cloudflare.cloudflared
#      或下载 cloudflared-windows-amd64.exe 改名为 cloudflared.exe 放到 PATH
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File .\start-public-demo.ps1
#
# 脚本会启动后端（如果没启动），再开一个临时公网隧道，打印公网地址。
# 答辩期间不要关闭这个窗口；Ctrl+C 结束。

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 3001

Write-Host '===========================================' -ForegroundColor Cyan
Write-Host '  青芽智医 · 远程答辩公网入口' -ForegroundColor Cyan
Write-Host '===========================================' -ForegroundColor Cyan

# 1) 后端
$listening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
$serverProcess = $null
if (-not $listening) {
  if (-not (Test-Path (Join-Path $root 'client\dist\index.html'))) {
    Write-Host '前端还没构建，请先执行：cd client && npm install && npm run build' -ForegroundColor Red
    exit 1
  }
  Write-Host '[1/2] 启动后端...' -ForegroundColor Yellow
  $serverProcess = Start-Process node -ArgumentList 'index.js' -WorkingDirectory (Join-Path $root 'server') -PassThru -WindowStyle Hidden
  Start-Sleep -Seconds 3
} else {
  Write-Host '[1/2] 后端已在运行（3001）' -ForegroundColor Green
}

# 2) cloudflared
$cf = Get-Command cloudflared -ErrorAction SilentlyContinue
if (-not $cf) {
  Write-Host ''
  Write-Host '未找到 cloudflared。安装方式二选一：' -ForegroundColor Red
  Write-Host '  A. winget install --id Cloudflare.cloudflared' -ForegroundColor Yellow
  Write-Host '  B. 下载 https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -ForegroundColor Yellow
  Write-Host '     改名为 cloudflared.exe，放到 C:\Windows\System32 或本目录，然后重跑。' -ForegroundColor Yellow
  if ($serverProcess) { Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue }
  exit 1
}

$outLog = Join-Path $env:TEMP 'qingya-cloudflared-out.log'
$errLog = Join-Path $env:TEMP 'qingya-cloudflared-err.log'
Remove-Item $outLog, $errLog -ErrorAction SilentlyContinue

Write-Host '[2/2] 启动 Cloudflare 临时隧道...' -ForegroundColor Yellow
$cfProcess = Start-Process cloudflared -ArgumentList 'tunnel', '--url', "http://localhost:$port" `
  -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru -WindowStyle Hidden

$publicUrl = $null
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Milliseconds 500
  foreach ($f in @($errLog, $outLog)) {
    if (Test-Path $f) {
      $m = Select-String -Path $f -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($m) { $publicUrl = $m.Matches[0].Value; break }
    }
  }
  if ($publicUrl) { break }
}

if (-not $publicUrl) {
  Write-Host '没有拿到公网地址，cloudflared 输出如下：' -ForegroundColor Red
  Get-Content $errLog -ErrorAction SilentlyContinue | Select-Object -Last 20
  Stop-Process -Id $cfProcess.Id -Force -ErrorAction SilentlyContinue
  if ($serverProcess) { Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue }
  exit 1
}

Write-Host ''
Write-Host '===========================================' -ForegroundColor Green
Write-Host '  公网地址（发给评委 / 生成二维码）' -ForegroundColor Green
Write-Host "  $publicUrl" -ForegroundColor Green
Write-Host "  二维码页: $publicUrl/#/qr" -ForegroundColor Green
Write-Host '===========================================' -ForegroundColor Green
Write-Host ''
Write-Host '注意：' -ForegroundColor Yellow
Write-Host '  1. 答辩期间这台电脑不能关机/休眠/断网；' -ForegroundColor Yellow
Write-Host '  2. 这个临时地址在隧道重启后会变，生成二维码后不要重启；' -ForegroundColor Yellow
Write-Host '  3. 校园 DNS 可能不解析 trycloudflare.com，电脑上打不开是正常的；' -ForegroundColor Yellow
Write-Host '     请用手机蜂窝网络测试，二维码在 localhost 的 /#/qr 页面手动填公网地址生成。' -ForegroundColor Yellow
Write-Host '  4. 结束请按 Ctrl+C，或关闭本窗口。' -ForegroundColor Yellow
Write-Host ''

# 打开本地二维码页（公网地址在校园网内可能无法解析，手动粘贴到输入框）
Start-Process "http://localhost:$port/#/qr" | Out-Null

try {
  Wait-Process -Id $cfProcess.Id
} finally {
  Stop-Process -Id $cfProcess.Id -Force -ErrorAction SilentlyContinue
  if ($serverProcess) { Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue }
  Write-Host '已停止隧道和后端。' -ForegroundColor DarkGray
}
