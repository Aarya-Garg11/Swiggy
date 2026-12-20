# One-time setup: creates the 'campus' login role plus the 'campus' and
# 'campus_test' databases, using the password already written in backend\.env.
# Run from the project folder:   powershell -ExecutionPolicy Bypass -File backend\scripts\create_db.ps1
$ErrorActionPreference = 'Stop'
$psql = 'C:\Program Files\PostgreSQL\19\bin\psql.exe'
$envFile = Join-Path $PSScriptRoot '..\.env'
$line = (Get-Content $envFile | Where-Object { $_ -like 'DATABASE_URL=*' })
if ($line -notmatch 'campus:([^@]+)@') { throw 'Could not read the campus password from backend\.env' }
$appPw = $Matches[1]

$sec = Read-Host 'Password for the postgres superuser (input hidden)' -AsSecureString
$env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
try {
  $exists = & $psql -h localhost -U postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='campus'"
  if ($exists -eq '1') { & $psql -h localhost -U postgres -c "ALTER ROLE campus WITH LOGIN PASSWORD '$appPw'" | Out-Null }
  else { & $psql -h localhost -U postgres -c "CREATE ROLE campus WITH LOGIN PASSWORD '$appPw'" | Out-Null }
  foreach ($db in 'campus', 'campus_test') {
    $has = & $psql -h localhost -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$db'"
    if ($has -ne '1') { & $psql -h localhost -U postgres -c "CREATE DATABASE $db OWNER campus" | Out-Null }
  }
  Write-Host "Done: role 'campus' and databases 'campus', 'campus_test' are ready." -ForegroundColor Green
} finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
