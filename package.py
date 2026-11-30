"""Build the HTML and the LAN distribution using Python's standard library."""
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent
dist = root / "dist"
downloads = dist / "downloads"
downloads.mkdir(exist_ok=True)
html = (dist / "index.html").read_text(encoding="utf-8")
html = html.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-standalone>')
for stylesheet in ("style.css", "matrix.css"):
    css = (dist / stylesheet).read_text(encoding="utf-8")
    html = html.replace(f'<link rel="stylesheet" href="{stylesheet}">', "<style>" + css + "</style>")


def inline_script(match):
    source = (dist / match.group(1)).read_text(encoding="utf-8")
    return "<script>" + re.sub(r"</script", r"<\\/script", source, flags=re.I) + "</script>"


html = re.sub(r'<script src="([\w.-]+)"></script>', inline_script, html)
page = downloads / "RallyDesk.html"
page.write_text(html, encoding="utf-8")
english_page = downloads / "RallyDesk-EN.html"
english_page.write_text(html.replace('<html lang="zh-CN" data-standalone>',
                                     '<html lang="en" data-standalone data-default-lang="en">', 1), encoding="utf-8")

instructions = """RallyDesk 排球技术台

单人使用
双击 RallyDesk.html 即可离线记分。首次打开是示例局，可直接试点。
双击 RallyDesk-EN.html 可直接打开英文界面。在同一页面点 English 或中文即可切换并继续记录当前分。
正式比赛从「数据管理 → 从空白名单开始正式记录」开始，填好名单后点「新建局」。
两队上下排列，15 项技术计数全部可见。计数格左键加 1，右键减 1，最低为 0。右键减一也可撤销。
每个有效回合，双方合计最多一次发球、一次一传。点 ACE 或发球失误会自动记一次发球；若同一球员已有单独的发球总数，直接补上结果即可。
一传在失误、不到位、到位、完美到位四档中择一，自动记一次一传。旧备份中的半到位归入不到位。
普通发球须在确认本分前给对方记一次一传。可以先记发球，也可以先记一传。ACE 可直接确认，发球失误时不能记一传。
进攻得分或失误／被拦死会自动增加一次进攻。进攻被防起或拦回后继续打，单点进攻总数。同一分可以有多次进攻。
右键减去结果会一并减去对应的一次尝试。要撤回刚才整个操作，点「撤销一次」。
在「触网等犯规」列给犯规队员点一次，比分自动记给对方。
Enter 确认当前分并进入下一分。错点可撤销或切换「修正 −1」。
左栏可以回看并修正任意一分。录入表下方显示整局累计、两队及每名球员的进攻成功率和效率。球员一传到位率按该球员的「到位＋完美到位」次数除以一传总数计算，尚未接发球时显示「—」。

同一 Wi-Fi / 局域网多人共记
1. 将压缩包完整解压到可写目录。主持人电脑需有 Python 3.8 或更高版本，其他设备只需浏览器。
2. Windows 双击「启动联机.cmd」。也可在解压目录运行 python rallydesk_server.py，macOS / Linux 可运行 python3 rallydesk_server.py。
3. 主持人在打开的页面操作，把终端中「同一局域网的记录员打开」后面的完整链接发给队友。手机和电脑连接同一网络，浏览器打开该链接。
4. 如果队友连接失败，核对终端中的局域网地址和端口，确保主机允许 Python 在专用网络上接收入站连接。
5. 记录员可分工点选同一分，例如分别负责两队。约定一人按 Enter，其他人会跟随进入下一分。正在回看历史的记录员可留在原分。
6. 保持主持人窗口开启。关掉再启动会读取同目录下的 RallyDesk-data.json，恢复房间与比赛。打开房间链接的队友可以编辑，请发给本场记录员。

备份与交接
单文件版保存在当前浏览器，局域网版保存在主持人电脑。要换设备或切换模式，在「数据管理」导出 JSON，并在目标端导入。
CSV 逐局、逐球员列出全部 15 项统计，以及进攻成功率、进攻效率和一传到位率。

各自记录不同的局，赛后合成一场比赛
一个人可以记录多局，每局记完点「结束本局」，再点「新建局」记录下一局。
从「数据管理 → 导出比赛备份 · JSON」可以一次导出本机记录的全部局，发送给汇总人。如只想发送一局，可选「导出本局 · JSON」。
汇总人在「数据管理 → 按局汇总整场比赛」中添加这些文件，也可以加入当前设备的记录。核对队名、比分，勾选所需各局并按真实顺序填写目标局号。
队名和同队球员代号一致时会自动对应。有不同写法时，在对照框中选择对应的球队或球员；真正新增的球员可以保留为独立球员。不同队的同号球员分别统计。
选择「下载合并 JSON」可另存整场比赛。选择「打开合并结果」并确认后，可查看局分、逐局比分及全场球队和个人累计数据，也可导出整场统计 CSV。
"""
english_instructions = """RallyDesk · Volleyball Stats
© 2026 Jiale Dai · daijiale2022@gmail.com

Score offline
Open RallyDesk-EN.html in a browser. Use the demo to try the controls. For a new match, open Match data and select Start with empty rosters. Add your teams, then choose New set.
Click a cell to add one. Right-click to subtract one, or use Correct −1 on a touchscreen. Recording an outcome also counts the attempt. Each rally allows one serve and one reception. A regular serve requires an opposing reception. An ace can be recorded on its own. A service error ends the rally.
Press Enter to confirm a point. Point history lets you review or correct earlier rallies. The tables below the entry area show team and individual stats. Positive reception percentage counts good and perfect passes out of all receptions.
Use the language button to switch between English and Chinese while keeping your place in the same match.

Score together over Wi-Fi
Extract the ZIP into a writable folder on the host computer. The host needs Python 3.8 or newer. Other devices need a browser and access to the same local network.
On Windows, double-click Start LAN.cmd. On macOS or Linux, run python3 rallydesk_server.py --lang en. Share the room link shown in the terminal with your scorers. Keep the host running while everyone scores. The host saves the room to RallyDesk-data.json.
Multiple scorers can record the same rally. Choose one person to advance to the next point. Each device can use its preferred language.

Combine sets recorded separately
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
with ZipFile(downloads / "RallyDesk-LAN.zip", "w", ZIP_DEFLATED) as archive:
    archive.write(page, page.name)
    archive.write(english_page, english_page.name)
    archive.write(root / "联机记分.py", "rallydesk_server.py")
    archive.writestr("使用说明.txt", instructions.encode("utf-8-sig"))
    archive.writestr("README-English.txt", english_instructions.encode("utf-8-sig"))
    archive.writestr("启动联机.cmd", launcher.replace("\n", "\r\n").encode("ascii"))
    english_launcher = launcher.replace("rallydesk_server.py", "rallydesk_server.py --lang en")
    archive.writestr("Start LAN.cmd", english_launcher.replace("\n", "\r\n").encode("ascii"))
