param(
    [string]$FiveEToolsBestiaryPath = "D:\Coding\5etools\img\bestiary",
    [string]$VTTProjectRoot = "D:\Coding\DND_VTT"
)

# This script copies 5etools bestiary images into the structure expected by the VTT:
# - Tokens: /public/assets/monsters/images/{SOURCE}/tokens/{Monster Name}.webp
# - Hero/Art: /public/assets/monsters/images/{SOURCE}/art/{Monster Name}.webp
#
# It is intentionally explicit and side-effect limited:
# - Does NOT delete anything in the target tree.
# - Only copies .webp files.
# - Overwrites existing matching files in-place.
#
# Run from any location with:
#   powershell -ExecutionPolicy Bypass -File "D:\Coding\DND_VTT\scripts\copy-monster-images-from-5etools.ps1"
#
# If needed, override defaults:
#   powershell -ExecutionPolicy Bypass -File ".\scripts\copy-monster-images-from-5etools.ps1" `
#     -FiveEToolsBestiaryPath "D:\Coding\5etools\img\bestiary" `
#     -VTTProjectRoot "D:\Coding\DND_VTT"

$ErrorActionPreference = "Stop"

$tokensSrc = Join-Path $FiveEToolsBestiaryPath "tokens"
$dstRoot   = Join-Path $VTTProjectRoot "public\assets\monsters\images"

Write-Host "Source bestiary path: $FiveEToolsBestiaryPath"
Write-Host "Tokens source path : $tokensSrc"
Write-Host "Destination root   : $dstRoot"
Write-Host ""

if (-not (Test-Path $FiveEToolsBestiaryPath)) {
    Write-Error "5etools bestiary path does not exist: $FiveEToolsBestiaryPath"
    exit 1
}

if (-not (Test-Path $tokensSrc)) {
    Write-Error "Tokens source path does not exist: $tokensSrc"
    exit 1
}

if (-not (Test-Path $dstRoot)) {
    Write-Host "Creating destination root: $dstRoot"
    New-Item -ItemType Directory -Path $dstRoot | Out-Null
}

function Ensure-Directory {
    param(
        [Parameter(Mandatory = $true)][string]$Path
    )
    if (-not (Test-Path $Path)) {
        New-Item -ItemType Directory -Path $Path -Force | Out-Null
    }
}

# ------------------------------------------
# 1) Copy TOKEN images
# ------------------------------------------
Write-Host "Copying token images..."

$tokenSourcebooks = Get-ChildItem -Path $tokensSrc -Directory -ErrorAction Stop

foreach ($srcDir in $tokenSourcebooks) {
    $code = $srcDir.Name
    $destTokens = Join-Path (Join-Path $dstRoot $code) "tokens"

    Ensure-Directory -Path $destTokens

    # Copy all .webp files from this source's tokens folder (recursively) into {SOURCE}/tokens
    $tokenFiles = Get-ChildItem -Path $srcDir.FullName -Recurse -File -Filter "*.webp" -ErrorAction SilentlyContinue

    if ($tokenFiles.Count -eq 0) {
        Write-Host "  [TOKENS] No .webp found for source '$code' in $($srcDir.FullName)" -ForegroundColor DarkYellow
        continue
    }

    foreach ($file in $tokenFiles) {
        $targetPath = Join-Path $destTokens $file.Name
        Copy-Item -LiteralPath $file.FullName -Destination $targetPath -Force
    }

    Write-Host "  [TOKENS] $code -> $destTokens ($($tokenFiles.Count) files)"
}

# ------------------------------------------
# 2) Copy HERO / ART images
# ------------------------------------------
Write-Host ""
Write-Host "Copying hero/art images..."

$topLevelDirs = Get-ChildItem -Path $FiveEToolsBestiaryPath -Directory -ErrorAction Stop

foreach ($dir in $topLevelDirs) {
    if ($dir.Name -eq "tokens") {
        continue
    }

    $code = $dir.Name
    $artFiles = Get-ChildItem -Path $dir.FullName -File -Filter "*.webp" -ErrorAction SilentlyContinue

    if ($artFiles.Count -eq 0) {
        Write-Host "  [ART] No top-level .webp art files for source '$code' in $($dir.FullName)" -ForegroundColor DarkYellow
        continue
    }

    $destArt = Join-Path (Join-Path $dstRoot $code) "art"
    Ensure-Directory -Path $destArt

    foreach ($file in $artFiles) {
        $targetPath = Join-Path $destArt $file.Name
        Copy-Item -LiteralPath $file.FullName -Destination $targetPath -Force
    }

    Write-Host "  [ART] $code -> $destArt ($($artFiles.Count) files)"
}

Write-Host ""
Write-Host "Done."
Write-Host "Examples to verify:"
Write-Host "  Token path: /assets/monsters/images/MM/tokens/Adult Red Dragon.webp"
Write-Host "  Art path  : /assets/monsters/images/MM/art/<Some MM Art>.webp (if present)"