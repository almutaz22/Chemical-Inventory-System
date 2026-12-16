Write-Host "================================================================" -ForegroundColor Cyan
Write-Host " Sultan Qaboos University - Department of Chemistry Store v5.7" -ForegroundColor Yellow
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path "node_modules")) {
    Write-Host "Installing required packages..." -ForegroundColor Gray
    npm install
}

Write-Host "Starting local server on http://localhost:3000 ..." -ForegroundColor Green
Start-Process "http://localhost:3000"
node server.js
