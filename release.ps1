<#
.SYNOPSIS
Maple Skills CI-First Release Wrapper

.DESCRIPTION
Default behavior:
- Runs fail-fast local lightweight pack & whitelist check before touching remote tags.
- `github` and `split` modes enable `-WaitCi` (`waitCi = true`) and Release `SHA256SUMS.txt` asset verification by default; missing `gh` CLI blocks blind publishing.
- Pass `-NoWaitCi` or `-SkipReleaseVerify` ONLY as explicit emergency overrides.
- Temporary `dist/` artifacts created during preflight are always cleaned up.
#>
param(
  [ValidateSet('split', 'github', 'npm-only', 'pack')]
  [string]$Mode = 'split',
  [ValidateSet('all', 'agent-skills', 'workflow-platform')]
  [string]$Scope = 'all',
  [string]$Otp = '',
  [switch]$DryRun,
  [switch]$SkipTests,
  [switch]$NoWaitCi,
  [switch]$SkipReleaseVerify,
  [switch]$Json
)

$ErrorActionPreference = 'Stop'
$scriptPath = Join-Path $PSScriptRoot 'scripts\release.mjs'
if (-not (Test-Path $scriptPath)) {
  Write-Error "Missing release script: $scriptPath"
  exit 1
}

$nodeArgs = @($scriptPath, '--mode', $Mode, '--scope', $Scope)
if ($Otp) { $nodeArgs += @('--otp', $Otp) }
if ($DryRun) { $nodeArgs += '--dry-run' }
if ($SkipTests) { $nodeArgs += '--skip-tests' }
if ($NoWaitCi) { $nodeArgs += '--no-wait-ci' }
if ($SkipReleaseVerify) { $nodeArgs += '--skip-release-verify' }
if ($Json) { $nodeArgs += '--json' }

& node @nodeArgs
exit $LASTEXITCODE
