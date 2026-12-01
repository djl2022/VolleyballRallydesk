#ifndef Stage
  #error "Build with build.ps1"
#endif

[Setup]
AppId={{A7E81BE2-F8BC-4FE8-85D3-EF03727C9517}
AppName=RallyDesk
AppVersion=1.2.0
AppContact=daijl22@mails.tsinghua.edu.cn
DefaultDirName={localappdata}\Programs\RallyDesk
DefaultGroupName=RallyDesk
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
MinVersion=10.0
WizardStyle=modern
Compression=lzma2
SolidCompression=yes
OutputDir={#Output}
OutputBaseFilename=RallyDesk-Setup
SetupIconFile={#Stage}\RallyDesk.ico
UninstallDisplayIcon={app}\RallyDesk.exe
CreateUninstallRegKey=WithShellIntegration
RestartApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "chinesesimplified"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[Files]
Source: "{#Stage}\RallyDesk.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Stage}\Microsoft.Web.WebView2.Core.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Stage}\Microsoft.Web.WebView2.WinForms.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Stage}\WebView2Loader.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Stage}\WebView2-LICENSE.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Stage}\site\index.html"; DestDir: "{app}\site"; Flags: ignoreversion

[Icons]
Name: "{group}\RallyDesk"; Filename: "{app}\RallyDesk.exe"; Check: WithShellIntegration

[Run]
Filename: "{app}\RallyDesk.exe"; Description: "{cm:LaunchProgram,RallyDesk}"; Flags: nowait postinstall skipifsilent

[Code]
// Keep the normal uninstaller available when testing in an isolated directory.
// Program registration and shell shortcuts are the only optional integration.
function WithShellIntegration: Boolean;
var I: Integer;
begin
  Result := True;
  for I := 1 to ParamCount do
    if CompareText(ParamStr(I), '/NOINTEGRATION') = 0 then
    begin
      Result := False;
      Exit;
    end;
end;
