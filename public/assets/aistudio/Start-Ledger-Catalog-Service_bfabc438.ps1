param([int]$Port = 43871)

$ErrorActionPreference = 'Stop'
$s = [string][char]47
$http  = 'http:' + $s + $s
$https = 'https:' + $s + $s
$baseUrl = $http + '127.0.0.1:' + $Port + $s

$oldHolder = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($oldHolder -and $oldHolder.OwningProcess -ne $PID) {
    Stop-Process -Id $oldHolder.OwningProcess -Force -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 250
}

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add($baseUrl)
$cacheDirectory = Join-Path $env:LOCALAPPDATA 'SenzuCommandDeck'
$cachePath = Join-Path $cacheDirectory 'dokkan-markdown-cache.json'
$script:markdownCache = @{}
$script:lastActivity = [DateTime]::UtcNow

function Send-Json($Context, [int]$Status, $Value) {
    $json = ConvertTo-Json -InputObject $Value -Depth 8 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $response = $Context.Response
    $response.StatusCode = $Status
    $response.ContentType = 'application/json; charset=utf-8'
    $response.Headers['Access-Control-Allow-Origin'] = 'null'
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
    $result = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 20 -Headers @{ Accept = 'text/markdown' }
    if ([int]$result.StatusCode -ne 200 -or -not $result.Content) { return $null }
    $markdown = [string]$result.Content
    if (-not $markdown.StartsWith('# ')) { return $null }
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

function Get-SearchImageUrl([string]$Html, [string]$Id) {
    $cdnBase = ('https', '://', 'cdn.dokkan.fyi/assets/en/character') -join ''
    $target = [regex]::Escape($Id)
    if ($Html -match ('card_' + $target + '_thumb' + $s + 'card_' + $target + '_thumb\.(?:avif|png|webp)')) {
        return $cdnBase + $s + 'thumb' + $s + $Matches[0]
    }
    return $cdnBase + $s + 'card' + $s + $Id + $s + 'card_' + $Id + '_cutin.png'
}

function Get-SearchItems([string]$Query) {
    $url = $https + 'dokkan.fyi' + $s + 'characters?search=' + [Uri]::EscapeDataString($Query) + '&order=released%2Crarity'
    $page = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 20 -Headers @{ Accept = 'text/html' }
    $decoded = [System.Net.WebUtility]::HtmlDecode([string]$page.Content)
    $ids = New-Object 'System.Collections.Generic.List[string]'
    $seen = @{}

    foreach ($pattern in @('"(?:card_)?id"\s*:\s*(\d{6,8})\b', ($s + 'characters' + $s + '(\d{6,8})'), 'card_(\d{6,8})_(?:thumb|cutin)')) {
        foreach ($match in [regex]::Matches($decoded, $pattern)) {
            $id = $match.Groups[1].Value
            if ($id -match '^[14]\d{6}$' -and -not $seen.ContainsKey($id)) {
                $seen[$id] = $true
                $ids.Add($id)
            }
        }
    }

    $items = New-Object 'System.Collections.Generic.List[object]'
    foreach ($id in @($ids | Select-Object -First 20)) {
        $items.Add(@{ id = $id; imageURL = (Get-SearchImageUrl $decoded $id) })
    }
    return @($items.ToArray())
}

function Test-FyiSearchMatch([string]$Markdown, [string[]]$QueryTokens) {
    if (-not $QueryTokens -or $QueryTokens.Count -eq 0) { return $true }
    $match = [regex]::Match($Markdown, '(?m)^# \[(?<title>.+?)\] (?<name>.+?)\s*$')
    $searchable = if ($match.Success) { $match.Groups['title'].Value + ' ' + $match.Groups['name'].Value } else { $Markdown }
    $searchable = [System.Net.WebUtility]::HtmlDecode($searchable).ToLowerInvariant()
    foreach ($token in $QueryTokens) {
        if ($searchable.IndexOf($token, [StringComparison]::OrdinalIgnoreCase) -lt 0) { return $false }
    }
    return $true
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
            if ($markdown.StartsWith('# ')) { $script:markdownCache[$id] = $markdown }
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
            if ($request.Url.AbsolutePath -eq ($s + 'api' + $s + 'health')) { Send-Json $context 200 @{ ok = $true; cachedCards = $script:markdownCache.Count }; continue }
            if ($request.Url.AbsolutePath -ne ($s + 'api' + $s + 'search')) { Send-Json $context 404 @{ error = 'Unknown local catalog route.' }; continue }

            $query = [string]$request.QueryString['q']
            $terms = @($query, $type, $rarity | Where-Object { $_ }) -join ' '
            if (-not $terms.Trim()) { Send-Json $context 200 @{ cards = @(); cachedCards = $script:markdownCache.Count }; continue }
            $items = @(Get-SearchItems $terms)
            $markdownById = Read-FyiMarkdownBatch $items
            $cards = New-Object 'System.Collections.Generic.List[object]'
            foreach ($item in $items) { try { $id = [string]$item.id; $markdown = [string]$markdownById[$id]; if ($markdown -and (Test-FyiSearchMatch $markdown $queryTokens)) { $cards.Add(@{ id = $id; markdown = $markdown; imageURL = [string]$item.imageURL }) } } catch { } }
            Save-MarkdownCache
            Send-Json $context 200 @{ cards = @($cards.ToArray()); cachedCards = $script:markdownCache.Count }
        } catch { try { Send-Json $context 502 @{ error = 'DOKKAN.FYI could not be reached.' } } catch { } }
    }
} finally { try { Save-MarkdownCache } catch { }; try { $listener.Stop(); $listener.Close() } catch { } }
