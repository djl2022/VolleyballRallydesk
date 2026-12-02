"""Build the offline editions and version the installed web app's cache."""
import hashlib
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parent
dist = root / "dist"


def version_web_cache():
    worker = dist / "sw.js"
    current = worker.read_text(encoding="utf-8")
    version_pattern = r"(?m)^const RELEASE = '[^']+';"
    template, count = re.subn(version_pattern, "const RELEASE = 'BUILD';", current)
    if count != 1:
        raise ValueError("sw.js must declare one RELEASE version")
    assets = [dist / "index.html", dist / "manifest.webmanifest", *dist.glob("*.css"),
              *(p for p in dist.glob("*.js") if p != worker), *(dist / "app-icons").glob("*")]
    signature = hashlib.sha256(template.encode("utf-8"))
    for asset in sorted(assets, key=lambda p: p.relative_to(dist).as_posix()):
        name = asset.relative_to(dist).as_posix().encode("utf-8")
        content = asset.read_bytes() if asset.suffix == ".png" else asset.read_text(encoding="utf-8").encode("utf-8")
        signature.update(name + b"\x00" + hashlib.sha256(content).digest())
    release = re.sub(version_pattern, f"const RELEASE = '{signature.hexdigest()[:16]}';", current)
    if release != current:
        worker.write_text(release, encoding="utf-8")


downloads = dist / "downloads"
downloads.mkdir(exist_ok=True)
html = (dist / "index.html").read_text(encoding="utf-8")
html = re.sub(r"\s*<!-- pwa:start -->.*?<!-- pwa:end -->", "", html, flags=re.S)
html = html.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-standalone>')
for stylesheet in ("style.css", "matrix.css", "player-chart.css", "transfer.css"):
    css = (dist / stylesheet).read_text(encoding="utf-8")
    html = html.replace(f'<link rel="stylesheet" href="{stylesheet}">', "<style>" + css + "</style>")


def inline_script(match):
    source = (dist / match.group(1)).read_text(encoding="utf-8")
    return "<script>" + re.sub(r"</script", r"<\\/script", source, flags=re.I) + "</script>"


html = re.sub(r'<script src="([\w.-]+)"></script>', inline_script, html)
page = downloads / "RallyDesk.html"
page.write_bytes(html.encode("utf-8"))
english_page = downloads / "RallyDesk-EN.html"
english_html = html.replace('<html lang="zh-CN" data-standalone>',
                            '<html lang="en" data-standalone data-default-lang="en">', 1)
english_page.write_bytes(english_html.encode("utf-8"))

