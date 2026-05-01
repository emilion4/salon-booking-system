@echo off
REM Elite Salon Booking System - Quick Start Script for Windows

echo.
echo ===============================================
echo 🎉 Elite Salon Booking System
echo ===============================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed!
    echo Please download and install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js found
node --version
echo.

REM Check if npm is installed
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ npm is not installed!
    pause
    exit /b 1
)

echo ✅ npm found
npm --version
echo.

REM Install dependencies
echo 📦 Installing dependencies...
call npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies!
    pause
    exit /b 1
)

echo.
echo ✅ Installation complete!
echo.
echo ===============================================
echo 🚀 Starting Salon Booking Server...
echo ===============================================
echo.
echo 📍 Booking Page: http://localhost:3000
echo 📍 Admin Dashboard: http://localhost:3000/admin.html
echo.
echo Press Ctrl+C to stop the server
echo.

REM Start the server
call npm start
