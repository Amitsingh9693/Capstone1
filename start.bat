@echo off
title Smart Farmer Procurement Management System
echo ========================================================
echo Starting Smart Farmer Procurement Management System
echo ========================================================
echo 1. Starting Backend API on http://localhost:5000 ...
start "Backend API" cmd /k "cd backend && npm start"

timeout /t 3 /nobreak >nul

echo 2. Starting Frontend Application on http://localhost:5173 ...
start "Frontend UI" cmd /k "cd frontend && npm run dev"

timeout /t 4 /nobreak >nul

echo 3. Opening Web Portal in Default Browser...
start http://localhost:5173

echo ========================================================
echo System is running!
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000
echo ========================================================
pause
