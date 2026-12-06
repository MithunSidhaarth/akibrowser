// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace AkiSetup;

/// <summary>
/// The Dawn Line setup window. Shows the web UI (../index.html, embedded) and
/// runs Aki's own NSIS installer underneath, mapping its run to the UI phases.
/// </summary>
public sealed class MainForm : Form
{
    private const int CardW = 760;
    private const int CardH = 480;
    private const string VirtualHost = "akisetup.local";
    // Rough installed footprint, only used to shape the progress bar; the bar
    // is cosmetic and always completes when the installer process exits.
    private const long ExpectedBytes = 240L * 1024 * 1024;

    private readonly WebView2 _web = new();
    private readonly System.Windows.Forms.Timer _progressTimer = new() { Interval = 100 };
    private string _installDir = @"C:\Program Files\Aki";
    private string _webRoot = "";
    private Process? _installer;
    private double _progress;
    private DateTime _installStarted;
    private bool _finished;

    public MainForm()
    {
        FormBorderStyle = FormBorderStyle.None;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(CardW, CardH);
        BackColor = Color.FromArgb(0xFC, 0xFB, 0xFD); // matches the card, no flash
        Text = "Aki Setup";
        ShowInTaskbar = true;
        DoubleBuffered = true;
        KeyPreview = true;

        _web.Dock = DockStyle.Fill;
        Controls.Add(_web);

        _progressTimer.Tick += OnProgressTick;
        Load += async (_, _) => await InitAsync();
        FormClosed += (_, _) => Cleanup();
        RoundCorners();
        Resize += (_, _) => RoundCorners();
    }

    // ---- rounded window corners (match the card's 20px radius) --------------
    [DllImport("gdi32.dll")]
    private static extern IntPtr CreateRoundRectRgn(int l, int t, int r, int b, int w, int h);
    [DllImport("gdi32.dll")]
    private static extern bool DeleteObject(IntPtr hObject);

    private void RoundCorners()
    {
        IntPtr hrgn = CreateRoundRectRgn(0, 0, Width + 1, Height + 1, 22, 22);
        Region = Region.FromHrgn(hrgn);
        DeleteObject(hrgn);
    }

    // ---- window drag from the header ---------------------------------------
    [DllImport("user32.dll")] private static extern bool ReleaseCapture();
    [DllImport("user32.dll")] private static extern IntPtr SendMessage(IntPtr h, int msg, IntPtr wp, IntPtr lp);
    private const int WM_NCLBUTTONDOWN = 0xA1;
    private const int HTCAPTION = 0x2;

    private void DragWindow()
    {
        ReleaseCapture();
        SendMessage(Handle, WM_NCLBUTTONDOWN, HTCAPTION, IntPtr.Zero);
    }

    // ---- startup: extract the embedded web UI and load it -------------------
    private async Task InitAsync()
    {
        _webRoot = ExtractWeb();
        var env = await CoreWebView2Environment.CreateAsync(null,
            Path.Combine(Path.GetTempPath(), "AkiSetupWebView2"));
        await _web.EnsureCoreWebView2Async(env);

        var c = _web.CoreWebView2;
        c.SetVirtualHostNameToFolderMapping(VirtualHost, _webRoot,
            CoreWebView2HostResourceAccessKind.Allow);
        // Lock it down: this is a local UI, not a browser.
        c.Settings.AreDefaultContextMenusEnabled = false;
        c.Settings.AreDevToolsEnabled = false;
        c.Settings.IsZoomControlEnabled = false;
        c.Settings.IsStatusBarEnabled = false;
        c.Settings.AreBrowserAcceleratorKeysEnabled = false;
        _web.DefaultBackgroundColor = Color.FromArgb(0xFC, 0xFB, 0xFD);

        c.WebMessageReceived += OnWebMessage;
        c.NavigationCompleted += async (_, _) => await PushDir();
        c.Navigate($"https://{VirtualHost}/index.html");
    }

    private static string ExtractWeb()
    {
        var dir = Path.Combine(Path.GetTempPath(), "AkiSetupUI_" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(dir);
        var asm = Assembly.GetExecutingAssembly();
        foreach (var name in asm.GetManifestResourceNames())
        {
            if (!name.StartsWith("web/", StringComparison.Ordinal)) continue;
            var rel = name.Substring("web/".Length).Replace('/', Path.DirectorySeparatorChar);
            var dest = Path.Combine(dir, rel);
            Directory.CreateDirectory(Path.GetDirectoryName(dest)!);
            using var src = asm.GetManifestResourceStream(name)!;
            using var outFile = File.Create(dest);
            src.CopyTo(outFile);
        }
        return dir;
    }

    // ---- bridge: messages from the page ------------------------------------
    private async void OnWebMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        string type;
        try { type = JsonDocument.Parse(e.WebMessageAsJson).RootElement.GetProperty("type").GetString() ?? ""; }
        catch { return; }

        switch (type)
        {
            case "drag": DragWindow(); break;
            case "install": await StartInstall(); break;
            case "retry": await StartInstall(); break;
            case "change": ChangeDir(); break;
            case "open": OpenAki(); break;
            case "cancel": CancelOrClose(); break;
        }
    }

    private async Task PushDir() =>
        await Call("AkiSetup.setDir", _installDir);

