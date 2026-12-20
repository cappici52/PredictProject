param([switch]$Install)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$server = Join-Path $project 'server.mjs'
$node = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$folder = [Environment]::GetFolderPath('Startup')
$path = Join-Path $folder 'Lucky Pixel.lnk'
$arguments = '"' + $server + '" --production --startup'
$shell = New-Object -ComObject WScript.Shell
if (Test-Path -LiteralPath $path) {
    $existing = $shell.CreateShortcut($path)
    if ($existing.TargetPath -ne $node -or $existing.Arguments -ne $arguments) {
        throw "A different shortcut exists at $path"
    }
} elseif ($Install) {
    if (!(Test-Path -LiteralPath (Join-Path $project 'dist/index.html'))) { throw 'Build the application first' }
    $shortcut = $shell.CreateShortcut($path)
    $shortcut.TargetPath = $node
    $shortcut.Arguments = $arguments
    $shortcut.WorkingDirectory = $project
    $shortcut.WindowStyle = 7
    $shortcut.Description = 'Lucky Pixel local server at http://127.0.0.1:5174'
    $shortcut.Save()
}
if (Test-Path -LiteralPath $path) {
    $saved = $shell.CreateShortcut($path)
    if ($saved.TargetPath -ne $node -or $saved.Arguments -ne $arguments -or $saved.WorkingDirectory -ne $project) { throw 'Shortcut verification failed' }
    Write-Output "Enabled: $path"
    Write-Output $saved.Arguments
} else {
    Write-Output 'Not installed'
}