instructions = """RallyDesk 排球技术台

单人使用
双击 RallyDesk.html 即可离线记分。首次打开是示例局，可直接试点。
双击 RallyDesk-EN.html 可直接打开英文界面。在同一页面点 English 或中文即可切换并继续记录当前分。
正式开赛点工作台顶部「新建比赛」，沿用或填写名单，选好双方，再点「下一步 → 开始新比赛」。确认页可备份当前比赛 TXT。
两队上下排列，15 项技术计数全部可见。计数格左键加 1，右键减 1，最低为 0。右键减一也可撤销。
每个有效回合，双方合计最多一次发球、一次一传。点 ACE 或发球失误会自动记一次发球；若同一球员已有单独的发球总数，直接补上结果即可。
一传在失误、不到位、到位、完美到位四档中择一，自动记一次一传。旧备份中的半到位归入不到位。
设置轮次时选择先发球队、双方六名首发及可选自由人。普通发球会自动归到当前发球员，接发队得分后轮转。普通发球须在确认本分前给对方记一次一传。ACE 可直接确认，发球失误时不能记一传。
在下一分录入前，点下场球员行末的「换人」选择上场者。统计包括首发和实际换上场的球员。未记录轮次的旧局根据已有技术动作识别上场球员。
一传失误只记录一传质量。接过网后还能继续打时，照常录入后续动作。发球下网或出界仍判接发队得分。球员姓名后的「净得分」为本人直接得分减直接失分。
进攻得分或失误／被拦死会自动增加一次进攻。进攻被防起或拦回后继续打，单点进攻总数。同一分可以有多次进攻。
右键减去结果会一并减去对应的一次尝试。要撤回刚才整个操作，点「撤销一次」。
在「触网等犯规」列给犯规队员点一次，比分自动记给对方。
Enter 确认当前分并进入下一分。错点可撤销或切换「修正 −1」。
左栏可以回看并修正任意一分。下方「球员技术统计」列出每位球员的进攻、一传、拦网得分、防守起球数和发球得分（ACE）。各项分别高亮本局或整场的领先球员，并列最高同时高亮。一传到位率为「到位＋完美到位」次数除以一传总数，尚未接发球时显示「—」。

同一 Wi-Fi / 局域网多人共记
1. 将压缩包完整解压到可写目录。主持人电脑需有 Python 3.8 或更高版本，其他设备只需浏览器。
2. Windows 双击「启动联机.cmd」。也可在解压目录运行 python rallydesk_server.py，macOS / Linux 可运行 python3 rallydesk_server.py。
3. 主持人在打开的页面操作，把终端中「同一局域网的记录员打开」后面的完整链接发给队友。手机和电脑连接同一网络，浏览器打开该链接。
4. 如果队友连接失败，核对终端中的局域网地址和端口，确保主机允许 Python 在专用网络上接收入站连接。
5. 记录员可分工点选同一分，例如分别负责两队。约定一人按 Enter，其他人会跟随进入下一分。正在回看历史的记录员可留在原分。
6. 保持主持人窗口开启。关掉再启动会读取同目录下的 RallyDesk-data.json，恢复房间与比赛。打开房间链接的队友可以编辑，请发给本场记录员。

备份与交接
手机可从「数据管理」导出整场或本局 TXT，作为文件发送。接收人点「导入 TXT / JSON 备份」选择文件并确认，或在「按局汇总整场比赛」中添加多个文件。
单文件版保存在当前浏览器，局域网版保存在主持人电脑。要换设备或切换模式，在「数据管理」导出 JSON，并在目标端导入。
手机上可以用「分享整场比赛码」或「分享本局比赛码」把数据发到聊天。接收人用「粘贴比赛码」预览并确认替换，或在「按局汇总整场比赛」里逐份粘贴。
CSV 逐局、逐球员列出全部 15 项统计，以及进攻成功率、进攻效率、一传到位率和一传效率。

各自记录不同的局，赛后合成一场比赛
一个人可以记录多局，每局记完点「结束本局」，再点「新建局」记录下一局。若提前结束了某局，在逐分导航中选中它，点「继续本局」从原比分续记。
从「数据管理 → 导出比赛备份 · JSON」可以一次导出本机记录的全部局，发送给汇总人。如只想发送一局，可选「导出本局 · JSON」。
汇总人在「数据管理 → 按局汇总整场比赛」中添加这些文件，也可以加入当前设备的记录。核对队名、比分，勾选所需各局并按真实顺序填写目标局号。
队名和同队球员代号一致时会自动对应。有不同写法时，在对照框中选择对应的球队或球员；真正新增的球员可以保留为独立球员。不同队的同号球员分别统计。
选择「下载合并 JSON」可另存整场比赛。选择「打开合并结果」并确认后，可查看局分、逐局比分及全场球队和个人累计数据，也可导出整场统计 CSV。
点球员统计表的指标标题可查看双方球员的排名条形图。整场统计显示球员在各局担任过的位置。已关联的跨队球员在图中合并为一人。一传效率 =（到位＋完美到位－一传失误）÷ 一传总数 × 100%。该球员接发次数为零时，此项显示「—」。
进行中、平分和未录完最后一分的局也可以导入或合并后继续记录。整场统计 CSV 包含逐局球队、逐局球员和整场合计。「数据管理 → 导出本局技术统计 · CSV」可只导出当前局。球员换边时，在整场报告底部用「设置跨队球员」对应两边的代号；「双面间谍」按两边合计次数计算个人效率。
"""
english_instructions = """RallyDesk · Volleyball Stats
© 2026 daijl22@mails.tsinghua.edu.cn

Score offline
Open RallyDesk-EN.html in a browser. Use the demo to try the controls. Select New match at the top, use existing rosters or enter new ones, choose the teams, then select Next. Back up the previous match if needed and confirm Start new match. Select New set to add a set. Choose Resume set in Point history to keep scoring a finished set.
Click a cell to add one. Right-click to subtract one, or use Correct −1 on a touchscreen. Recording an outcome also counts the attempt. Each rally allows one serve and one reception. A regular serve requires an opposing reception. An ace can be recorded on its own. A service error ends the rally.
Choose the first serving team, six starting positions for each team and optionally a libero. A regular serve counts automatically for the server. The receiving team rotates when it wins the rally. Between rallies choose Substitute on the outgoing player's row. Reports list the starters and players who entered. For older sets without rotations, participation is determined from recorded actions.
Press Enter to confirm a point. Point history lets you review or correct earlier rallies. Player statistics includes attack and reception figures, block points, digs and aces. The set and match reports highlight each metric’s leaders across both teams, including ties. Positive reception percentage counts good and perfect passes out of all receptions.
Use the language button to switch between English and Chinese while keeping your place in the same match.
Net points is the first figure after each player's name and equals direct points won minus direct points lost. A reception error can remain in play. If the ball is overpassed and play continues, keep recording the rally.

Score together over Wi-Fi
Extract the ZIP into a writable folder on the host computer. The host needs Python 3.8 or newer. Other devices need a browser and access to the same local network.
On Windows, double-click Start LAN.cmd. On macOS or Linux, run python3 rallydesk_server.py --lang en. Share the room link shown in the terminal with your scorers. Keep the host running while everyone scores. The host saves the room to RallyDesk-data.json.
Multiple scorers can record the same rally. Choose one person to advance to the next point. Each device can use its preferred language.

Combine sets recorded separately
For a file handoff, choose Export match · TXT or Export this set · TXT under Match data. Send the resulting file. The recipient can choose Import TXT / JSON backup, or Add TXT / JSON backups in the merge window.
On a phone, open Match data and choose Share match code or Share this set’s code. Send the text in chat. The recipient can use Paste match code to preview and restore it, or paste each scorer’s code in Merge sets into a match.
Select a metric heading in the player table to open its ranking chart. The match report lists every position recorded for each player. Players linked across teams appear once in the match chart with combined totals. Reception efficiency = (good + perfect passes − reception errors) ÷ total receptions × 100%. A dash means the player has no receptions.
Sets can also be imported or merged mid-match, including a tied score or an unfinished rally. The match CSV includes per-set team and player statistics. Match data can export one set’s stats as CSV. Choose Edit player links in the match report to combine a player's stats across both teams. The original team keeps its stats in each set.
Each scorer can record multiple sets, finish each set, then export a match backup or a single set from Match data. On the collecting device, choose Merge sets into a match, add the JSON files, and assign their actual set numbers. Teams and player codes that match are linked automatically. Review any differing names in the matching dialog. Download the merged JSON or open the match to see the report and export CSV statistics.
"""
launcher = """@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 goto pythoncmd
py -3 rallydesk_server.py
goto done
:pythoncmd
python rallydesk_server.py
:done
pause
"""
english_launcher = launcher.replace("rallydesk_server.py", "rallydesk_server.py --lang en")
members = {
    page.name: page.read_bytes(),
    english_page.name: english_page.read_bytes(),
    "rallydesk_server.py": (root / "联机记分.py").read_text(encoding="utf-8").encode("utf-8"),
    "使用说明.txt": instructions.encode("utf-8-sig"),
    "README-English.txt": english_instructions.encode("utf-8-sig"),
    "启动联机.cmd": launcher.replace("\n", "\r\n").encode("ascii"),
    "Start LAN.cmd": english_launcher.replace("\n", "\r\n").encode("ascii"),
}
with ZipFile(downloads / "RallyDesk-LAN.zip", "w") as archive:
    for name, content in members.items():
        info = ZipInfo(name)  # A fixed timestamp keeps unchanged builds reproducible.
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        archive.writestr(info, content, compress_type=ZIP_DEFLATED)

version_web_cache()
