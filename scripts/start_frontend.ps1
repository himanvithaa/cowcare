Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Starting CowCare AI React Vite Frontend on port 5173..." -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Set-Location -Path "$PSScriptRoot\..\frontend"
npm run dev
