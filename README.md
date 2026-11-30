# RallyDesk · 排球技术统计台

RallyDesk 是给场边记录员用的中英双语排球记分台。每一分独立录入，两队球员上下排列。点接发队员的「到位」就同时记入一次一传，点攻手的「进攻得分」就同时记入一次进攻并判分。按 Enter 进入下一分，球队和个人数据随之累计。

**[中文图解使用说明书](docs/user-guide.zh-CN.md) · [English user guide](docs/user-guide.en.md)**

## 选一个版本开始

| 你们怎样记录 | 打开什么 | 数据保存在哪里 |
| --- | --- | --- |
| 一个人在场边记 | [中文离线版](dist/downloads/RallyDesk.html) 或 [English offline edition](dist/downloads/RallyDesk-EN.html) | 当前浏览器。换设备或移动文件前，先导出 JSON 备份 |
| 几个人同时记同一分 | [局域网多人包](dist/downloads/RallyDesk-LAN.zip) | 主持人电脑。其他人通过同一 Wi-Fi 打开房间链接 |
| 每人各记不同的完整局 | 各自使用离线版，结束后导出 JSON | 汇总人在「数据管理 → 按局汇总整场比赛」中指定局号 |

**第一次从 GitHub 下载**，点上表的文件链接，在文件页点 **Download raw file**（下载按钮）。HTML 保存到电脑后双击即可使用，无需安装 Python。首次打开有示例局可供练习。正式比赛从「数据管理 → 从空白名单开始正式记录」进入，保存两队名单后点「新建局」。

![RallyDesk 中文工作台，左侧显示逐分比分，右侧按球队上下排列录入格](docs/images/desk-zh.png)

## 在场边记一分

例如 A 队普通发球，B 队接发到位，随后 B 队扣球得分。在对应球员行依次点 **A 发球队员的「发球 · 总数」→ B 接球队员的「一传 · 到位」→ B 攻手的「进攻 · 得分」**，再按 **Enter**。这会产生一次发球、一次到位一传、一次进攻和 B 队的一分。误点可以右键减一，触屏可用「修正 −1」。

每分两队合计最多一次发球和一次一传，同一分可以记录多次进攻、起球和拦回。普通发球漏记对方一传时，确认本分会提示补录。左侧可回看和修改历史分，下方可查球队和个人表现。

| 指标 | 算法 |
| --- | --- |
| 进攻成功率 | 进攻得分 ÷ 进攻总数 |
| 进攻效率 | （进攻得分 − 进攻失误或被拦死次数）÷ 进攻总数 |
| 一传到位率 | （到位次数 + 完美到位次数）÷ 一传总数 |

## English quick start

RallyDesk records volleyball statistics one rally at a time. Both rosters stay on screen. Download the [English offline edition](dist/downloads/RallyDesk-EN.html) using **Download raw file**, then open the saved HTML in your browser. The demo is ready to try. For a real match, choose **Match data → Start with empty rosters**, enter your teams and select **New set**.

Click a player's stat to add one, right-click to subtract one, and press **Enter** to confirm the point. You can switch between English and Chinese while keeping your place. The [illustrated user guide](docs/user-guide.en.md) covers scoring, corrections, player percentages, backups and merging sets from separate devices.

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

## 作者 / Author

© 2026 Jiale Dai · [daijiale2022@gmail.com](mailto:daijiale2022@gmail.com)
