# Prevede analysis.exe (potrebuje MSYS2 UCRT64 g++, msmpi in nlohmann-json).
# Vse razen msmpi.dll je povezano staticno: drugi racunalnik potrebuje samo MS-MPI.
$env:PATH = "C:\msys64\ucrt64\bin;$env:PATH"
Set-Location $PSScriptRoot
# tu program isce backend/services/mpiService.js
$out = "$PSScriptRoot\..\..\analysis\build\Release"
New-Item -ItemType Directory -Force $out | Out-Null
g++ -std=c++17 -O2 -Wall -Wextra -fopenmp -static main.cpp analyze.cpp -o "$out\analysis.exe" "-Wl,-Bdynamic" -lmsmpi "-Wl,-Bstatic"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "OK: $((Resolve-Path $out).Path)\analysis.exe"
