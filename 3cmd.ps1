$folder1 = "C:\Users\rlacey\Downloads\_angular_temp_2026\ng-9022-multi-tenant-ng750-structure"
$folder2 = "C:\Users\rlacey\Downloads\_ng750_jmb_downloads_wip\server"

$args1 = @(
    "-w", "-1",
    "--title", '"Angular UI"',
    "--suppressApplicationTitle",
    "-d", "`"$folder1`"",
    "cmd.exe", "/k",
    '"ng serve -c development --ssl true --proxy-config proxy.config.json --live-reload --port 5200"'
)

$args2 = @(
    "-w", "-1",
    "--title", '"github"',
    "--suppressApplicationTitle",
    "-d", "`"$folder1`"",
    "cmd.exe", "/k",
    '"git status"'
)

$args3 = @(
    "-w", "-1",
    "--title", '"Server"',
    "--suppressApplicationTitle",
    "-d", "`"$folder2`"",
    "cmd.exe", "/k",
    '"npm start"'
)

Start-Process "wt.exe" -ArgumentList $args1
Start-Sleep -Milliseconds 200

Start-Process "wt.exe" -ArgumentList  $args2  
Start-Sleep -Milliseconds 200
Start-Process "wt.exe" -ArgumentList $args3
