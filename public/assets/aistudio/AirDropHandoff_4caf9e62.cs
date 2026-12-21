using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace SenzuAirDropHandoff
{
    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            if (args == null || args.Length != 1 || !File.Exists(args[0]))
            {
                MessageBox.Show("Build a Senzu package first, then start the AirDrop handoff from Share deck.", "Senzu AirDrop handoff", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            IPAddress address = FindLanAddress();
            if (address == null)
            {
                MessageBox.Show("No active Wi-Fi or Ethernet IPv4 network was found. Connect this PC and the iPhone to the same network, then try again.", "Senzu AirDrop handoff", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            try { Application.Run(new HandoffForm(Path.GetFullPath(args[0]), address)); }
            catch (Exception ex) { MessageBox.Show("The temporary local share could not start.\r\n\r\n" + ex.Message, "Senzu AirDrop handoff", MessageBoxButtons.OK, MessageBoxIcon.Error); }
        }

        private static IPAddress FindLanAddress()
        {
            NetworkInterface[] interfaces = NetworkInterface.GetAllNetworkInterfaces();
            Array.Sort(interfaces, delegate(NetworkInterface a, NetworkInterface b)
            {
                return RankInterface(a).CompareTo(RankInterface(b));
            });

            foreach (NetworkInterface nic in interfaces)
            {
                if (nic.OperationalStatus != OperationalStatus.Up) continue;
                if (nic.NetworkInterfaceType != NetworkInterfaceType.Wireless80211 && nic.NetworkInterfaceType != NetworkInterfaceType.Ethernet) continue;
                try
                {
                    IPInterfaceProperties props = nic.GetIPProperties();
                    bool hasGateway = false;
                    foreach (GatewayIPAddressInformation gateway in props.GatewayAddresses)
                        if (gateway.Address.AddressFamily == AddressFamily.InterNetwork && !gateway.Address.Equals(IPAddress.Any)) hasGateway = true;
                    if (!hasGateway) continue;
                    foreach (UnicastIPAddressInformation item in props.UnicastAddresses)
                    {
                        IPAddress ip = item.Address;
                        if (ip.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(ip) && !ip.ToString().StartsWith("169.254.", StringComparison.Ordinal)) return ip;
                    }
                }
                catch { }
            }
            return null;
        }

        private static int RankInterface(NetworkInterface nic)
        {
            if (nic.NetworkInterfaceType == NetworkInterfaceType.Wireless80211) return 0;
            if (nic.NetworkInterfaceType == NetworkInterfaceType.Ethernet) return 1;
            return 2;
        }
    }

    internal sealed class HandoffForm : Form
    {
        private readonly LocalFileServer server;
        private readonly string shareUrl;
        private readonly PictureBox qrPicture;
        private readonly TextBox addressBox;
        private readonly Label status;
        private readonly Label countdown;
        private readonly System.Windows.Forms.Timer timer;
        private readonly DateTime expiresAt;
        private Image qrImage;

        internal HandoffForm(string filePath, IPAddress ip)
        {
            Text = "Senzu Command Deck - AirDrop handoff";
            ClientSize = new Size(760, 520);
            MinimumSize = new Size(760, 520);
            MaximumSize = new Size(760, 520);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(12, 17, 27);
            ForeColor = Color.FromArgb(243, 245, 248);
            Font = new Font("Segoe UI", 9F);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            server = new LocalFileServer(filePath, ip);
            string packageName = Path.GetFileName(filePath);
            bool isMacPackage = String.Equals(Path.GetExtension(packageName), ".zip", StringComparison.OrdinalIgnoreCase);
            string deliveryStep = isMacPackage
                ? "3  In Files → Downloads, touch and hold the ZIP, tap Share, then AirDrop it to the Mac.\r\n\r\nUnzip it on the Mac and follow MAC-README.md."
                : "3  This EXE runs on Windows only. Use WhatsApp or USB to deliver it to a Windows PC; it cannot run on the iPhone or Mac.";
            shareUrl = server.Url;
            expiresAt = DateTime.Now.AddMinutes(10);

            Label eyebrow = new Label { Text = "SENZU  /  AIRDROP HANDOFF", ForeColor = Color.FromArgb(240, 182, 92), Font = new Font("Segoe UI", 9F, FontStyle.Bold), AutoSize = true, Location = new Point(28, 24) };
            Label title = new Label { Text = "Send a Senzu package through your iPhone", ForeColor = Color.FromArgb(248, 246, 241), Font = new Font("Segoe UI", 20F, FontStyle.Bold), AutoSize = true, Location = new Point(26, 48) };
            Label subtitle = new Label { Text = "A free, temporary transfer over your local network. Windows itself cannot send AirDrop.", ForeColor = Color.FromArgb(174, 187, 203), Font = new Font("Segoe UI", 9F), AutoSize = true, Location = new Point(29, 88) };
            Controls.Add(eyebrow); Controls.Add(title); Controls.Add(subtitle);

            Panel qrPanel = new Panel { Location = new Point(28, 132), Size = new Size(286, 310), BackColor = Color.FromArgb(23, 31, 44), BorderStyle = BorderStyle.FixedSingle };
            qrPicture = new PictureBox { Location = new Point(21, 19), Size = new Size(242, 242), BackColor = Color.White, SizeMode = PictureBoxSizeMode.Zoom };
            Label scan = new Label { Text = "SCAN WITH IPHONE CAMERA", ForeColor = Color.FromArgb(229, 193, 107), Font = new Font("Segoe UI", 8.5F, FontStyle.Bold), TextAlign = ContentAlignment.MiddleCenter, Location = new Point(16, 270), Size = new Size(250, 22) };
            qrPanel.Controls.Add(qrPicture); qrPanel.Controls.Add(scan); Controls.Add(qrPanel);

            Label steps = new Label
            {
                Text = "1  Connect the iPhone to the same Wi-Fi as this PC.\r\n\r\n" +
                       "2  Scan the QR code and download " + packageName + ".\r\n\r\n" +
                       deliveryStep,
                ForeColor = Color.FromArgb(213, 222, 233), Font = new Font("Segoe UI", 10F), Location = new Point(340, 137), Size = new Size(385, 200), TextAlign = ContentAlignment.TopLeft
            };
            Controls.Add(steps);

            addressBox = new TextBox { Text = shareUrl, ReadOnly = true, BorderStyle = BorderStyle.FixedSingle, BackColor = Color.FromArgb(17, 25, 36), ForeColor = Color.FromArgb(241, 245, 249), Font = new Font("Consolas", 9F), Location = new Point(340, 352), Size = new Size(280, 29) };
            Button copy = MakeButton("Copy link", true); copy.Location = new Point(628, 350); copy.Size = new Size(97, 32);
            copy.Click += delegate { try { Clipboard.SetText(shareUrl); status.Text = "Link copied. Open it on the iPhone while both devices are on the same Wi-Fi."; } catch { status.Text = "Could not access the clipboard. Scan the QR code instead."; } };
            Controls.Add(addressBox); Controls.Add(copy);

            Label scope = new Label { Text = "Only " + packageName + " is served. The private link expires after 10 minutes; no account or internet upload is used.", ForeColor = Color.FromArgb(137, 153, 173), Font = new Font("Segoe UI", 8.5F), Location = new Point(340, 389), Size = new Size(385, 36) };
            Controls.Add(scope);

            status = new Label { Text = "Waiting for the iPhone to open the link…", ForeColor = Color.FromArgb(198, 212, 229), Font = new Font("Segoe UI", 9F), Location = new Point(29, 478), Size = new Size(470, 22) };
            countdown = new Label { Text = "Link active for 10:00", ForeColor = Color.FromArgb(240, 182, 92), Font = new Font("Segoe UI", 9F, FontStyle.Bold), TextAlign = ContentAlignment.MiddleRight, Location = new Point(505, 476), Size = new Size(135, 24) };
            Button stop = MakeButton("Stop sharing", false); stop.Location = new Point(646, 472); stop.Size = new Size(80, 32); stop.Click += delegate { Close(); };
            Controls.Add(status); Controls.Add(countdown); Controls.Add(stop);

            qrImage = QrCode.Render(shareUrl);
            qrPicture.Image = qrImage;
            timer = new System.Windows.Forms.Timer { Interval = 500 };
            timer.Tick += Tick;
            timer.Start();
            FormClosing += delegate { timer.Stop(); server.Dispose(); if (qrImage != null) qrImage.Dispose(); };
        }

        private void Tick(object sender, EventArgs e)
        {
            TimeSpan remaining = expiresAt - DateTime.Now;
            if (remaining <= TimeSpan.Zero)
            {
                server.Dispose();
                timer.Stop();
                countdown.Text = "Link expired";
                status.Text = "The temporary link expired. Close this window and start a new handoff.";
                return;
            }
            countdown.Text = "Link active for " + ((int)remaining.TotalMinutes).ToString("00") + ":" + remaining.Seconds.ToString("00");
            int count = server.DownloadCount;
            if (count > 0) status.Text = count == 1 ? "Package downloaded. In Files, choose Share → AirDrop." : "Package downloaded " + count + " times. The link remains available until it expires.";
        }

        private static Button MakeButton(string text, bool primary)
        {
            return new Button { Text = text, FlatStyle = FlatStyle.Flat, BackColor = primary ? Color.FromArgb(169, 89, 45) : Color.FromArgb(32, 44, 59), ForeColor = Color.FromArgb(255, 248, 237), Font = new Font("Segoe UI", 8.5F, FontStyle.Bold), Cursor = Cursors.Hand, UseVisualStyleBackColor = false };
        }
    }

    internal sealed class LocalFileServer : IDisposable
    {
        private readonly TcpListener listener;
        private readonly string filePath;
        private readonly string downloadName;
        private readonly string token;
        private volatile bool running;
        private int downloads;

        internal string Url { get; private set; }
        internal int DownloadCount { get { return Interlocked.CompareExchange(ref downloads, 0, 0); } }

        internal LocalFileServer(string filePath, IPAddress ip)
        {
            this.filePath = filePath;
            downloadName = Path.GetFileName(filePath).Replace("\"", "").Replace("\r", "").Replace("\n", "");
            byte[] tokenBytes = new byte[16];
            using (RandomNumberGenerator rng = RandomNumberGenerator.Create()) rng.GetBytes(tokenBytes);
            token = BitConverter.ToString(tokenBytes).Replace("-", "").ToLowerInvariant();
            listener = new TcpListener(ip, 0);
            listener.Start(8);
            IPEndPoint endpoint = (IPEndPoint)listener.LocalEndpoint;
            Url = "http://" + ip + ":" + endpoint.Port + "/" + token + "/";
            running = true;
            Thread thread = new Thread(AcceptLoop) { IsBackground = true, Name = "Senzu local AirDrop handoff" };
            thread.Start();
        }

        private void AcceptLoop()
        {
            while (running)
            {
                try
                {
                    TcpClient client = listener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(delegate { Handle(client); });
                }
                catch (SocketException) { if (!running) break; }
                catch (ObjectDisposedException) { break; }
            }
        }

        private void Handle(TcpClient client)
        {
            using (client)
            {
                try
                {
                    client.ReceiveTimeout = 5000;
                    client.SendTimeout = 30000;
                    NetworkStream stream = client.GetStream();
                    string request = ReadRequest(stream);
                    if (String.IsNullOrEmpty(request)) { WriteError(stream, 400, "Bad Request"); return; }
                    string[] first = request.Split(new char[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
                    string[] parts = first[0].Split(' ');
                    if (parts.Length < 2 || (parts[0] != "GET" && parts[0] != "HEAD")) { WriteError(stream, 405, "Method Not Allowed"); return; }
                    string path = parts[1].Split('?')[0];
                    if (path == "/" + token + "/") { WriteLandingPage(stream, parts[0] == "HEAD"); return; }
                    if (path == "/" + token + "/download") { SendFile(stream, parts[0] == "HEAD"); return; }
                    WriteError(stream, 404, "Not Found");
                }
                catch { }
            }
        }

        private static string ReadRequest(NetworkStream stream)
        {
            using (MemoryStream memory = new MemoryStream())
            {
                byte[] buffer = new byte[1024];
                while (memory.Length < 8192)
                {
                    int read = stream.Read(buffer, 0, buffer.Length);
                    if (read <= 0) break;
                    memory.Write(buffer, 0, read);
                    byte[] bytes = memory.ToArray();
                    int n = bytes.Length;
                    if (n >= 4 && bytes[n - 4] == 13 && bytes[n - 3] == 10 && bytes[n - 2] == 13 && bytes[n - 1] == 10) return Encoding.ASCII.GetString(bytes);
                }
            }
            return null;
        }

        private void WriteLandingPage(NetworkStream stream, bool headOnly)
        {
            string safeName = WebUtility.HtmlEncode(downloadName);
            bool macPackage = String.Equals(Path.GetExtension(downloadName), ".zip", StringComparison.OrdinalIgnoreCase);
            string purpose = macPackage ? "Download the Mac package, then AirDrop it from Files to the Mac." : "This Windows installer cannot run on the iPhone or Mac. Send it to a Windows PC using WhatsApp or USB.";
            string button = macPackage ? "Download for Mac" : "Download Windows EXE";
            string html = "<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta charset=\"utf-8\"><title>Senzu package</title>" +
                "<style>body{margin:0;background:#0c111b;color:#f3f5f8;font:17px -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;display:grid;min-height:100vh;place-items:center}.card{max-width:480px;margin:24px;padding:28px;border:1px solid #34485f;border-radius:20px;background:#171f2c}h1{font-size:25px;margin:0 0 10px}p{line-height:1.5;color:#c6d4e5}.button{display:block;text-align:center;background:#a9592d;border:1px solid #e7a051;color:#fff8ed;text-decoration:none;font-weight:700;padding:15px;border-radius:12px;margin:22px 0}.small{font-size:13px;color:#91a0b2}</style></head><body><main class=\"card\"><h1>Senzu package</h1><p>" + purpose + "</p><p><b>" + safeName + "</b></p><a class=\"button\" href=\"/" + token + "/download\">" + button + "</a><p class=\"small\">This temporary local link expires in 10 minutes. The package does not include the owner’s roster.</p></main></body></html>";
            byte[] body = Encoding.UTF8.GetBytes(html);
            WriteHeaders(stream, 200, "OK", "text/html; charset=utf-8", body.Length, null);
            if (!headOnly) stream.Write(body, 0, body.Length);
        }

        private void SendFile(NetworkStream stream, bool headOnly)
        {
            FileInfo info = new FileInfo(filePath);
            if (!info.Exists) { WriteError(stream, 404, "Not Found"); return; }
            WriteHeaders(stream, 200, "OK", "application/octet-stream", info.Length, "attachment; filename=\"" + downloadName + "\"");
            if (headOnly) return;
            using (FileStream input = new FileStream(filePath, FileMode.Open, FileAccess.Read, FileShare.Read))
            {
                byte[] buffer = new byte[64 * 1024];
                int read;
                while ((read = input.Read(buffer, 0, buffer.Length)) > 0) stream.Write(buffer, 0, read);
            }
            Interlocked.Increment(ref downloads);
        }

        private static void WriteError(NetworkStream stream, int code, string phrase)
        {
            byte[] body = Encoding.UTF8.GetBytes("Not available");
            WriteHeaders(stream, code, phrase, "text/plain; charset=utf-8", body.Length, null);
            stream.Write(body, 0, body.Length);
        }

        private static void WriteHeaders(NetworkStream stream, int code, string phrase, string type, long length, string disposition)
        {
            StringBuilder h = new StringBuilder();
            h.Append("HTTP/1.1 ").Append(code).Append(' ').Append(phrase).Append("\r\n");
            h.Append("Content-Type: ").Append(type).Append("\r\nContent-Length: ").Append(length).Append("\r\n");
            h.Append("Cache-Control: no-store, no-cache, must-revalidate\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n");
            if (!String.IsNullOrEmpty(disposition)) h.Append("Content-Disposition: ").Append(disposition).Append("\r\n");
            h.Append("\r\n");
            byte[] bytes = Encoding.ASCII.GetBytes(h.ToString());
            stream.Write(bytes, 0, bytes.Length);
        }

        public void Dispose()
        {
            running = false;
            try { listener.Stop(); } catch { }
        }
    }

    internal static class QrCode
    {
        private const int Version = 5;
        private const int Size = 21 + 4 * (Version - 1);
        private static bool[,] modules;
        private static bool[,] function;

        internal static Image Render(string text)
        {
            byte[] bytes = Encoding.UTF8.GetBytes(text);
            if (bytes.Length > 106) throw new ArgumentException("The local share address is too long for the QR code.");
            byte[] data = MakeData(bytes);
            byte[] ecc = ComputeRemainder(data, MakeDivisor(26));
            byte[] all = new byte[data.Length + ecc.Length];
            Buffer.BlockCopy(data, 0, all, 0, data.Length);
            Buffer.BlockCopy(ecc, 0, all, data.Length, ecc.Length);
            modules = new bool[Size, Size];
            function = new bool[Size, Size];
            DrawFinder(3, 3); DrawFinder(Size - 4, 3); DrawFinder(3, Size - 4);
            for (int i = 8; i < Size - 8; i++)
            {
                SetFunction(6, i, i % 2 == 0);
                SetFunction(i, 6, i % 2 == 0);
            }
            DrawAlignment(30, 30);
            DrawFormatBits(0);
            SetFunction(8, Size - 8, true);
            PlaceData(all);

            int scale = 5, border = 4, dimension = (Size + border * 2) * scale;
            Bitmap image = new Bitmap(dimension, dimension);
            using (Graphics g = Graphics.FromImage(image))
            {
                g.Clear(Color.White);
                g.SmoothingMode = SmoothingMode.None;
                using (Brush black = new SolidBrush(Color.Black))
                    for (int y = 0; y < Size; y++)
                        for (int x = 0; x < Size; x++)
                            if (modules[y, x]) g.FillRectangle(black, (x + border) * scale, (y + border) * scale, scale, scale);
            }
            return image;
        }

        private static byte[] MakeData(byte[] bytes)
        {
            System.Collections.Generic.List<bool> bits = new System.Collections.Generic.List<bool>();
            AppendBits(bits, 4, 4); // Byte mode
            AppendBits(bits, bytes.Length, 8);
            foreach (byte value in bytes) AppendBits(bits, value, 8);
            int capacity = 108 * 8;
            for (int i = 0; i < 4 && bits.Count < capacity; i++) bits.Add(false);
            while (bits.Count % 8 != 0) bits.Add(false);
            System.Collections.Generic.List<byte> result = new System.Collections.Generic.List<byte>();
            for (int i = 0; i < bits.Count; i += 8)
            {
                int value = 0;
                for (int j = 0; j < 8; j++) value = (value << 1) | (bits[i + j] ? 1 : 0);
                result.Add((byte)value);
            }
            byte pad = 0xEC;
            while (result.Count < 108) { result.Add(pad); pad = (byte)(pad == 0xEC ? 0x11 : 0xEC); }
            return result.ToArray();
        }

        private static void AppendBits(System.Collections.Generic.List<bool> bits, int value, int length)
        {
            for (int i = length - 1; i >= 0; i--) bits.Add(((value >> i) & 1) != 0);
        }

        private static byte[] MakeDivisor(int degree)
        {
            byte[] result = new byte[degree];
            result[degree - 1] = 1;
            byte root = 1;
            for (int i = 0; i < degree; i++)
            {
                for (int j = 0; j < degree; j++)
                {
                    result[j] = Multiply(result[j], root);
                    if (j + 1 < degree) result[j] ^= result[j + 1];
                }
                root = Multiply(root, 2);
            }
            return result;
        }

        private static byte[] ComputeRemainder(byte[] data, byte[] divisor)
        {
            byte[] result = new byte[divisor.Length];
            foreach (byte value in data)
            {
                byte factor = (byte)(value ^ result[0]);
                Array.Copy(result, 1, result, 0, result.Length - 1);
                result[result.Length - 1] = 0;
                for (int i = 0; i < result.Length; i++) result[i] ^= Multiply(divisor[i], factor);
            }
            return result;
        }

        private static byte Multiply(byte x, byte y)
        {
            int z = 0;
            for (int i = 7; i >= 0; i--)
            {
                z = (z << 1) ^ (((z >> 7) & 1) * 0x11D);
                z ^= ((y >> i) & 1) * x;
            }
            return (byte)z;
        }

        private static void DrawFinder(int cx, int cy)
        {
            for (int dy = -4; dy <= 4; dy++)
                for (int dx = -4; dx <= 4; dx++)
                {
                    int x = cx + dx, y = cy + dy;
                    if (x < 0 || y < 0 || x >= Size || y >= Size) continue;
                    int dist = Math.Max(Math.Abs(dx), Math.Abs(dy));
                    SetFunction(x, y, dist != 2 && dist != 4);
                }
        }

        private static void DrawAlignment(int cx, int cy)
        {
            for (int dy = -2; dy <= 2; dy++)
                for (int dx = -2; dx <= 2; dx++)
                    SetFunction(cx + dx, cy + dy, Math.Max(Math.Abs(dx), Math.Abs(dy)) != 1);
        }

        private static void SetFunction(int x, int y, bool dark)
        {
            modules[y, x] = dark;
            function[y, x] = true;
        }

        private static void DrawFormatBits(int mask)
        {
            int data = (1 << 3) | mask; // Low error correction level
            int rem = data << 10;
            for (int i = 14; i >= 10; i--) if (((rem >> i) & 1) != 0) rem ^= 0x537 << (i - 10);
            int bits = ((data << 10) | rem) ^ 0x5412;
            for (int i = 0; i <= 5; i++) SetFunction(8, i, GetBit(bits, i));
            SetFunction(8, 7, GetBit(bits, 6));
            SetFunction(8, 8, GetBit(bits, 7));
            SetFunction(7, 8, GetBit(bits, 8));
            for (int i = 9; i < 15; i++) SetFunction(14 - i, 8, GetBit(bits, i));
            for (int i = 0; i < 8; i++) SetFunction(Size - 1 - i, 8, GetBit(bits, i));
            for (int i = 8; i < 15; i++) SetFunction(8, Size - 15 + i, GetBit(bits, i));
        }

        private static bool GetBit(int value, int index) { return ((value >> index) & 1) != 0; }

        private static void PlaceData(byte[] codewords)
        {
            int bitIndex = 0;
            for (int right = Size - 1; right >= 1; right -= 2)
            {
                if (right == 6) right = 5;
                for (int vert = 0; vert < Size; vert++)
                {
                    int y = (((right + 1) & 2) == 0) ? Size - 1 - vert : vert;
                    for (int j = 0; j < 2; j++)
                    {
                        int x = right - j;
                        if (function[y, x]) continue;
                        bool dark = false;
                        if (bitIndex < codewords.Length * 8) dark = ((codewords[bitIndex >> 3] >> (7 - (bitIndex & 7))) & 1) != 0;
                        bitIndex++;
                        if ((x + y) % 2 == 0) dark = !dark; // Mask pattern 0
                        modules[y, x] = dark;
                    }
                }
            }
        }
    }
}
