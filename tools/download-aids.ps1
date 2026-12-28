# Download only the pinned public data used by tools/build-aids.py.
$ErrorActionPreference='Stop'
$root=Join-Path $PSScriptRoot '../output/aids'
New-Item -ItemType Directory -Force -Path $root | Out-Null
$manifest=Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'aids-sources.json') | ConvertFrom-Json
foreach ($source in $manifest.PSObject.Properties) {
  $target=Join-Path $root $source.Name
  if (!(Test-Path -LiteralPath $target) -or (Get-Item -LiteralPath $target).Length -ne $source.Value.bytes){
    Invoke-WebRequest -Uri $source.Value.url -OutFile $target -UseBasicParsing -TimeoutSec 180
  }
  if ((git hash-object --no-filters $target) -ne $source.Value.blob) {throw "Unexpected file $target"}
  Write-Output "Verified $($source.Name)"
}
