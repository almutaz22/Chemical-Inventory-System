@echo off
title SQU Chemistry Department Store Management
echo ================================================================
echo  Sultan Qaboos University - Department of Chemistry Store v5.7
echo ================================================================
echo.

if not exist node_modules (
    echo Installing required packages...
    call npm install
)

echo Starting local server on http://localhost:3000 ...
start "" "http://localhost:3000"
node server.js
pause
