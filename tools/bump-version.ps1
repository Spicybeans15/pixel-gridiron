# Raises the game version by one and stamps today's date. Run before every publish:
#   powershell -File tools\bump-version.ps1
# It also updates the ?v=N on every script tag in index.html, so browsers fetch the new code
# instead of a cached copy of the old one.
$path = Join-Path $PSScriptRoot '..\js\version.js'
$t = [IO.File]::ReadAllText($path)
if ($t -notmatch 'n:\s*(\d+)') { throw 'version number not found in js/version.js' }
$n = [int]$Matches[1] + 1
$today = (Get-Date).ToString('yyyy-MM-dd')
$t = [regex]::Replace($t, 'n:\s*\d+', "n: $n")
$t = [regex]::Replace($t, "date:\s*'[^']*'", "date: '$today'")
[IO.File]::WriteAllText($path, $t)
$html = Join-Path $PSScriptRoot '..\index.html'
$h = [IO.File]::ReadAllText($html)
$h = [regex]::Replace($h, 'src="(js/[^"?]+\.js)(\?v=\d+)?"', "src=`"`$1?v=$n`"")
[IO.File]::WriteAllText($html, $h)
# The feature scripts are injected by js/loader.js, which carries its own cache-buster.
# If it is not bumped too, every browser keeps serving the old extras*.js files.
$loaderPath = Join-Path $PSScriptRoot '..\js\loader.js'
$l = [IO.File]::ReadAllText($loaderPath)
if ($l -notmatch "const V = '\d+'") { throw "cache version not found in js/loader.js" }
$l = [regex]::Replace($l, "const V = '\d+'", "const V = '$n'")
[IO.File]::WriteAllText($loaderPath, $l)
$label = if ($n -ge 100) { ($n / 100).ToString('0.00') } else { "0.$n" }
Write-Output "Version is now $label ($today)"
