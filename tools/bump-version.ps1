# Raises the game version by one and stamps today's date. Run before every publish:
#   powershell -File tools\bump-version.ps1
$path = Join-Path $PSScriptRoot '..\js\version.js'
$t = [IO.File]::ReadAllText($path)
if ($t -notmatch 'n:\s*(\d+)') { throw 'version number not found in js/version.js' }
$n = [int]$Matches[1] + 1
$today = (Get-Date).ToString('yyyy-MM-dd')
$t = [regex]::Replace($t, 'n:\s*\d+', "n: $n")
$t = [regex]::Replace($t, "date:\s*'[^']*'", "date: '$today'")
[IO.File]::WriteAllText($path, $t)
Write-Output "Version is now 0.$n ($today)"
