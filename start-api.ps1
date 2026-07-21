$ErrorActionPreference = "Stop"
$root = "C:\Users\amin\Videos\New\green-ops-engine"
$tsx = "$root\node_modules\.pnpm\tsx@4.23.1\node_modules\tsx\dist\cli.mjs"
$tsc = "$root\node_modules\.pnpm\typescript@5.9.3\node_modules\typescript\lib\tsc.js"

Write-Host ""
Write-Host "  Building packages..." -ForegroundColor Cyan

# Build shared
Push-Location "$root\packages\shared"
& node $tsc --project tsconfig.json
Write-Host "  [OK] @greenops/shared built" -ForegroundColor Green
Pop-Location

# Build database
Push-Location "$root\packages\database"
& node $tsc --project tsconfig.json
Write-Host "  [OK] @greenops/database built" -ForegroundColor Green
Pop-Location

# Start API server
Write-Host ""
Write-Host "  Starting Green-Ops API server on http://localhost:3000 ..." -ForegroundColor Yellow
Push-Location $root
& node $tsx server/src/index.ts
Pop-Location
