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
                        try { Process.Start(new ProcessStartInfo("http://127.0.0.1:" + port + "/") { UseShellExecute = true }); } catch { }
                        return;
                    }
                }
            }

            if (listener == null)
            {
                Console.Error.WriteLine("Could not bind a localhost port for Senzu Ledger.");
                Console.ReadLine();
                return;
            }

            string url = "http://127.0.0.1:" + chosenPort + "/";
            Console.WriteLine("Senzu Ledger is running at " + url);
            Console.WriteLine("Keep this window open while using the app. Press Ctrl+C or close this window to exit.");
            try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch { }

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
        }
    }
}
