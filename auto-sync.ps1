$projectPath = "E:\avante-cx-api"

Set-Location $projectPath

Write-Host "Monitorando alterações em $projectPath"

$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = $projectPath
$watcher.IncludeSubdirectories = $true
$watcher.EnableRaisingEvents = $true

$action = {
    Start-Sleep -Seconds 10

    Set-Location $using:projectPath

    $changes = git status --porcelain

    if ($changes) {

        Write-Host "Alterações encontradas..."

        git add .

        $date = Get-Date -Format "dd/MM/yyyy HH:mm:ss"

        git commit -m "Atualização automática - $date"

        git push origin main

        Write-Host "GitHub atualizado."
    }
}

Register-ObjectEvent $watcher Changed -Action $action
Register-ObjectEvent $watcher Created -Action $action
Register-ObjectEvent $watcher Deleted -Action $action
Register-ObjectEvent $watcher Renamed -Action $action

while ($true) {
    Start-Sleep -Seconds 5
}