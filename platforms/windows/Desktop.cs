using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("RallyDesk")]
[assembly: AssemblyProduct("RallyDesk")]
[assembly: AssemblyCopyright("© 2026 daijl22@mails.tsinghua.edu.cn")]
[assembly: AssemblyVersion("1.2.0.0")]
[assembly: AssemblyFileVersion("1.2.0.0")]

internal static class Desktop
{
    internal static bool Chinese { get { return CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "zh"; } }

    [DllImport("user32.dll")]
    private static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")]
    private static extern bool ShowWindowAsync(IntPtr window, int command);
    [DllImport("user32.dll")]
    private static extern bool IsIconic(IntPtr window);

    [STAThread]
    private static void Main()
    {
        bool first;
        string sid = WindowsIdentity.GetCurrent().User.Value;
        using (var instance = new Mutex(true, @"Local\RallyDesk.Desktop." + sid, out first))
        {
            if (!first)
            {
                int current = Process.GetCurrentProcess().Id;
                foreach (var process in Process.GetProcessesByName("RallyDesk"))
                {
                    using (process)
                    {
                        if (process.Id == current || process.MainWindowHandle == IntPtr.Zero) continue;
                        if (IsIconic(process.MainWindowHandle)) ShowWindowAsync(process.MainWindowHandle, 9);
                        SetForegroundWindow(process.MainWindowHandle);
                        break;
                    }
                }
                return;
            }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new DeskWindow());
        }
    }
}

internal sealed class DeskWindow : Form
{
    private const string Host = "rallydesk.example";
    private readonly WebView2 browser = new WebView2();

    internal DeskWindow()
    {
        Text = "RallyDesk";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(1366, 768);
        WindowState = FormWindowState.Maximized;
        browser.Dock = DockStyle.Fill;
        Controls.Add(browser);
        Shown += StartDesk;
    }

    private async void StartDesk(object sender, EventArgs args)
    {
        try
        {
            string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "RallyDesk", "WebView2");
            var environment = await CoreWebView2Environment.CreateAsync(null, data);
            if (IsDisposed || Disposing) return;
            await browser.EnsureCoreWebView2Async(environment);
            if (IsDisposed || Disposing) return;
            var core = browser.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping(Host, Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "site"),
                CoreWebView2HostResourceAccessKind.Deny);
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs e) {
                e.Handled = true;
                if (e.IsUserInitiated) OpenExternal(e.Uri);
            };
            core.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs e) {
                Uri target;
                if (Uri.TryCreate(e.Uri, UriKind.Absolute, out target) &&
                    target.Scheme == "https" && target.IsDefaultPort && target.Host == Host &&
                    target.AbsolutePath == "/index.html") return;
                e.Cancel = true;
                if (e.IsUserInitiated) OpenExternal(e.Uri);
            };
            core.Navigate("https://" + Host + "/index.html");
        }
        catch (Exception error)
        {
            if (IsDisposed || Disposing) return;
            bool missing = error is WebView2RuntimeNotFoundException;
            string message = missing
                ? (Desktop.Chinese ? "这台电脑缺少 Microsoft Edge WebView2 运行时。请安装微软的 Evergreen 独立安装包，再打开 RallyDesk。"
                                   : "Install the Microsoft Edge WebView2 Evergreen Standalone Runtime on this computer, then reopen RallyDesk.")
                : (Desktop.Chinese ? "无法打开 RallyDesk。" : "RallyDesk could not open.");
            MessageBox.Show(this, message + Environment.NewLine + error.Message, "RallyDesk",
                MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    private void OpenExternal(string url)
    {
        Uri target;
        if (!Uri.TryCreate(url, UriKind.Absolute, out target) ||
            !(target.Scheme == "https" || target.Scheme == "mailto") || target.Host == Host) return;
        try { Process.Start(new ProcessStartInfo(target.AbsoluteUri) { UseShellExecute = true }); }
        catch (System.ComponentModel.Win32Exception error)
        {
            MessageBox.Show(this, error.Message, "RallyDesk", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
    }
}
