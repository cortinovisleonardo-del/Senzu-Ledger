param([int]$Port = 43871)

$ErrorActionPreference = 'Stop'
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
$s = [string][char]47
$http  = 'http:' + $s + $s
$https = 'https:' + $s + $s
$baseUrl = $http + '127.0.0.1:' + $Port + $s

$oldHolder = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($oldHolder -and $oldHolder.OwningProcess -ne $PID) {
    Stop-Process -Id $oldHolder.OwningProcess -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 250
}

$cacheDirectory = Join-Path $env:LOCALAPPDATA 'SenzuCommandDeck'
try {
    if (-not (Test-Path -LiteralPath $cacheDirectory -PathType Container)) {
        New-Item -ItemType Directory -Path $cacheDirectory -Force | Out-Null
    }
    Set-Location -LiteralPath $cacheDirectory
    [Environment]::CurrentDirectory = $cacheDirectory
} catch { }

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add($baseUrl)
$cachePath = Join-Path $cacheDirectory 'dokkan-markdown-cache.json'
$script:markdownCache = @{}
$script:lastActivity = [DateTime]::UtcNow

function Send-Json($Context, [int]$Status, $Value) {
    $json = ConvertTo-Json -InputObject $Value -Depth 8 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $response = $Context.Response
    $response.StatusCode = $Status
    $response.ContentType = 'application/json; charset=utf-8'
    $response.Headers['Access-Control-Allow-Origin'] = '*'
    $response.Headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
    $response.Headers['Access-Control-Allow-Headers'] = 'Content-Type'
    $response.Headers['Access-Control-Allow-Private-Network'] = 'true'
    $response.Headers['Cache-Control'] = 'no-store'
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
    $response.Close()
}

function Read-FyiMarkdown([string]$Id) {
    if ($script:markdownCache.ContainsKey($Id)) { return [string]$script:markdownCache[$Id] }
    $url = $https + 'dokkan.fyi' + $s + 'characters' + $s + $Id + '.md'
    $result = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 20 -Headers @{ Accept = 'text/markdown, text/plain, */*' }
    if ([int]$result.StatusCode -ne 200 -or -not $result.Content) { return $null }
    $markdown = [string]$result.Content
    if (-not ($markdown -match '(?m)^#\s*\[')) { return $null }
    $script:markdownCache[$Id] = $markdown
    return $markdown
}

function Save-MarkdownCache {
    try {
        if (-not (Test-Path -LiteralPath $cacheDirectory -PathType Container)) {
            New-Item -ItemType Directory -Path $cacheDirectory -Force | Out-Null
        }
        $json = ConvertTo-Json -InputObject $script:markdownCache -Depth 4
        [System.IO.File]::WriteAllText($cachePath, $json, [System.Text.UTF8Encoding]::new($false))
    } catch { }
}

function Get-SearchPage([string]$Query, [int]$Page) {
    $url = $https + 'dokkan.fyi' + $s + 'characters?page=' + $Page
    if (-not [string]::IsNullOrWhiteSpace($Query)) {
        $url += '&search=' + [Uri]::EscapeDataString($Query.Trim())
    }
    $pageResp = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 20 -Headers @{ Accept = 'text/html,application/xhtml+xml' }
    $html = [string]$pageResp.Content
    $ids = New-Object 'System.Collections.Generic.List[string]'
    $seen = @{}

    foreach ($match in [regex]::Matches($html, ($s + 'characters' + $s + '(\d{6,8})'))) {
        $id = $match.Groups[1].Value
        if (-not $seen.ContainsKey($id)) {
            $seen[$id] = $true
            $ids.Add($id)
        }
    }

    $hasMore = $false
    if ($ids.Count -gt 0) {
        foreach ($pm in [regex]::Matches($html, '(?:[?&]|&amp;)page=(\d+)')) {
            $pNum = 0
            if ([int]::TryParse($pm.Groups[1].Value, [ref]$pNum) -and $pNum -gt $Page) {
                $hasMore = $true
                break
            }
        }
        if (-not $hasMore -and $html.Contains('page=' + ($Page + 1))) {
            $hasMore = $true
        }
    }

    $cdnBase = $https + 'cdn.dokkan.fyi' + $s + 'assets' + $s + 'en' + $s + 'character' + $s + 'thumb'
    $items = New-Object 'System.Collections.Generic.List[object]'
    foreach ($id in $ids) {
        $aid = if ($id -match '^[14]\d{5,7}$') { $id.Substring(0, $id.Length - 1) + '0' } else { $id }
        $imgUrl = $cdnBase + $s + 'card_' + $aid + '_thumb' + $s + 'card_' + $aid + '_thumb.png'
        $items.Add(@{ id = $id; imageURL = $imgUrl })
    }

    return @{
        items = @($items.ToArray())
        hasMore = $hasMore
        idsCount = $ids.Count
    }
}

