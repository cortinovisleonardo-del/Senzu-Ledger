using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Windows.Forms;

internal static class ShareBootstrap
{
    private const string ResourceName = "SenzuBundle.zip";
    private static string appBase;
    private static string appRoot;
    private static string documentsPath;
    private static string statePath;
    private static string legacyStatePath;
    private static string legacyLauncherStatePath;

    [STAThread]
    private static int Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
            documentsPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "SENZU");
            if (String.IsNullOrEmpty(documentsPath)) throw new InvalidOperationException("Windows could not find your Documents folder.");
            legacyStatePath = Path.Combine(documentsPath, ".SenzuCommandDeck.install");
            statePath = GetStatePath();
            legacyLauncherStatePath = Path.Combine(Path.GetDirectoryName(Application.ExecutablePath), ".SenzuCommandDeck.install");
            string currentRoot = FindInstalledRoot();
            bool hasInstall = IsManagedInstall(currentRoot);
            if (!hasInstall) currentRoot = GetDefaultInstallRoot();
            string defaultParent = hasInstall ? Path.GetDirectoryName(currentRoot) : documentsPath;

            using (SetupDialog dialog = new SetupDialog(defaultParent, currentRoot, hasInstall))
            {
                if (dialog.ShowDialog() != DialogResult.OK) return 0;

                if (dialog.Action == SetupAction.Uninstall)
                {
                    if (!ConfirmUninstall(currentRoot)) return 0;
                    RemoveManagedInstall(currentRoot, true, true);
                    MessageBox.Show("Senzu Command Deck was removed. Your roster saved in the browser was left in place.",
                        "Senzu Command Deck", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return 0;
                }

                string targetRoot = dialog.Action == SetupAction.Repair ? currentRoot : dialog.GetInstallRoot();
                bool movingInstall = dialog.Action == SetupAction.Install && hasInstall && !PathEquals(targetRoot, currentRoot);
                if (movingInstall && MessageBox.Show(
                    "Senzu is currently installed here:\r\n" + currentRoot + "\r\n\r\nInstall it here instead?\r\n" + targetRoot +
                    "\r\n\r\nAfter the new copy is ready, the old managed app files and shortcut will be removed. Browser roster data is not affected.",
                    "Move Senzu Command Deck", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return 0;

                appBase = Path.GetFullPath(targetRoot);
                appRoot = Path.Combine(appBase, "App");
                EnsureInstallTarget(appBase);
                Directory.CreateDirectory(appBase);
                try { File.SetAttributes(appBase, File.GetAttributes(appBase) | FileAttributes.Hidden); } catch { }
                byte[] payload = ReadPayload();
                string hash = ComputeHash(payload);
                Log("Setup action " + dialog.Action + ". Install folder: " + appBase);
                InstallPayload(payload, hash);
                WriteInstallState(appBase);
                Log("App payload installed or repaired.");

                try { EnsureDesktopShortcut(Application.ExecutablePath); }
                catch (Exception shortcutError)
                {
                    Log("Shortcut update failed: " + shortcutError);
                    MessageBox.Show("Senzu is installed and will start now, but the Desktop shortcut could not be refreshed." + Environment.NewLine + shortcutError.Message,
                        "Senzu Command Deck", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                }

                if (movingInstall)
                {
                    try { RemoveManagedInstall(currentRoot, false, false); }
                    catch (Exception cleanupError)
                    {
                        Log("Previous install cleanup failed: " + cleanupError);
                        MessageBox.Show("The new install is ready, but the previous copy could not be removed. Close any Senzu windows and remove this folder later:\r\n" + currentRoot,
                            "Senzu Command Deck", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    }
                }

                LaunchHub();
                Log("Hub launch requested.");
            }
            return 0;
        }
        catch (Exception ex)
        {
            Log("Startup failed: " + ex);
            MessageBox.Show("Senzu Command Deck setup could not finish." + Environment.NewLine + Environment.NewLine + ex.Message,
                "Senzu Command Deck", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static byte[] ReadPayload()
    {
        using (Stream resource = Assembly.GetExecutingAssembly().GetManifestResourceStream(ResourceName))
        {
            if (resource == null) throw new InvalidOperationException("The Senzu app bundle is missing from this executable.");
            using (MemoryStream buffer = new MemoryStream()) { resource.CopyTo(buffer); return buffer.ToArray(); }
        }
    }

    private static string ComputeHash(byte[] payload)
    {
        using (SHA256 sha = SHA256.Create())
        {
            byte[] digest = sha.ComputeHash(payload);
            StringBuilder value = new StringBuilder(digest.Length * 2);
            foreach (byte b in digest) value.Append(b.ToString("x2"));
            return value.ToString();
        }
    }

    private static string GetDefaultInstallRoot()
    {
        if (String.IsNullOrEmpty(documentsPath)) documentsPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "SENZU");
        return Path.Combine(documentsPath, ".SenzuCommandDeck");
    }

    private static string FindInstalledRoot()
    {
        if (String.IsNullOrEmpty(documentsPath)) documentsPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "SENZU");
        if (String.IsNullOrEmpty(legacyStatePath)) legacyStatePath = Path.Combine(documentsPath, ".SenzuCommandDeck.install");
        if (String.IsNullOrEmpty(statePath)) statePath = GetStatePath();
        if (String.IsNullOrEmpty(legacyLauncherStatePath)) legacyLauncherStatePath = Path.Combine(Path.GetDirectoryName(Application.ExecutablePath), ".SenzuCommandDeck.install");
        string[] markers = { statePath, legacyLauncherStatePath, legacyStatePath };
        foreach (string marker in markers)
        {
            try
            {
                if (!String.IsNullOrEmpty(marker) && File.Exists(marker))
                {
                    string configured = File.ReadAllText(marker).Trim();
                    if (IsManagedInstall(configured)) return Path.GetFullPath(configured);
                }
            }
            catch { }
        }
        try
        {
            string executableFolder = Path.GetDirectoryName(Application.ExecutablePath);
            if (IsManagedInstall(executableFolder)) return Path.GetFullPath(executableFolder);
        }
        catch { }
        return GetDefaultInstallRoot();
    }

    private static bool IsManagedInstall(string root)
    {
        if (String.IsNullOrWhiteSpace(root)) return false;
        try
        {
            string fullRoot = Path.GetFullPath(root);
            string child = Path.Combine(fullRoot, "App");
            string hub = Path.Combine(child, "Start-Dokkan-Hub.ps1");
            string pointer = Path.Combine(fullRoot, "app-path.txt");
            string helper = Path.Combine(fullRoot, "Launch-Senzu-Deck.ps1");
            bool supportFilesMatch = File.Exists(pointer) && File.Exists(helper) && PathEquals(File.ReadAllText(pointer).Trim(), child);
            bool completeInstall = Directory.Exists(child) && File.Exists(hub) && supportFilesMatch;
            bool payloadOnly = Directory.Exists(child) && File.Exists(hub) && File.Exists(Path.Combine(child, ".senzu-bundle-hash"));
            return completeInstall || payloadOnly || (supportFilesMatch && IsStateOwnedRoot(fullRoot));
        }
        catch { return false; }
    }

    private static bool IsStateOwnedRoot(string root)
    {
        string[] markers = { statePath, legacyLauncherStatePath, legacyStatePath };
        foreach (string marker in markers)
        {
            try
            {
                if (!String.IsNullOrEmpty(marker) && File.Exists(marker) && PathEquals(File.ReadAllText(marker).Trim(), root)) return true;
            }
            catch { }
        }
        return false;
    }
    private static void EnsureInstallTarget(string root)
    {
        string child = Path.Combine(Path.GetFullPath(root), "App");
        if (Directory.Exists(child) && !IsManagedInstall(root) && Directory.GetFileSystemEntries(child).Length > 0)
            throw new InvalidOperationException("The selected folder already contains files that do not belong to Senzu. Choose another install location.");
    }

    private static bool PathEquals(string left, string right)
    {
        if (String.IsNullOrWhiteSpace(left) || String.IsNullOrWhiteSpace(right)) return false;
        try { return String.Equals(Path.GetFullPath(left).TrimEnd(Path.DirectorySeparatorChar), Path.GetFullPath(right).TrimEnd(Path.DirectorySeparatorChar), StringComparison.OrdinalIgnoreCase); }
        catch { return false; }
    }

    private static void WriteInstallState(string root)
    {
        try
        {
            if (String.IsNullOrEmpty(statePath)) statePath = GetStatePath();
            if (String.IsNullOrEmpty(statePath)) return;
            Directory.CreateDirectory(Path.GetDirectoryName(statePath));
            File.WriteAllText(statePath, Path.GetFullPath(root), new UTF8Encoding(false));
            try { File.SetAttributes(statePath, File.GetAttributes(statePath) | FileAttributes.Hidden); } catch { }
        }
        catch (Exception ex) { Log("Install record could not be saved; app files remain usable: " + ex.Message); }
    }

    private static string GetStatePath()
    {
        string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        return String.IsNullOrEmpty(localAppData) ? null : Path.Combine(localAppData, "SenzuCommandDeck", "install-state.txt");
    }
    private static bool ConfirmUninstall(string root)
    {
        return MessageBox.Show("Remove Senzu Command Deck from this folder?\r\n\r\n" + root +
            "\r\n\r\nThe app files and its Desktop shortcut will be removed. Your roster saved in the browser will remain.",
            "Uninstall Senzu Command Deck", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) == DialogResult.Yes;
    }

    private static void RemoveManagedInstall(string root, bool removeState, bool removeShortcut)
    {
        string fullRoot = Path.GetFullPath(root);
        if (!IsManagedInstall(fullRoot)) throw new InvalidOperationException("The selected folder is not a recognized Senzu install. No files were removed.");
        string child = Path.Combine(fullRoot, "App");
        string running = Application.ExecutablePath;
        if (IsChildOf(child, running)) throw new InvalidOperationException("Run Uninstall from the separate Senzu setup EXE, not from inside the app folder.");

        string attributes = Path.Combine(child, ".senzu-bundle-hash");
        if (!File.Exists(attributes) && !IsStateOwnedRoot(fullRoot))
            throw new InvalidOperationException("The install marker is missing. No files were removed.");
        appBase = fullRoot;
        appRoot = child;
        bool shortcutRemoved = false;
        if (removeShortcut) { RemoveDesktopShortcut(fullRoot); shortcutRemoved = true; }
        try
        {
            StopManagedProcesses(fullRoot);
            SafeDelete(child);
        }
        catch
        {
            if (shortcutRemoved) { try { EnsureDesktopShortcut(Application.ExecutablePath); } catch { } }
            throw;
        }

        string[] ownedFiles = { "app-path.txt", "Launch-Senzu-Deck.ps1", "Senzu-Command-Deck.ico", "bootstrap.log", "launcher.log" };
        foreach (string name in ownedFiles)
        {
            string path = Path.GetFullPath(Path.Combine(fullRoot, name));
            EnsureChildOf(fullRoot, path);
            if (File.Exists(path)) File.Delete(path);
        }

        if (removeState) { DeleteStateMarker(statePath, fullRoot); DeleteStateMarker(legacyLauncherStatePath, fullRoot); DeleteStateMarker(legacyStatePath, fullRoot); }
        if (Directory.Exists(fullRoot) && Directory.GetFileSystemEntries(fullRoot).Length == 0) Directory.Delete(fullRoot, false);
    }

    private static void DeleteStateMarker(string marker, string root)
    {
        try { if (!String.IsNullOrEmpty(marker) && File.Exists(marker) && PathEquals(File.ReadAllText(marker).Trim(), root)) File.Delete(marker); }
        catch { }
    }
    private static bool IsChildOf(string parent, string candidate)
    {
        if (String.IsNullOrEmpty(candidate)) return false;
        string root = Path.GetFullPath(parent).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        return Path.GetFullPath(candidate).StartsWith(root, StringComparison.OrdinalIgnoreCase);
    }

    private static void RemoveDesktopShortcut(string root)
    {
        string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
        if (String.IsNullOrEmpty(desktop)) return;
        string path = Path.Combine(desktop, "Senzu Command Deck.lnk");
        if (!File.Exists(path)) return;
        string helper = Path.Combine(root, "Launch-Senzu-Deck.ps1");
        Type shellType = Type.GetTypeFromProgID("WScript.Shell");
        if (shellType == null) return;
        object shell = Activator.CreateInstance(shellType);
        object shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { path });
        try
        {
            string args = Convert.ToString(shortcut.GetType().InvokeMember("Arguments", BindingFlags.GetProperty, null, shortcut, null));
            if (args.IndexOf(helper, StringComparison.OrdinalIgnoreCase) >= 0) File.Delete(path);
        }
        finally
        {
            if (Marshal.IsComObject(shortcut)) Marshal.ReleaseComObject(shortcut);
            if (Marshal.IsComObject(shell)) Marshal.ReleaseComObject(shell);
        }
    }

    private static void Log(string message)
    {
        try
        {
            string root = appBase;
            if (String.IsNullOrEmpty(root))
            {
                if (String.IsNullOrEmpty(documentsPath)) documentsPath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "SENZU");
                if (String.IsNullOrEmpty(documentsPath)) return;
                root = Path.Combine(documentsPath, ".SenzuCommandDeck");
                Directory.CreateDirectory(root);
            }
            File.AppendAllText(Path.Combine(root, "bootstrap.log"), DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " " + message + Environment.NewLine, new UTF8Encoding(false));
        }
        catch { }
    }

    private static void InstallPayload(byte[] payload, string hash)
    {
        using (InstallSplash splash = new InstallSplash())
        {
            splash.Show();
            Application.DoEvents();
            StopManagedProcesses(appBase);
            string stage = Path.Combine(appBase, "App.__new");
            string backup = Path.Combine(appBase, "App.__old");
            SafeDelete(stage);
            Directory.CreateDirectory(stage);
            try
            {
                using (MemoryStream memory = new MemoryStream(payload, false))
                using (ZipArchive archive = new ZipArchive(memory, ZipArchiveMode.Read, false))
                {
                    int count = archive.Entries.Count;
                    for (int i = 0; i < count; i++)
                    {
                        ZipArchiveEntry entry = archive.Entries[i];
                        string relative = entry.FullName.Replace('/', Path.DirectorySeparatorChar).Replace('\\', Path.DirectorySeparatorChar);
                        string destination = Path.GetFullPath(Path.Combine(stage, relative));
                        EnsureChildOf(stage, destination);
                        if (String.IsNullOrEmpty(entry.Name)) Directory.CreateDirectory(destination);
                        else
                        {
                            string directory = Path.GetDirectoryName(destination);
                            if (!Directory.Exists(directory)) Directory.CreateDirectory(directory);
                            using (Stream input = entry.Open())
                            using (FileStream output = new FileStream(destination, FileMode.Create, FileAccess.Write, FileShare.None)) input.CopyTo(output);
                        }
                        splash.UpdateProgress("Preparing Senzu Command Deck…", count == 0 ? 100 : (i + 1) * 100 / count);
                        Application.DoEvents();
                    }
                }

                if (!File.Exists(Path.Combine(stage, "Start-Dokkan-Hub.ps1"))) throw new InvalidDataException("The embedded app is incomplete.");
                File.WriteAllText(Path.Combine(stage, ".senzu-bundle-hash"), hash, new UTF8Encoding(false));
                SafeDelete(backup);
                if (Directory.Exists(appRoot)) Directory.Move(appRoot, backup);
                try
                {
                    Directory.Move(stage, appRoot);
                    SafeDelete(backup);
                }
                catch
                {
                    if (!Directory.Exists(appRoot) && Directory.Exists(backup)) Directory.Move(backup, appRoot);
                    throw;
                }
                splash.UpdateProgress("Ready to launch…", 100);
                Application.DoEvents();
            }
            catch
            {
                SafeDelete(stage);
                throw;
            }
        }
    }

    private static void StopManagedProcesses(string installRoot)
    {
        string[] processNames = { "adb", "scrcpy", "MirrorSim", "SenzuMouseBridge" };
        foreach (string processName in processNames)
        {
            Process[] processes;
            try { processes = Process.GetProcessesByName(processName); }
            catch { continue; }
            foreach (Process process in processes)
            {
                using (process)
                {
                    try
                    {
                        string executable = process.MainModule == null ? null : process.MainModule.FileName;
                        if (!IsChildOf(installRoot, executable)) continue;
                        if (!process.HasExited) process.Kill();
                        if (!process.WaitForExit(5000))
                            throw new InvalidOperationException("Close Senzu and its Android mirror, then try setup again.");
                    }
                    catch (InvalidOperationException ex)
                    {
                        if (ex.Message.IndexOf("Close Senzu", StringComparison.OrdinalIgnoreCase) >= 0) throw;
                    }
                    catch (System.ComponentModel.Win32Exception ex)
                    {
                        throw new IOException("Windows could not stop " + processName + ".exe. Close Senzu and its Android mirror, then try setup again.", ex);
                    }
                    catch (UnauthorizedAccessException ex)
                    {
                        throw new IOException("Windows denied access to " + processName + ".exe. Close Senzu and its Android mirror, then try setup again.", ex);
                    }
                    catch { }
                }
            }
        }
    }

    private static void EnsureChildOf(string parent, string child)
    {
        string root = Path.GetFullPath(parent).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        if (!Path.GetFullPath(child).StartsWith(root, StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("The bundle contains an invalid path.");
    }

    private static void SafeDelete(string path)
    {
        if (String.IsNullOrEmpty(appBase) || !Directory.Exists(path)) return;
        string root = Path.GetFullPath(appBase).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        string target = Path.GetFullPath(path);
        if (!target.StartsWith(root, StringComparison.OrdinalIgnoreCase)) throw new InvalidOperationException("Refusing to remove a path outside the Senzu install folder.");
        Directory.Delete(target, true);
    }

    private static void EnsureDesktopShortcut(string executable)
    {
        string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
        if (String.IsNullOrEmpty(desktop) || !Directory.Exists(desktop)) return;
        string support = appBase;

        string appPath = Path.Combine(support, "app-path.txt");
        string helper = Path.Combine(support, "Launch-Senzu-Deck.ps1");
        string icon = Path.Combine(support, "Senzu-Command-Deck.ico");
        File.WriteAllText(appPath, appRoot, new UTF8Encoding(false));
        CopyBundledFile("Launch-Senzu-Deck.ps1", helper);
        CopyBundledFile("Senzu-Command-Deck.ico", icon);

        string shortcutPath = Path.Combine(desktop, "Senzu Command Deck.lnk");
        Type shellType = Type.GetTypeFromProgID("WScript.Shell");
        if (shellType == null) throw new InvalidOperationException("Windows shortcut support is unavailable.");
        object shell = Activator.CreateInstance(shellType);
        object shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { shortcutPath });
        Type shortcutType = shortcut.GetType();
        string powerShell = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), @"WindowsPowerShell\v1.0\powershell.exe");
        SetComProperty(shortcutType, shortcut, "TargetPath", powerShell);
        SetComProperty(shortcutType, shortcut, "Arguments", "-NoProfile -ExecutionPolicy Bypass -STA -File \"" + helper + "\"");
        SetComProperty(shortcutType, shortcut, "WorkingDirectory", support);
        SetComProperty(shortcutType, shortcut, "IconLocation", icon + ",0");
        SetComProperty(shortcutType, shortcut, "Description", "Launch Senzu Command Deck from its per-user support folder.");
        shortcutType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
        if (Marshal.IsComObject(shortcut)) Marshal.ReleaseComObject(shortcut);
        if (Marshal.IsComObject(shell)) Marshal.ReleaseComObject(shell);
    }

    private static void SetComProperty(Type type, object instance, string name, object value)
    {
        type.InvokeMember(name, BindingFlags.SetProperty, null, instance, new object[] { value });
    }

    private static void CopyBundledFile(string name, string destination)
    {
        string source = Path.Combine(appRoot, name);
        if (!File.Exists(source)) throw new FileNotFoundException("A required launcher support file is missing.", source);
        File.Copy(source, destination, true);
    }

    private static void LaunchHub()
    {
        string launcher = Path.Combine(appBase, "Launch-Senzu-Deck.ps1");
        string powerShell = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), @"WindowsPowerShell\v1.0\powershell.exe");
        if (!File.Exists(powerShell)) powerShell = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows), @"System32\WindowsPowerShell\v1.0\powershell.exe");
        if (!File.Exists(launcher)) throw new FileNotFoundException("The Documents launcher helper is missing.", launcher);
        ProcessStartInfo start = new ProcessStartInfo();
        start.FileName = powerShell;
        start.Arguments = "-NoProfile -ExecutionPolicy Bypass -STA -File \"" + launcher + "\"";
        start.WorkingDirectory = appBase;
        start.UseShellExecute = true;
        start.WindowStyle = ProcessWindowStyle.Normal;
        Process.Start(start);
    }

    internal enum SetupAction { Install, Repair, Uninstall }

    private sealed class SetupDialog : Form
    {
        private readonly string documents;
        private readonly string currentRoot;
        private readonly bool installed;
        private readonly RadioButton installOption;
        private readonly RadioButton repairOption;
        private readonly RadioButton uninstallOption;
        private readonly TextBox parentFolder;
        private readonly Button browseButton;
        private readonly Label destinationPreview;
        private readonly Label currentLocation;
        private readonly Button continueButton;
        internal SetupAction Action { get; private set; }

        internal SetupDialog(string defaultParent, string installedRoot, bool hasInstall)
        {
            documents = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "SENZU");
            currentRoot = installedRoot;
            installed = hasInstall;

            Text = "Senzu Command Deck Setup";
            ClientSize = new System.Drawing.Size(560, 430);
            FormBorderStyle = FormBorderStyle.FixedDialog;
            StartPosition = FormStartPosition.CenterScreen;
            MaximizeBox = false;
            MinimizeBox = false;
            try { Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            BackColor = System.Drawing.Color.FromArgb(12, 17, 27);
            ForeColor = System.Drawing.Color.FromArgb(243, 245, 248);
            Font = new System.Drawing.Font("Segoe UI", 9F);

            Label brand = new Label();
            brand.Text = "SENZU  /  COMMAND DECK SETUP";
            brand.ForeColor = System.Drawing.Color.FromArgb(240, 182, 92);
            brand.Font = new System.Drawing.Font("Segoe UI", 9F, System.Drawing.FontStyle.Bold);
            brand.SetBounds(26, 20, 490, 22);
            Controls.Add(brand);

            Label title = new Label();
            title.Text = "Install or manage Senzu";
            title.ForeColor = System.Drawing.Color.FromArgb(248, 246, 241);
            title.Font = new System.Drawing.Font("Segoe UI", 19F, System.Drawing.FontStyle.Bold);
            title.SetBounds(24, 43, 500, 36);
            Controls.Add(title);

            Label subtitle = new Label();
            subtitle.Text = "Choose an action. The app stores your Dokkan box in your browser, not in this installer.";
            subtitle.ForeColor = System.Drawing.Color.FromArgb(171, 185, 202);
            subtitle.SetBounds(26, 84, 505, 34);
            Controls.Add(subtitle);

            Panel options = new Panel();
            options.BackColor = System.Drawing.Color.FromArgb(23, 31, 44);
            options.BorderStyle = BorderStyle.FixedSingle;
            options.SetBounds(24, 126, 512, 125);
            Controls.Add(options);

            installOption = MakeOption("Install Senzu Command Deck", 15, options);
            repairOption = MakeOption("Repair the current installation", 51, options);
            uninstallOption = MakeOption("Uninstall Senzu Command Deck", 87, options);
            repairOption.Enabled = hasInstall;
            uninstallOption.Enabled = hasInstall;
            repairOption.Checked = hasInstall;
            installOption.Checked = !hasInstall;
            installOption.CheckedChanged += OnActionChanged;
            repairOption.CheckedChanged += OnActionChanged;
            uninstallOption.CheckedChanged += OnActionChanged;

            Label parentLabel = new Label();
            parentLabel.Text = "Install under this folder:";
            parentLabel.ForeColor = System.Drawing.Color.FromArgb(202, 213, 226);
            parentLabel.SetBounds(26, 263, 220, 20);
            Controls.Add(parentLabel);

            parentFolder = new TextBox();
            parentFolder.Text = String.IsNullOrEmpty(defaultParent) ? documents : defaultParent;
            parentFolder.BackColor = System.Drawing.Color.FromArgb(17, 25, 36);
            parentFolder.ForeColor = System.Drawing.Color.FromArgb(243, 245, 248);
            parentFolder.BorderStyle = BorderStyle.FixedSingle;
            parentFolder.SetBounds(26, 286, 392, 27);
            parentFolder.TextChanged += delegate { UpdatePreview(); };
            Controls.Add(parentFolder);

            browseButton = new Button();
            browseButton.Text = "Browse…";
            browseButton.SetBounds(427, 284, 109, 30);
            StyleButton(browseButton, false);
            browseButton.Click += BrowseForFolder;
            Controls.Add(browseButton);

            destinationPreview = new Label();
            destinationPreview.ForeColor = System.Drawing.Color.FromArgb(148, 166, 188);
            destinationPreview.SetBounds(27, 318, 508, 18);
            Controls.Add(destinationPreview);

            currentLocation = new Label();
            currentLocation.ForeColor = System.Drawing.Color.FromArgb(148, 166, 188);
            currentLocation.AutoEllipsis = true;
            currentLocation.SetBounds(27, 340, 508, 18);
            currentLocation.Text = hasInstall ? "Current installation: " + installedRoot : "No existing installation was found.";
            Controls.Add(currentLocation);

            continueButton = new Button();
            continueButton.Text = "Install";
            continueButton.SetBounds(337, 379, 105, 34);
            StyleButton(continueButton, true);
            continueButton.Click += ContinueSetup;
            Controls.Add(continueButton);

            Button cancel = new Button();
            cancel.Text = "Cancel";
            cancel.SetBounds(451, 379, 85, 34);
            StyleButton(cancel, false);
            cancel.DialogResult = DialogResult.Cancel;
            Controls.Add(cancel);

            AcceptButton = continueButton;
            CancelButton = cancel;
            UpdateView();
        }

        internal string GetInstallRoot()
        {
            string parent = parentFolder.Text.Trim();
            if (String.IsNullOrEmpty(parent) || !Path.IsPathRooted(parent)) throw new InvalidOperationException("Choose a valid parent folder for the installation.");
            return Path.GetFullPath(Path.Combine(parent, ".SenzuCommandDeck"));
        }

        private static RadioButton MakeOption(string text, int top, Control parent)
        {
            RadioButton option = new RadioButton();
            option.Text = text;
            option.ForeColor = System.Drawing.Color.FromArgb(239, 242, 247);
            option.Font = new System.Drawing.Font("Segoe UI", 10F, System.Drawing.FontStyle.Bold);
            option.AutoSize = false;
            option.SetBounds(15, top, 475, 30);
            parent.Controls.Add(option);
            return option;
        }

        private static void StyleButton(Button button, bool primary)
        {
            button.FlatStyle = FlatStyle.Flat;
            button.FlatAppearance.BorderColor = primary ? System.Drawing.Color.FromArgb(231, 160, 81) : System.Drawing.Color.FromArgb(70, 86, 107);
            button.BackColor = primary ? System.Drawing.Color.FromArgb(169, 89, 45) : System.Drawing.Color.FromArgb(32, 44, 59);
            button.ForeColor = System.Drawing.Color.FromArgb(255, 248, 237);
            button.Cursor = Cursors.Hand;
        }

        private void BrowseForFolder(object sender, EventArgs e)
        {
            using (FolderBrowserDialog picker = new FolderBrowserDialog())
            {
                picker.Description = "Choose where Senzu should create its hidden .SenzuCommandDeck folder.";
                picker.ShowNewFolderButton = true;
                picker.SelectedPath = Directory.Exists(parentFolder.Text) ? parentFolder.Text : documents;
                if (picker.ShowDialog(this) == DialogResult.OK) parentFolder.Text = picker.SelectedPath;
            }
        }

        private void OnActionChanged(object sender, EventArgs e) { UpdateView(); }

        private void UpdateView()
        {
            bool installing = installOption.Checked;
            parentFolder.Enabled = installing;
            browseButton.Enabled = installing;
            destinationPreview.Enabled = installing;
            continueButton.Text = installOption.Checked ? "Install" : repairOption.Checked ? "Repair" : "Uninstall";
            UpdatePreview();
        }

        private void UpdatePreview()
        {
            try { destinationPreview.Text = "Senzu folder: " + GetInstallRoot(); }
            catch { destinationPreview.Text = "Choose a valid parent folder."; }
        }

        private void ContinueSetup(object sender, EventArgs e)
        {
            if (installOption.Checked)
            {
                try { GetInstallRoot(); }
                catch (Exception ex)
                {
                    MessageBox.Show(this, ex.Message, "Senzu Command Deck", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return;
                }
                Action = SetupAction.Install;
            }
            else if (repairOption.Checked) Action = SetupAction.Repair;
            else Action = SetupAction.Uninstall;
            DialogResult = DialogResult.OK;
            Close();
        }
    }

    private sealed class InstallSplash : Form
    {
        private readonly Label message;
        private readonly ProgressBar progress;
        internal InstallSplash()
        {
            Text = "Senzu Command Deck";
            Width = 480; Height = 148; FormBorderStyle = FormBorderStyle.FixedDialog;
            StartPosition = FormStartPosition.CenterScreen; MaximizeBox = false; MinimizeBox = false;
            BackColor = System.Drawing.Color.FromArgb(12, 17, 27); ForeColor = System.Drawing.Color.FromArgb(244, 240, 232);
            message = new Label(); message.Left = 22; message.Top = 20; message.Width = 420; message.Height = 30;
            message.Font = new System.Drawing.Font("Segoe UI", 12, System.Drawing.FontStyle.Bold);
            message.Text = "Powering up your Dokkan desk…"; Controls.Add(message);
            progress = new ProgressBar(); progress.Left = 22; progress.Top = 67; progress.Width = 420; progress.Height = 20;
            progress.Style = ProgressBarStyle.Continuous; progress.Minimum = 0; progress.Maximum = 100; Controls.Add(progress);
            Label note = new Label(); note.Left = 22; note.Top = 98; note.Width = 420; note.Height = 20;
            note.Font = new System.Drawing.Font("Segoe UI", 8); note.ForeColor = System.Drawing.Color.FromArgb(154, 170, 190);
            note.Text = "One-time setup. Your roster stays in your browser."; Controls.Add(note);
        }
        internal void UpdateProgress(string text, int value) { message.Text = text; progress.Value = Math.Max(0, Math.Min(100, value)); }
    }
}
