# RallyDesk · 排球技术统计台

RallyDesk 是给场边记录员用的中英双语排球记分台。
每一分独立录入，两队球员上下排列。部分数据统计之间已经实现联动，例如当发球得分时，会自动增加一次发球总数。
建议使用鼠标操作，左键+1，右键-1.
按 Enter 进入下一分，球队和个人数据随之累计。

**[中文图解使用说明书](docs/user-guide.zh-CN.md) · [English user guide](docs/user-guide.en.md)**

GitHub Pages 的生产入口是 `dist/index.html`。部署成功后，[在线记分台](https://djl2022.github.io/VolleyballRallydesk/) 默认使用中文，[English](https://djl2022.github.io/VolleyballRallydesk/?lang=en) 从英文界面开始。

## 网页版和比赛数据
目前支持 json/txt/纯文本 形式分享数据。

手机传整场数据时，在「数据管理」点 **导出整场 · TXT**，把下载的 `.txt` 文件发给队友。只交接正在查看的一局可选 **导出本局 · TXT**。接收人在 **导入 TXT / JSON 备份** 中选择文件，核对队伍和局数后确认。各人分局记录时，汇总人可在 **按局汇总整场比赛 → 添加 TXT / JSON 备份** 中混选两种文件，并直接下载合并 TXT。

**手机接力记分**：在「数据管理」选择「分享整场比赛码」或「分享本局比赛码」，复制后发给队友。对方打开「数据管理 → 粘贴比赛码」，预览队伍和局数再确认导入。如果是各记不同局，在「按局汇总整场比赛」里逐份粘贴并分配局号。比赛码包含当次分享的名单和逐分记录，可以通过聊天直接交接。

在线版在浏览器中完成记分、图表、按局合并、JSON 导入导出和 CSV 导出。比赛保存在**当前设备、当前浏览器、当前网站地址**的本地存储中。在原网站或离线文件中通过「数据管理 → 导出比赛备份 · JSON」保存旧比赛，再在新地址导入。在支持安装的浏览器里，从「数据管理 → 安装 RallyDesk」查看安装方法和离线状态。

GitHub Pages 只托管静态文件。多人同时编辑同一分需要主持人在自己的电脑上启动下载包中的 Python 局域网服务，队员打开主持人提供的房间地址。该服务在主持人电脑保存 `RallyDesk-data.json`。多人各记不同局、赛后通过 JSON 合并可直接使用网页版。

## 发布到 GitHub Pages

1. 仓库管理员在 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 推送更新到 `main`。如先前部署时尚未启用 Pages，进入 **Actions → Deploy RallyDesk to GitHub Pages → Run workflow**，选择 `main` 重新运行。
3. 工作流运行 `python3 package.py`，检查子路径、离线资源及下载包后，仅上传 `dist/`。在部署任务的 `github-pages` 环境链接打开线上网站。

本地可依次运行 `python package.py` 和 `python scripts/check_pages.py` 检查发布产物。`docs/` 包含图解手册；`platforms/` 保留 Android 和 Windows 的封装源码及构建脚本。Pages 的部署流程只构建网页与下载资料，不运行桌面安装器，也不需要移动应用签名密钥。

## 选一个版本开始

| 你们怎样记录 | 打开什么 | 数据保存在哪里 |
| --- | --- | --- |
| 一个人在场边记 | [中文离线版](dist/downloads/RallyDesk.html) 或 [English offline edition](dist/downloads/RallyDesk-EN.html) | 当前浏览器。换设备或移动文件前，先导出 JSON 备份 |
| 几个人同时记同一分 | [局域网多人包](dist/downloads/RallyDesk-LAN.zip) | 主持人电脑。其他人通过同一 Wi-Fi 打开房间链接 |
| 每人各记不同的局 | 各自使用离线版，可在局间或局中导出 JSON | 汇总人在「数据管理 → 按局汇总整场比赛」中指定局号，进行中的局可以继续记 |

**第一次从 GitHub 下载**，点上表的文件链接，在文件页点 **Download raw file**（下载按钮）。HTML 保存到电脑后双击即可使用，无需安装 Python。首次打开有示例局可供练习。正式开赛点工作台顶部的「新建比赛」，沿用或填写名单，选好双方后点「下一步」。可先下载旧比赛的 TXT 备份，再确认「开始新比赛」。同场加一局点「新建局」。提前结束了一局时，在逐分导航选择那一局，点「继续本局」，从原比分接着记。

![RallyDesk 中文工作台，左侧显示逐分比分，右侧按球队上下排列录入格](docs/images/desk-zh.png)

## 在场边记一分

建队时填全体球员。开局时选先发球队，并为双方指定 1 至 6 号位的首发和可选自由人。记分台会标出本分发球员，普通发球自动计一次。例如 A 队发球，B 队接发到位后扣球得分，只需点 **B 接球队员的「一传 · 到位」→ B 攻手的「进攻 · 得分」**，再按 **Enter**。B 队获得发球权，原 2 号位转到 1 号位发球。

两分之间，点下场球员行末的「换人」选择替补或自由人。球员统计列出首发和已经上过场的替补，未设轮次的旧局按已记录的技术动作识别球员。

每分两队合计最多一次发球和一次一传，同一分可以记录多次进攻、起球和拦回。普通发球漏记对方一传时，确认本分会提示补录。左侧可回看和修改历史分，下方可查球队和个人表现。

一传失误后球仍在打时，继续记录下一次触球。发球下网或出界仍直接给接发队一分。球员名后的第一项「净得分」等于本人直接得分减本人直接失分，接过网后继续打的一传不扣个人净得分。

「球员技术统计」还列出每个人的拦网得分、防守起球数和发球得分（ACE）。本局和整场报告各自比较双方球员，每一项的最高值会高亮，并列最高会同时标出。

在电脑上打开合并后的「整场统计」，左侧可对照两队的技术合计，右侧可按队查看每位球员的数据。报告可导出包含逐局球队、逐局球员和整场合计的 CSV。如果队员在不同局换边打，在报告底部点「设置跨队球员」，将两边的代号对应起来。「双面间谍」会累计这个人的两边数据，每局的技术统计仍归当局球队。

| 指标 | 算法 |
| --- | --- |
| 进攻成功率 | 进攻得分 ÷ 进攻总数 |
| 进攻效率 | （进攻得分 − 进攻失误或被拦死次数）÷ 进攻总数 |
| 一传到位率 | （到位次数 + 完美到位次数）÷ 一传总数 |
| 一传效率 | （到位次数 + 完美到位次数 − 一传失误次数）÷ 一传总数 |

这四项都显示为百分比，相应尝试次数为 0 时显示「—」。一传效率会扣去每次一传失误，包括球被队友救回的情况。在本局或整场的球员表中点击指标列名，可在图中比较双方球员。整场图把已确认的跨队球员合成一条，并汇总其各局名单中登记的位置。

## English quick start

For a file handoff on a phone, choose **Match data → Export match · TXT** or **Export this set · TXT** and send the downloaded file. The recipient can open it with **Import TXT / JSON backup**, or combine it with other files under **Merge sets into a match → Add TXT / JSON backups**.

To hand off a match by phone, open **Match data → Share match code** or **Share this set’s code** and send the text in chat. The recipient can use **Paste match code** to preview and restore the match, or add each scorer’s code under **Merge sets into a match**.

RallyDesk records volleyball statistics one rally at a time. Both rosters stay on screen. Download the [English offline edition](dist/downloads/RallyDesk-EN.html) using **Download raw file**, then open the saved HTML in your browser. Choose **New match** at the top to use existing rosters or enter new ones. Select the two teams, choose **Next**, back up the previous match if needed and confirm **Start new match**. Use **New set** for another set in the same match. To keep scoring a finished set, select it in Point history and choose **Resume set**.

Choose the first serving team and six starters in court positions 1–6 per side, with an optional libero. A regular serve is counted automatically. On a side-out the receiving team rotates and its previous P2 serves. Use **Substitute** on the outgoing player's row between rallies. The player table includes the starters and substitutes who entered. For older sets it uses recorded actions as evidence of participation.

Click a player's stat to add one, right-click to subtract one, and press **Enter** to confirm the point. You can switch between English and Chinese while keeping your place. The [illustrated user guide](docs/user-guide.en.md) covers scoring, corrections, player percentages, backups and merging sets from separate devices.

**Player statistics** includes block points, digs and aces. Both the set view and the match report highlight the highest value for each metric across both teams, including ties.

**Net points** appears next to each player's name. It counts points directly won minus points directly lost. A reception error on a live overpass leaves the rally open. A service error still awards the point to the receiving team.

You can merge a set in progress and continue scoring. On a computer, the match report shows team totals on the left and individual players grouped by team on the right. The match CSV includes team and player rows for each set. In the match report, choose **Edit player links** to combine the personal statistics of a player who represented both teams.

**Reception efficiency** is (good passes + perfect passes − reception errors) divided by total receptions, shown as a percentage. With no receptions it shows a dash. Click a metric heading in a set or match player table to compare both teams’ players in a chart. In the match chart, a confirmed player who represented both teams appears once, with their rostered positions across the sets.

For live scoring with other people, extract the [LAN edition](dist/downloads/RallyDesk-LAN.zip) on one computer. On Windows, open `Start LAN.cmd`. On macOS or Linux, run `python3 rallydesk_server.py --lang en` from the extracted folder. The host needs Python 3.8 or later. Scorers on the same network open the room link in their browsers. Anyone with that link can edit the match.

## 从源码运行 / Run from source

从仓库根目录执行以下命令，预览地址为 `http://127.0.0.1:8000/`。英文入口为 `http://127.0.0.1:8000/?lang=en`。This serves the single-device web app locally.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

修改 `dist/` 中的页面、样式和脚本后，运行打包命令。It rebuilds both self-contained HTML editions and the LAN ZIP in `dist/downloads/` using only the Python standard library. Use `python3` on systems where that is the Python 3 command.

```sh
python package.py
```

## 联系方式 / Contact

© 2026 [daijl22@mails.tsinghua.edu.cn](mailto:daijl22@mails.tsinghua.edu.cn)
