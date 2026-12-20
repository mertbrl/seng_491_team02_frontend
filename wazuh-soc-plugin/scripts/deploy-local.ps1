param(
  [string]$ContainerName = "single-node-wazuh.dashboard",
  [string]$ComposeDir = "c:\Users\MertPC\workspace\seng_491\wazuh-docker\single-node",
  [string]$PluginVersion = "5.0.0"
)

$ErrorActionPreference = "Stop"
$PluginRoot = Split-Path -Parent $PSScriptRoot
$ZipName = "socInvestigations-$PluginVersion.zip"
$ZipPath = Join-Path $PluginRoot "dist\$ZipName"

Write-Host "[1/4] Docker (node:22-alpine) icinde eklenti derleniyor..."
$UnixPluginRoot = $PluginRoot -replace '\\', '/'
docker run --rm -v "${UnixPluginRoot}:/plugin" -w /plugin node:22-alpine sh -c "apk add --no-cache zip >/dev/null && npm install --no-audit --no-fund && node scripts/build.mjs && mkdir -p dist && rm -f dist/$ZipName && (cd build && zip -qr ../dist/$ZipName opensearch-dashboards)"
if ($LASTEXITCODE -ne 0) { throw "Build failed" }

Write-Host "[2/4] Paket konteynere kopyalaniyor: $ZipPath"
docker cp $ZipPath "${ContainerName}:/tmp/$ZipName"
if ($LASTEXITCODE -ne 0) { throw "docker cp failed" }

Write-Host "[3/4] Eklenti kuruluyor (onceki surum varsa kaldiriliyor)..."
docker exec -u root $ContainerName sh -c "if [ -d /usr/share/wazuh-dashboard/plugins/socInvestigations ]; then /usr/share/wazuh-dashboard/bin/opensearch-dashboards-plugin remove socInvestigations --allow-root; fi; /usr/share/wazuh-dashboard/bin/opensearch-dashboards-plugin install --allow-root file:///tmp/$ZipName && rm -f /tmp/$ZipName"
if ($LASTEXITCODE -ne 0) { throw "Plugin install failed" }

Write-Host "[4/4] Wazuh Dashboard yeniden baslatiliyor..."
Push-Location $ComposeDir
try {
  docker compose restart wazuh.dashboard
  if ($LASTEXITCODE -ne 0) { throw "docker compose restart failed" }
} finally {
  Pop-Location
}

Write-Host "Tamamlandi! Birazdan https://localhost adresini Ctrl+Shift+R ile yenileyin."
