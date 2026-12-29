using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Drawing;
using System.Windows.Forms;

namespace SenzuLauncher
{
    internal static class Program
    {
        private const string ResourceName = "SenzuLedgerPortable.html";
        private static readonly byte[] PortableBytes = LoadEmbeddedResource();

        private static byte[] LoadEmbeddedResource()
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream s = asm.GetManifestResourceStream(ResourceName))
            {
                if (s == null) return Encoding.UTF8.GetBytes("<h1>Senzu Ledger resource missing.</h1>");
                using (MemoryStream ms = new MemoryStream())
                {
                    s.CopyTo(ms);
                    return ms.ToArray();
                }
            }
        }

        private static string JsonEscape(string s)
        {
            if (s == null) return "\"\"";
            StringBuilder sb = new StringBuilder(s.Length + 16);
            sb.Append('"');
            foreach (char ch in s)
            {
                switch (ch)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\b': sb.Append("\\b"); break;
                    case '\f': sb.Append("\\f"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (ch < 32)
                            sb.AppendFormat("\\u{0:X4}", (int)ch);
                        else
                            sb.Append(ch);
                        break;
                }
            }
            sb.Append('"');
            return sb.ToString();
        }

        private static Dictionary<string, string> ParseQuery(string rawQuery)
        {
            Dictionary<string, string> map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            if (string.IsNullOrEmpty(rawQuery)) return map;
            string q = rawQuery.TrimStart('?');
            foreach (string part in q.Split(new[] { '&' }, StringSplitOptions.RemoveEmptyEntries))
            {
                int eq = part.IndexOf('=');
                if (eq < 0)
                {
                    map[Uri.UnescapeDataString(part.Replace('+', ' '))] = "";
                }
                else
                {
                    string k = Uri.UnescapeDataString(part.Substring(0, eq).Replace('+', ' '));
                    string v = Uri.UnescapeDataString(part.Substring(eq + 1).Replace('+', ' '));
                    map[k] = v;
                }
            }
            return map;
        }

        private static string HttpGet(string url, string accept)
        {
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
            req.Method = "GET";
            req.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SenzuLedger/1.0";
            req.Accept = accept;
            req.Timeout = 12000;
            req.ReadWriteTimeout = 12000;
            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
            using (Stream stream = resp.GetResponseStream())
            using (StreamReader reader = new StreamReader(stream, Encoding.UTF8))
            {
                return reader.ReadToEnd();
            }
        }

        private static string HandleFyiSearch(Dictionary<string, string> query)
        {
            string q = query.ContainsKey("q") ? query["q"].Trim() : "";
            if (q.Length > 80) q = q.Substring(0, 80);
            int page = 1;
            if (query.ContainsKey("page")) int.TryParse(query["page"], out page);
            if (page < 1 || page > 50) page = 1;

            string targetUrl = "https://dokkan.fyi/characters?page=" + page +
                (string.IsNullOrEmpty(q) ? "" : "&search=" + Uri.EscapeDataString(q));
            string html = HttpGet(targetUrl, "text/html,application/xhtml+xml");

            List<string> pageIds = new List<string>();
            HashSet<string> seen = new HashSet<string>();
            foreach (Match m in Regex.Matches(html, @"/characters/(\d{6,8})"))
            {
                string cid = m.Groups[1].Value;
                if (seen.Add(cid)) pageIds.Add(cid);
            }

            bool hasMore = false;
            if (pageIds.Count > 0)
            {
                foreach (Match m in Regex.Matches(html, @"[?&]page=(\d+)"))
                {
                    int pNum;
                    if (int.TryParse(m.Groups[1].Value, out pNum) && pNum > page)
                    {
                        hasMore = true;
                        break;
                    }
                }
                if (!hasMore && html.Contains("page=" + (page + 1))) hasMore = true;
            }

            string[] cardJsons = new string[pageIds.Count];
            Parallel.For(0, pageIds.Count, new ParallelOptions { MaxDegreeOfParallelism = 6 }, i =>
            {
                string cid = pageIds[i];
                try
                {
                    string md = HttpGet("https://dokkan.fyi/characters/" + Uri.EscapeDataString(cid) + ".md", "text/markdown, text/plain, */*");
                    if (!string.IsNullOrEmpty(md) && Regex.IsMatch(md, @"^#\s*\[", RegexOptions.Multiline))
                    {
                        string aid = Regex.IsMatch(cid, @"^[14]\d{5,7}$") ? cid.Substring(0, cid.Length - 1) + "0" : cid;
                        string imgUrl = "https://cdn.dokkan.fyi/assets/en/character/thumb/card_" + aid + "_thumb/card_" + aid + "_thumb.png";
                        cardJsons[i] = "{\"id\":" + JsonEscape(cid) + ",\"markdown\":" + JsonEscape(md) + ",\"imageURL\":" + JsonEscape(imgUrl) + "}";
                    }
                }
                catch { }
            });

            List<string> validCards = new List<string>();
            foreach (string cj in cardJsons)
            {
                if (!string.IsNullOrEmpty(cj)) validCards.Add(cj);
            }

            StringBuilder json = new StringBuilder();
            json.Append("{\"page\":").Append(page);
            json.Append(",\"hasMore\":").Append(hasMore ? "true" : "false");
            json.Append(",\"nextPage\":").Append(hasMore ? (page + 1).ToString() : "null");
            json.Append(",\"idsCount\":").Append(pageIds.Count);
            json.Append(",\"cards\":[").Append(string.Join(",", validCards.ToArray())).Append("]}");
            return json.ToString();
        }

        private static void WriteBytes(HttpListenerResponse res, int statusCode, string contentType, byte[] data)
        {
            res.StatusCode = statusCode;
            res.ContentType = contentType;
            res.Headers["Access-Control-Allow-Origin"] = "*";
            res.Headers["Cache-Control"] = "no-store";
            res.ContentLength64 = data.Length;
            using (Stream outStream = res.OutputStream)
            {
                outStream.Write(data, 0, data.Length);
            }
        }

        // ---- Moving a box from an old copy ----
        // Old copies kept the box in the browser's storage for file:// pages. Only a file:// page can read that,
        // so a small one is written here, reads the box, and posts it to this app with a one-time key.

        private static readonly string InstallDir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
        private static string moveKey = "";

        private static string WriteMovePage(int port)
        {
            moveKey = Guid.NewGuid().ToString("N");
            string page = @"<!doctype html><meta charset=""utf-8""><title>Senzu Ledger</title>
<body style=""font:18px system-ui;padding:40px;background:#0d2018;color:#edf4ea"">Moving your box to the new app...
<form method=""post"" enctype=""text/plain"" accept-charset=""utf-8"" action=""http://127.0.0.1:PORT/move-box?key=KEY""><input type=""hidden"" name=""d""></form>
<script>
var out = '';
try {
  var s = JSON.parse(localStorage.getItem('senzu-ledger-v1') || 'null');
  if (s && ((s.box || []).length || (s.savedTeams || []).length)) {
    var need = {};
    [s].concat(s.savedTeams || []).forEach(function (t) {
      (t.team || t.ids || []).concat([t.friend, t.subLeader]).forEach(function (id) { if (id) need[id] = 1; });
    });
    s.catalog = (s.catalog || []).filter(function (c) { return c && need[c.id]; });
    delete s.intelData;
    s._extras = {};
    ['senzu-visual-refs-v1', 'senzu-tv-clips-v1'].forEach(function (k) { var v = localStorage.getItem(k); if (v) s._extras[k] = v; });
    out = JSON.stringify(s);
  }
} catch (e) { }
document.forms[0].d.value = out;
document.forms[0].submit();
</script>".Replace("PORT", port.ToString()).Replace("KEY", moveKey);
            string file = Path.Combine(InstallDir, "move-box.html");
            File.WriteAllText(file, page, new UTF8Encoding(false));
            return file;
        }

        private static void HandleMoveBox(HttpListenerRequest req, HttpListenerResponse res)
        {
            string body;
            using (StreamReader reader = new StreamReader(req.InputStream, Encoding.UTF8)) body = reader.ReadToEnd();
            string box = body.StartsWith("d=") ? body.Substring(2).Trim() : "";
            string result = Path.Combine(InstallDir, "move-result.txt");

            if (!box.StartsWith("{"))
            {
                File.WriteAllText(result, "none");
                string none = "<!doctype html><meta charset=\"utf-8\"><title>Senzu Ledger</title><body style=\"font:18px/1.5 system-ui;max-width:640px;padding:40px;background:#0d2018;color:#edf4ea\">" +
                    "<h1>No old box in this browser</h1><p>If you used the old copy in another browser, open this file there. Your old copy stays until its box is found.</p><p><code>" +
                    WebUtility.HtmlEncode(Path.Combine(InstallDir, "move-box.html")) + "</code></p><p><a style=\"color:#ffd23f\" href=\"/\">Open Senzu Ledger</a></p>";
                WriteBytes(res, 200, "text/html; charset=utf-8", Encoding.UTF8.GetBytes(none));
                return;
            }

            // The backup file is written first: the installer removes old copies only after it exists.
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "Senzu Ledger Backups");
            Directory.CreateDirectory(dir);
            string backup = Path.Combine(dir, "box-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + ".json");
            File.WriteAllText(backup, box, new UTF8Encoding(false));

            // Handed to the app as a box that came with the page: it fills an empty box, and asks before touching one that is not.
            string script = "<script>(function(){var s=" + box.Replace("<", "\\u003c") + ";" +
                "Object.keys(s._extras||{}).forEach(function(k){if(!localStorage.getItem(k))localStorage.setItem(k,s._extras[k]);});" +
                "document.getElementById('senzu-portable-seed').textContent=JSON.stringify({exportId:'moved-" + moveKey + "',mode:'box',seededCatalog:s.catalog||[],seededBoxState:s});" +
                "history.replaceState(null,'','/');})();</script>\n";
            string page = Encoding.UTF8.GetString(PortableBytes);
            int at = page.IndexOf("<script id=\"senzu-portable-app\">", StringComparison.Ordinal);
            moveKey = "";
            WriteBytes(res, 200, "text/html; charset=utf-8", Encoding.UTF8.GetBytes(page.Insert(at, script)));
            File.WriteAllText(result, "moved " + backup);
        }

        // ---- Updating ----

        private static readonly string Releases = Environment.GetEnvironmentVariable("SENZU_RELEASES") ??
            "https://github.com/cortinovisleonardo-del/senzu-ledger/releases";

        private static HttpWebRequest ReleaseRequest(string path, int timeout)
        {
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(Releases + path);
            req.UserAgent = "SenzuLedger";
            req.Timeout = timeout;
            req.ReadWriteTimeout = timeout;
            return req;
        }

        private static string updateNote = "";

        // Only a copy placed by install.ps1 has version.txt, so a lone EXE never replaces itself.
        // Returns true when a newer copy was started and this one should exit.
        private static bool UpdateAndRestart(string[] args)
        {
            string versionFile = Path.Combine(InstallDir, "version.txt");
            string exe = Assembly.GetExecutingAssembly().Location, fresh = exe + ".download", old = exe + ".old";
            if (!File.Exists(versionFile)) return false;
            try
            {
                try { File.Delete(old); } catch { } // still running for a moment after an update
                string latest;
                HttpWebRequest check = ReleaseRequest("/latest", 6000);
                check.AllowAutoRedirect = false;
                using (WebResponse resp = check.GetResponse())
                    latest = Regex.Match(resp.Headers["Location"] ?? "", @"/tag/(v[\d.]+)$").Groups[1].Value;
                if (latest == "" || latest == File.ReadAllText(versionFile).Trim()) return false;

                using (WebResponse resp = ReleaseRequest("/download/" + latest + "/Senzu-Ledger.exe", 60000).GetResponse())
                {
                    using (Stream from = resp.GetResponseStream())
                    using (FileStream to = File.Create(fresh)) from.CopyTo(to);
                    if (new FileInfo(fresh).Length != resp.ContentLength) throw new IOException("The download was cut short.");
                }

                int me = Process.GetCurrentProcess().Id;
                foreach (Process p in Process.GetProcessesByName(Path.GetFileNameWithoutExtension(exe)))
                {
                    try { if (p.Id != me && p.MainModule.FileName == exe) { p.Kill(); p.WaitForExit(5000); } } catch { }
                }

                File.Delete(old);
                File.Move(exe, old);
                try { File.Move(fresh, exe); }
                catch { File.Move(old, exe); throw; }
                File.WriteAllText(versionFile, latest);
                Process.Start(new ProcessStartInfo(exe, string.Join(" ", args) + " --updated") { UseShellExecute = true });
                return true;
            }
            catch
            {
                updateNote = " (could not check for updates)";
                return false;
            }
        }

        private static readonly List<HttpListenerResponse> openPages = new List<HttpListenerResponse>();

        private static void SendToPage(HttpListenerResponse page, string text)
        {
            try
            {
                byte[] data = Encoding.UTF8.GetBytes(text);
                page.OutputStream.Write(data, 0, data.Length);
                page.OutputStream.Flush();
            }
            catch { } // that tab is already closed
        }

        private static void ClosePages()
        {
            lock (openPages)
            {
                foreach (HttpListenerResponse page in openPages) SendToPage(page, "data: quit\n\n");
            }
            Thread.Sleep(400); // time for the message to arrive before the server goes away
        }

        private static void HandleContext(HttpListenerContext ctx)
        {
            HttpListenerRequest req = ctx.Request;
            HttpListenerResponse res = ctx.Response;
            try
            {
                string path = req.Url != null ? req.Url.AbsolutePath : "/";
                if (path == "/" || path == "/index.html")
                {
                    WriteBytes(res, 200, "text/html; charset=utf-8", PortableBytes);
                    return;
                }
                if (path == "/move-box" && req.HttpMethod == "POST")
                {
                    if (moveKey == "" || !string.Equals(req.QueryString["key"], moveKey, StringComparison.Ordinal))
                    {
                        WriteBytes(res, 403, "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("This box was already moved. Open Senzu Ledger again."));
                        return;
                    }
                    HandleMoveBox(req, res);
                    return;
                }
                if (path == "/api/until-quit")
                {
                    // Stays open for as long as the page does, so that Quit can tell it to close.
                    res.ContentType = "text/event-stream";
                    res.Headers["Cache-Control"] = "no-store";
                    res.SendChunked = true;
                    lock (openPages) openPages.Add(res);
                    SendToPage(res, "retry: 5000\n\n");
                    return;
                }
                if (path == "/api/health" || path == "/api/intel/health")
                {
                    WriteBytes(res, 200, "application/json; charset=utf-8", Encoding.UTF8.GetBytes("{\"ok\":true,\"intel\":true,\"mode\":\"senzu-exe\"}"));
                    return;
                }
                if (path == "/api/intel/fyi-news")
                {
                    string html = HttpGet("https://dokkan.fyi/news", "text/html,application/xhtml+xml");
                    WriteBytes(res, 200, "application/json; charset=utf-8", Encoding.UTF8.GetBytes("{\"ok\":true,\"html\":" + JsonEscape(html) + "}"));
                    return;
                }
                if (path == "/api/intel/wiki-parse")
                {
                    Dictionary<string, string> q = ParseQuery(req.Url != null ? req.Url.Query : "");
                    string page = q.ContainsKey("page") && !string.IsNullOrWhiteSpace(q["page"]) ? q["page"].Trim() : "Dragon_Ball_Z_Dokkan_Battle_Wiki";
                    string wikiJson = HttpGet("https://dbz-dokkanbattle.fandom.com/api.php?action=parse&redirects=1&prop=text&format=json&page=" + Uri.EscapeDataString(page), "application/json");
                    WriteBytes(res, 200, "application/json; charset=utf-8", Encoding.UTF8.GetBytes(wikiJson));
                    return;
                }
                if (path.StartsWith("/api/fyi-md/"))
                {
                    string id = path.Substring("/api/fyi-md/".Length).Trim('/');
                    if (Regex.IsMatch(id, @"^\d{5,8}$"))
                    {
                        string md = HttpGet("https://dokkan.fyi/characters/" + Uri.EscapeDataString(id) + ".md", "text/markdown, text/plain, */*");
                        WriteBytes(res, 200, "text/markdown; charset=utf-8", Encoding.UTF8.GetBytes(md));
                        return;
                    }
                    WriteBytes(res, 400, "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("Invalid card ID"));
                    return;
                }
                if (path == "/api/fyi-search" || path == "/api/search")
                {
                    Dictionary<string, string> q = ParseQuery(req.Url != null ? req.Url.Query : "");
                    string body = HandleFyiSearch(q);
                    WriteBytes(res, 200, "application/json; charset=utf-8", Encoding.UTF8.GetBytes(body));
                    return;
                }
                WriteBytes(res, 404, "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("Not found"));
            }
            catch (Exception ex)
            {
                try
                {
                    byte[] err = Encoding.UTF8.GetBytes("{\"error\":" + JsonEscape(ex.Message) + ",\"cards\":[],\"hasMore\":false}");
                    WriteBytes(res, 500, "application/json; charset=utf-8", err);
                }
                catch { }
            }
        }

        private static void OpenInBrowser(string address)
        {
            try { Process.Start(new ProcessStartInfo(address) { UseShellExecute = true }); } catch { }
        }

        private static bool IsSenzuLedger(int port)
        {
            try { return HttpGet("http://127.0.0.1:" + port + "/", "text/html").Contains("senzu-portable-app"); }
            catch { return false; }
        }

        [STAThread]
        public static void Main(string[] args)
        {
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | SecurityProtocolType.Tls;
            ServicePointManager.DefaultConnectionLimit = 12;

            if (Array.IndexOf(args, "--updated") < 0 && UpdateAndRestart(args)) return;

            HttpListener listener = null;
            int chosenPort = 43875;
            for (int port = 43875; port <= 43889; port++)
            {
                HttpListener candidate = new HttpListener();
                candidate.Prefixes.Add("http://127.0.0.1:" + port + "/");
                try
                {
                    candidate.Start();
                    listener = candidate;
                    chosenPort = port;
                    break;
                }
                catch
                {
                    try { candidate.Close(); } catch { }
                    // The box is saved per address, so a second copy on another port would look empty. Reuse the first one.
                    if (IsSenzuLedger(port))
                    {
                        OpenInBrowser("http://127.0.0.1:" + port + "/");
                        return;
                    }
                }
            }

            if (listener == null)
            {
                MessageBox.Show("Senzu Ledger could not start because Windows refused it a local address. Restart the computer and try again.", "Senzu Ledger");
                return;
            }

            string url = "http://127.0.0.1:" + chosenPort + "/";
            string first = url;
            if (Array.IndexOf(args, "--move-box") >= 0)
            {
                try { first = WriteMovePage(chosenPort); } catch { }
            }
            Thread server = new Thread(() =>
            {
                while (listener.IsListening)
                {
                    try
                    {
                        HttpListenerContext ctx = listener.GetContext();
                        ThreadPool.QueueUserWorkItem(_ => HandleContext(ctx));
                    }
                    catch (HttpListenerException) { break; }
                    catch { }
                }
            });
            server.IsBackground = true;
            server.Start();
            OpenInBrowser(first);

            // No window: the app lives in the browser, and this icon by the clock is how to quit it.
            string versionFile = Path.Combine(InstallDir, "version.txt");
            string version = File.Exists(versionFile) ? " " + File.ReadAllText(versionFile).Trim() : "";
            using (NotifyIcon tray = new NotifyIcon())
            {
                tray.Icon = Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location) ?? SystemIcons.Application;
                tray.Text = "Senzu Ledger" + version + updateNote;
                tray.ContextMenuStrip = new ContextMenuStrip();
                tray.ContextMenuStrip.Items.Add("Open Senzu Ledger", null, (s, e) => OpenInBrowser(url));
                tray.ContextMenuStrip.Items.Add("Quit", null, (s, e) => { tray.Visible = false; ClosePages(); Application.Exit(); });
                tray.MouseClick += (s, e) => { if (e.Button == MouseButtons.Left) OpenInBrowser(url); };
                tray.Visible = true;
                Application.Run();
                tray.Visible = false;
            }
        }
    }
}