function Read-FyiMarkdownBatch($Items) {
    $result = @{}
    $pendingItems = @($Items | Where-Object { -not $script:markdownCache.ContainsKey([string]$_.id) })
    if ($pendingItems.Count -eq 0) {
        foreach ($item in $Items) {
            $id = [string]$item.id
            if ($script:markdownCache.ContainsKey($id)) { $result[$id] = [string]$script:markdownCache[$id] }
        }
        return $result
    }

    $client = $null
    try {
        Add-Type -AssemblyName System.Net.Http -ErrorAction Stop
        [System.Net.ServicePointManager]::DefaultConnectionLimit = 16
        $client = [System.Net.Http.HttpClient]::new()
        $tasks = @{}
        foreach ($item in $pendingItems) {
            $id = [string]$item.id
            $mdUrl = $https + 'dokkan.fyi' + $s + 'characters' + $s + $id + '.md'
            $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Get, $mdUrl)
            $request.Headers.Accept.ParseAdd('text/markdown')
            $request.Headers.UserAgent.ParseAdd('Mozilla/5.0 (compatible; SenzuLedger/1.0)')
            $tasks[$id] = $client.SendAsync($request)
        }
        try { [void][System.Threading.Tasks.Task]::WaitAll([System.Threading.Tasks.Task[]]@($tasks.Values), 20000) } catch { }
        foreach ($id in $tasks.Keys) {
            $task = $tasks[$id]
            if (-not $task.IsCompleted -or $task.IsFaulted -or $task.IsCanceled) { continue }
            $response = $task.GetAwaiter().GetResult()
            if (-not $response.IsSuccessStatusCode) { continue }
            $bodyTask = $response.Content.ReadAsStringAsync()
            if (-not $bodyTask.Wait(5000)) { continue }
            $markdown = [string]$bodyTask.GetAwaiter().GetResult()
            if ($markdown -match '(?m)^#\s*\[') { $script:markdownCache[$id] = $markdown }
            $response.Dispose()
        }
    } catch { } finally {
        if ($client) { $client.Dispose() }
    }

    foreach ($item in $Items) {
        $id = [string]$item.id
        if (-not $script:markdownCache.ContainsKey($id)) {
            try { [void](Read-FyiMarkdown $id) } catch { }
        }
        if ($script:markdownCache.ContainsKey($id)) { $result[$id] = [string]$script:markdownCache[$id] }
    }
    return $result
}

