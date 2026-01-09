# =============================================================================
# Deploy Bridge Contracts to Testnet (Sepolia + Base Sepolia)
# PowerShell Version for Windows
# =============================================================================
#
# Prerequisites:
#   - DEPLOYER_PRIVATE_KEY set in .env
#   - RPC_SEPOLIA and RPC_BASE_SEPOLIA set in .env
#   - Funded deployer wallet on both chains
#   - Foundry installed
#
# Usage:
#   cd packages/contracts
#   .\script\deploy\deploy-testnet.ps1
#
# =============================================================================

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ContractsDir = Split-Path -Parent (Split-Path -Parent $ScriptDir)
$RootDir = Split-Path -Parent (Split-Path -Parent $ContractsDir)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Riftmarket Bridge - Testnet Deploy" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# Load environment variables from .env
$EnvFile = Join-Path $RootDir ".env"
if (-not (Test-Path $EnvFile)) {
    $EnvFile = Join-Path $ContractsDir ".env"
}

if (Test-Path $EnvFile) {
    Write-Host "Loading .env from: $EnvFile" -ForegroundColor Green
    Get-Content $EnvFile | ForEach-Object {
        if ($_ -match '^([^#][^=]+)=(.*)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim()
            [Environment]::SetEnvironmentVariable($key, $value, "Process")
        }
    }
} else {
    Write-Host "Error: No .env file found" -ForegroundColor Red
    exit 1
}

# Validate environment variables
$requiredVars = @("DEPLOYER_PRIVATE_KEY", "RPC_SEPOLIA", "RPC_BASE_SEPOLIA")
foreach ($var in $requiredVars) {
    if (-not [Environment]::GetEnvironmentVariable($var, "Process")) {
        Write-Host "Error: $var not set" -ForegroundColor Red
        exit 1
    }
}

Set-Location $ContractsDir

# =============================================================================
# Step 1: Deploy to Sepolia
# =============================================================================
Write-Host ""
Write-Host "Step 1: Deploying to Sepolia..." -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Yellow

$RpcSepolia = [Environment]::GetEnvironmentVariable("RPC_SEPOLIA", "Process")

$sepoliaOutput = forge script script/deploy/DeployMultichain.s.sol:DeploySepolia `
    --rpc-url $RpcSepolia `
    --broadcast `
    --verify 2>&1 | Tee-Object -Variable sepoliaResult

# Extract addresses using regex
$bridgeSepolia = [regex]::Match($sepoliaOutput, 'ONFTBridge:\s*(0x[a-fA-F0-9]{40})').Groups[1].Value
$registrySepolia = [regex]::Match($sepoliaOutput, 'BridgeRegistry:\s*(0x[a-fA-F0-9]{40})').Groups[1].Value
$marketplaceSepolia = [regex]::Match($sepoliaOutput, 'Marketplace:\s*(0x[a-fA-F0-9]{40})').Groups[1].Value
$royaltyEngineSepolia = [regex]::Match($sepoliaOutput, 'RoyaltyEngine:\s*(0x[a-fA-F0-9]{40})').Groups[1].Value

if (-not $bridgeSepolia) {
    Write-Host "Failed to extract Sepolia bridge address" -ForegroundColor Red
    exit 1
}

Write-Host "Sepolia deployment complete!" -ForegroundColor Green
Write-Host "  Bridge: $bridgeSepolia"
Write-Host "  Registry: $registrySepolia"

# =============================================================================
# Step 2: Deploy to Base Sepolia
# =============================================================================
Write-Host ""
Write-Host "Step 2: Deploying to Base Sepolia..." -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Yellow

$RpcBaseSepolia = [Environment]::GetEnvironmentVariable("RPC_BASE_SEPOLIA", "Process")

$baseSepoliaOutput = forge script script/deploy/DeployMultichain.s.sol:DeployBaseSepolia `
    --rpc-url $RpcBaseSepolia `
    --broadcast `
    --verify 2>&1 | Tee-Object -Variable baseSepoliaResult

# Extract addresses
$bridgeBaseSepolia = [regex]::Match($baseSepoliaOutput, 'ONFTBridge:\s*(0x[a-fA-F0-9]{40})').Groups[1].Value
$registryBaseSepolia = [regex]::Match($baseSepoliaOutput, 'BridgeRegistry:\s*(0x[a-fA-F0-9]{40})').Groups[1].Value
$marketplaceBaseSepolia = [regex]::Match($baseSepoliaOutput, 'Marketplace:\s*(0x[a-fA-F0-9]{40})').Groups[1].Value
$royaltyEngineBaseSepolia = [regex]::Match($baseSepoliaOutput, 'RoyaltyEngine:\s*(0x[a-fA-F0-9]{40})').Groups[1].Value

if (-not $bridgeBaseSepolia) {
    Write-Host "Failed to extract Base Sepolia bridge address" -ForegroundColor Red
    exit 1
}

Write-Host "Base Sepolia deployment complete!" -ForegroundColor Green
Write-Host "  Bridge: $bridgeBaseSepolia"
Write-Host "  Registry: $registryBaseSepolia"

# =============================================================================
# Step 3: Configure Peers on Sepolia
# =============================================================================
Write-Host ""
Write-Host "Step 3: Configuring peers on Sepolia..." -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Yellow

$env:BRIDGE_SEPOLIA = $bridgeSepolia
$env:BRIDGE_BASE_SEPOLIA = $bridgeBaseSepolia

forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersTestnet `
    --rpc-url $RpcSepolia `
    --broadcast

Write-Host "Sepolia peers configured!" -ForegroundColor Green

# =============================================================================
# Step 4: Configure Peers on Base Sepolia
# =============================================================================
Write-Host ""
Write-Host "Step 4: Configuring peers on Base Sepolia..." -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Yellow

forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersTestnet `
    --rpc-url $RpcBaseSepolia `
    --broadcast

Write-Host "Base Sepolia peers configured!" -ForegroundColor Green

# =============================================================================
# Summary
# =============================================================================
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Deployment Complete!" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Add these to your .env file:"
Write-Host ""
Write-Host "# Sepolia Testnet"
Write-Host "MARKETPLACE_SEPOLIA=$marketplaceSepolia"
Write-Host "ROYALTY_ENGINE_SEPOLIA=$royaltyEngineSepolia"
Write-Host "BRIDGE_SEPOLIA=$bridgeSepolia"
Write-Host "BRIDGE_REGISTRY_SEPOLIA=$registrySepolia"
Write-Host ""
Write-Host "# Base Sepolia Testnet"
Write-Host "MARKETPLACE_BASE_SEPOLIA=$marketplaceBaseSepolia"
Write-Host "ROYALTY_ENGINE_BASE_SEPOLIA=$royaltyEngineBaseSepolia"
Write-Host "BRIDGE_BASE_SEPOLIA=$bridgeBaseSepolia"
Write-Host "BRIDGE_REGISTRY_BASE_SEPOLIA=$registryBaseSepolia"
Write-Host ""
Write-Host "Bridges are now connected and ready for cross-chain transfers!" -ForegroundColor Green
