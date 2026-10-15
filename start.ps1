Write-Host "========================================================" -ForegroundColor Green
Write-Host "Starting Smart Farmer Procurement Management System" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Green

Write-Host "1. Starting Backend API on http://localhost:5000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; npm start"

Start-Sleep -Seconds 3

Write-Host "2. Starting Frontend Application on http://localhost:5173..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Start-Sleep -Seconds 3

Write-Host "3. Opening Web Portal in Default Browser..." -ForegroundColor Green
Start-Process "http://localhost:5173"

Write-Host "System is active and running!" -ForegroundColor Green