try {
    if (Test-Path -LiteralPath $cachePath -PathType Leaf) {
        try {
            $saved = ConvertFrom-Json -InputObject ([System.IO.File]::ReadAllText($cachePath, [System.Text.Encoding]::UTF8))
            foreach ($property in $saved.PSObject.Properties) {
                if ($property.Name -match '^\d+$' -and [string]$property.Value) { $script:markdownCache[$property.Name] = [string]$property.Value }
            }
        } catch { }
    }

    $listener.Start()
    $pending = $listener.GetContextAsync()
    while ($listener.IsListening) {
        $completed = [System.Threading.Tasks.Task]::WhenAny($pending, [System.Threading.Tasks.Task]::Delay(30000)).GetAwaiter().GetResult()
        if ($completed -ne $pending) {
            if (([DateTime]::UtcNow - $script:lastActivity).TotalMinutes -ge 15) { break }
            continue
        }
        $context = $pending.GetAwaiter().GetResult()
        $pending = $listener.GetContextAsync()
        $script:lastActivity = [DateTime]::UtcNow

        try {
            $request = $context.Request
            if ($request.HttpMethod -eq 'OPTIONS') { Send-Json $context 200 @{ ok = $true }; continue }
            if ($request.HttpMethod -ne 'GET') { Send-Json $context 405 @{ error = 'Only GET is supported.' }; continue }
            if ($request.Url.AbsolutePath -eq ($s + 'api' + $s + 'health') -or $request.Url.AbsolutePath -eq ($s + 'api' + $s + 'intel' + $s + 'health')) {
                Send-Json $context 200 @{ ok = $true; paginated = $true; intel = $true; cachedCards = $script:markdownCache.Count }
                continue
            }
            if ($request.Url.AbsolutePath -eq ($s + 'api' + $s + 'intel' + $s + 'fyi-news')) {
                $newsResp = Invoke-WebRequest -Uri ($https + 'dokkan.fyi' + $s + 'news') -UseBasicParsing -TimeoutSec 15 -Headers @{ Accept = 'text/html,application/xhtml+xml' }
                Send-Json $context 200 @{ ok = $true; html = [string]$newsResp.Content }
                continue
            }
            if ($request.Url.AbsolutePath -eq ($s + 'api' + $s + 'intel' + $s + 'wiki-parse')) {
                $page = [string]$request.QueryString['page']
                if ([string]::IsNullOrWhiteSpace($page)) { $page = 'Dragon_Ball_Z_Dokkan_Battle_Wiki' }
                $wikiUri = $https + 'dbz-dokkanbattle.fandom.com' + $s + 'api.php?action=parse&redirects=1&prop=text&format=json&page=' + [Uri]::EscapeDataString($page)
                $wikiResp = Invoke-WebRequest -Uri $wikiUri -UseBasicParsing -TimeoutSec 15 -Headers @{ Accept = 'application/json' }
                $bytes = [System.Text.Encoding]::UTF8.GetBytes([string]$wikiResp.Content)
                $response = $context.Response
                $response.StatusCode = 200
                $response.ContentType = 'application/json; charset=utf-8'
                $response.Headers['Access-Control-Allow-Origin'] = '*'
                $response.Headers['Access-Control-Allow-Private-Network'] = 'true'
                $response.Headers['Cache-Control'] = 'no-store'
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
                $response.Close()
                continue
            }
            if ($request.Url.AbsolutePath -ne ($s + 'api' + $s + 'search') -and $request.Url.AbsolutePath -ne ($s + 'api' + $s + 'fyi-search')) {
                Send-Json $context 404 @{ error = 'Unknown local catalog route.' }
                continue
            }

            $query = [string]$request.QueryString['q']
            $pageNum = 1
            [void][int]::TryParse([string]$request.QueryString['page'], [ref]$pageNum)
            if ($pageNum -lt 1 -or $pageNum -gt 50) { $pageNum = 1 }

            $pageData = Get-SearchPage $query $pageNum
            $items = @($pageData.items)
            $markdownById = Read-FyiMarkdownBatch $items
            $cards = New-Object 'System.Collections.Generic.List[object]'
            foreach ($item in $items) {
                try {
                    $id = [string]$item.id
                    $markdown = [string]$markdownById[$id]
                    if ($markdown) {
                        $cards.Add(@{ id = $id; markdown = $markdown; imageURL = [string]$item.imageURL })
                    }
                } catch { }
            }
            Save-MarkdownCache
            Send-Json $context 200 @{
                page = $pageNum
                hasMore = [bool]$pageData.hasMore
                nextPage = $(if ($pageData.hasMore) { $pageNum + 1 } else { $null })
                idsCount = [int]$pageData.idsCount
                cards = @($cards.ToArray())
                cachedCards = $script:markdownCache.Count
            }
        } catch {
            try { Send-Json $context 502 @{ error = 'DOKKAN.FYI could not be reached.'; cards = @(); hasMore = $false } } catch { }
        }
    }
} finally {
    try { Save-MarkdownCache } catch { }
    try { $listener.Stop(); $listener.Close() } catch { }
}
