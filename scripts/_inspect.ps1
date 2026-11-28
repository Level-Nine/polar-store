$j = Get-Content checkpoint.json -Raw | ConvertFrom-Json
Write-Output "=== PHASES ==="
foreach ($p in $j.phases) {
  Write-Output ("{0} | {1} | {2}" -f $p.id, $p.status, $p.lastCompletedTask)
}
Write-Output "=== NEXT UP ==="
$j.nextUp | ForEach-Object { Write-Output ("- " + $_) }
Write-Output "=== KNOWN GAPS ==="
$j.knownGaps | ForEach-Object { Write-Output ("- " + $_) }
Write-Output "=== COUNTS ==="
$j.created.counts | Format-List