    // ---- install -----------------------------------------------------------
    private async Task StartInstall()
    {
        var installer = FindInstaller();
        if (installer == null)
        {
            await SetPhase("error", new { error = "Aki's installer (aki-installer.exe) was not found next to this app." });
            return;
        }

        try
        {
            _finished = false;
            _progress = 0;
            _installStarted = DateTime.UtcNow;
            await SetPhase("installing", new { percent = 0, dir = _installDir });
            _progressTimer.Start();

            // NSIS: /S = silent, /D=<dir> must be the LAST argument and carry no
            // quotes even when the path has spaces. The installer self-elevates.
            _installer = new Process
            {
                StartInfo = new ProcessStartInfo
                {
                    FileName = installer,
                    Arguments = "/S /D=" + _installDir,
                    UseShellExecute = true
                },
                EnableRaisingEvents = true
            };
            _installer.Exited += async (_, _) => await OnInstallerExited();
            _installer.Start();
        }
        catch (Exception ex)
        {
            _progressTimer.Stop();
            await SetPhase("error", new { error = "Could not start the installer: " + ex.Message });
        }
    }

    private async Task OnInstallerExited()
    {
        if (_finished) return;
        _finished = true;
        int code = -1;
        try { code = _installer!.ExitCode; } catch { }
        if (IsHandleCreated)
            BeginInvoke(new Action(async () =>
            {
                _progressTimer.Stop();
                if (code == 0)
                {
                    await Call("AkiSetup.setPhase", "installing", new { percent = 100, dir = _installDir });
                    await Task.Delay(300);
                    await SetPhase("done", new { dir = _installDir });
                }
                else
                {
                    await SetPhase("error", new { error = $"Setup did not finish (code {code}). Nothing was left half-installed." });
                }
            }));
    }

    // Cosmetic progress: ease toward 97% while installing, by elapsed time and
    // by how much of the expected footprint is on disk, whichever is further.
    private async void OnProgressTick(object? sender, EventArgs e)
    {
        if (_finished) return;
        double byTime = 1 - Math.Exp(-(DateTime.UtcNow - _installStarted).TotalSeconds / 18.0);
        double byDisk = 0;
        try
        {
            if (Directory.Exists(_installDir))
                byDisk = Math.Min(1.0, (double)DirSize(_installDir) / ExpectedBytes);
        }
        catch { }
        double target = Math.Max(byTime, byDisk) * 97.0;
        if (target > _progress) _progress = target;
        await Call("AkiSetup.setPhase", "installing", new { percent = Math.Round(_progress), dir = _installDir });
    }

    private static long DirSize(string path)
    {
        long total = 0;
        try
        {
            foreach (var f in Directory.EnumerateFiles(path, "*", SearchOption.AllDirectories))
            {
                try { total += new FileInfo(f).Length; } catch { }
            }
        }
        catch { }
        return total;
    }

    // ---- other actions -----------------------------------------------------
    private void ChangeDir()
    {
        using var dlg = new FolderBrowserDialog
        {
            Description = "Choose where to install Aki",
            UseDescriptionForTitle = true,
            SelectedPath = Directory.Exists(_installDir) ? _installDir : @"C:\Program Files"
        };
        if (dlg.ShowDialog(this) == DialogResult.OK && !string.IsNullOrWhiteSpace(dlg.SelectedPath))
        {
            // Install.nsi already nests into an "AkiBrowser" subfolder when the
            // chosen folder is not empty, so pass the user's choice straight on.
            _installDir = dlg.SelectedPath;
            _ = PushDir();
        }
    }

    private void OpenAki()
    {
        var exe = Path.Combine(_installDir, "aki.exe");
        try
        {
            if (File.Exists(exe))
                Process.Start(new ProcessStartInfo { FileName = exe, UseShellExecute = true });
        }
        catch { }
        Close();
    }

    private void CancelOrClose()
    {
        bool installing = _installer is { HasExited: false };
        if (installing)
        {
            var r = MessageBox.Show(this,
                "Stop installing Aki? Setup will undo what it has started.",
                "Cancel setup", MessageBoxButtons.YesNo, MessageBoxIcon.Question);
            if (r != DialogResult.Yes) return;
            try { _installer!.Kill(entireProcessTree: true); } catch { }
        }
        Close();
    }

    // ---- helpers -----------------------------------------------------------
    private Task SetPhase(string phase, object data) => Call("AkiSetup.setPhase", phase, data);

    private async Task Call(string fn, params object[] args)
    {
        if (_web.CoreWebView2 == null) return;
        var json = string.Join(",", Array.ConvertAll(args, a =>
            a is string s ? JsonSerializer.Serialize(s) : JsonSerializer.Serialize(a)));
        try { await _web.CoreWebView2.ExecuteScriptAsync($"{fn}({json})"); } catch { }
    }

    private static string? FindInstaller()
    {
        var baseDir = AppContext.BaseDirectory;
        foreach (var name in new[] { "aki-installer.exe", "AkiInstaller.exe" })
        {
            var p = Path.Combine(baseDir, name);
            if (File.Exists(p)) return p;
        }
        // Fall back to any *.installer.exe shipped beside us.
        foreach (var p in Directory.EnumerateFiles(baseDir, "*installer*.exe"))
            return p;
        return null;
    }

    private void Cleanup()
    {
        try { if (!string.IsNullOrEmpty(_webRoot) && Directory.Exists(_webRoot)) Directory.Delete(_webRoot, true); }
        catch { }
    }

    protected override void OnKeyDown(KeyEventArgs e)
    {
        if (e.KeyCode == Keys.Escape) CancelOrClose();
        base.OnKeyDown(e);
    }
}
