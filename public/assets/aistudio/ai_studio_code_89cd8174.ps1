$zip = Get-ChildItem "$env:USERPROFILE\Downloads\*.zip" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$tmp = "$env:TEMP\senzu-sync"
$app = "C:\Users\LeonardoCortinovis\Desktop\SENZU\.SenzuCommandDeck\App"

Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
Expand-Archive $zip.FullName -DestinationPath $tmp -Force

# 1. Update Ledger JS fragments
Copy-Item "$tmp\public\js\*.js" "$app\js\" -Force

# 2. Update CSS stylesheets
Copy-Item "$tmp\public\css\*.css" "$app\css\" -Force -Recurse -ErrorAction SilentlyContinue

# 3. Update official Dokkan status icons
New-Item -ItemType Directory -Path "$app\assets\dokkan-icons" -Force -ErrorAction SilentlyContinue | Out-Null
Copy-Item "$tmp\public\assets\dokkan-icons\*.png" "$app\assets\dokkan-icons\" -Force -ErrorAction SilentlyContinue

# 4. Update index.html
Copy-Item "$tmp\index.html" "$app\index.html" -Force -ErrorAction SilentlyContinue

Remove-Item $tmp -Recurse -Force

# 5. Build bundle & package EXE
powershell -NoProfile -ExecutionPolicy Bypass -File "$app\Build-Ledger-JavaScript.ps1"
& "C:\Users\LeonardoCortinovis\Desktop\SENZU\Rebuild-Senzu-Shareable.cmd"