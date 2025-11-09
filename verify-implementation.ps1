# Verification Script for Implementation

Write-Host "=== Verifying Implementation ===" -ForegroundColor Green
Write-Host ""

# Check if component files exist
Write-Host "1. Checking if component files exist..." -ForegroundColor Yellow
$files = @(
    "frontend\src\components\TripMap.jsx",
    "frontend\src\components\WeatherForecast.jsx",
    "frontend\src\components\BudgetDisplay.jsx"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        Write-Host "   ✓ $file EXISTS" -ForegroundColor Green
    } else {
        Write-Host "   ✗ $file MISSING" -ForegroundColor Red
    }
}

Write-Host ""

# Check imports in ViewItinerary
Write-Host "2. Checking imports in ViewItinerary.jsx..." -ForegroundColor Yellow
$viewItinerary = Get-Content "frontend\src\pages\ViewItinerary.jsx" -Raw

if ($viewItinerary -match "import TripMap") {
    Write-Host "   ✓ TripMap imported" -ForegroundColor Green
} else {
    Write-Host "   ✗ TripMap NOT imported" -ForegroundColor Red
}

if ($viewItinerary -match "import WeatherForecast") {
    Write-Host "   ✓ WeatherForecast imported" -ForegroundColor Green
} else {
    Write-Host "   ✗ WeatherForecast NOT imported" -ForegroundColor Red
}

if ($viewItinerary -match "import BudgetDisplay") {
    Write-Host "   ✓ BudgetDisplay imported" -ForegroundColor Green
} else {
    Write-Host "   ✗ BudgetDisplay NOT imported" -ForegroundColor Red
}

Write-Host ""

# Check tabs in ViewItinerary
Write-Host "3. Checking tabs in ViewItinerary.jsx..." -ForegroundColor Yellow

if ($viewItinerary -match "Weather Forecast") {
    Write-Host "   ✓ Weather Forecast tab found" -ForegroundColor Green
} else {
    Write-Host "   ✗ Weather Forecast tab NOT found" -ForegroundColor Red
}

if ($viewItinerary -match "Map & Recommendations") {
    Write-Host "   ✓ Map & Recommendations tab found" -ForegroundColor Green
} else {
    Write-Host "   ✗ Map & Recommendations tab NOT found" -ForegroundColor Red
}

if ($viewItinerary -match "Restaurants") {
    Write-Host "   ✓ Restaurants tab found" -ForegroundColor Green
} else {
    Write-Host "   ✗ Restaurants tab NOT found" -ForegroundColor Red
}

Write-Host ""

# Check EditItinerary
Write-Host "4. Checking EditItinerary.jsx..." -ForegroundColor Yellow
$editItinerary = Get-Content "frontend\src\pages\EditItinerary.jsx" -Raw

if ($editItinerary -match "import TripMap") {
    Write-Host "   ✓ TripMap imported" -ForegroundColor Green
} else {
    Write-Host "   ✗ TripMap NOT imported" -ForegroundColor Red
}

if ($editItinerary -match "Activity.*Restaurant.*Hotel") {
    Write-Host "   ✓ Activity type selector found" -ForegroundColor Green
} else {
    Write-Host "   ✗ Activity type selector NOT found" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== Verification Complete ===" -ForegroundColor Green
Write-Host ""
Write-Host "If all checks passed, the features ARE implemented!" -ForegroundColor Cyan
Write-Host "Try these steps:" -ForegroundColor Cyan
Write-Host "1. Stop npm start (Ctrl+C)" -ForegroundColor White
Write-Host "2. Run: npm start" -ForegroundColor White
Write-Host "3. Hard refresh browser (Ctrl+Shift+R)" -ForegroundColor White
Write-Host "4. Open View Trip page and check tabs" -ForegroundColor White
