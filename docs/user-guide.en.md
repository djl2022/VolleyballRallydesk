# RallyDesk scorer’s guide

[Project README](../README.md) · [中文使用指南](user-guide.zh-CN.md)

## Open the scoring desk

For one scorer, open **RallyDesk-EN.html** in your browser. The first visit opens a demo set you can try immediately. On a Chinese screen, choose **English** above the scoreboard. You can switch languages during a match and keep the current rally.

For several people scoring the **same rally**, use the [shared LAN room](#score-together-in-a-lan-room). If people are recording **different sets** on their own devices, each can use the offline edition and [combine the sets afterward](#combine-sets-recorded-on-different-devices).

![English match desk with scoreboard, point history and both teams’ entry rows](images/desk-en.png)

## Enter your teams and start a set

1. Select **New match** at the top. Choose **Use existing rosters** to go straight to team selection, or **Enter new rosters** to build a new list.
2. Enter a **Team name**. For each player, enter a **Player code** and select a **Position**. A jersey number, initials or nickname all work. Use a unique code within each team. Opponents may use the same number.
3. Choose **+ Add player** for another row. To enter a whole lineup, choose **Paste roster**, enter one player per line and choose **Add to roster**. For example, paste `07 S` on one line and `11 OH` on the next.
4. Use **+ Add team** for the other roster, then **Save rosters**. Select **Team A** and **Team B** and choose **Next**. Choose **Back up current match · TXT** if you want to keep the old records. **Start new match** replaces the desk with Set 1 at 0–0. In a LAN room this switches the match for all scorers. Use **New set** to add a set later.

The position codes are **S** for setter, **OH** for outside hitter, **OPP** for opposite, **MB** for middle blocker, **L** for libero and **DS** for defensive specialist. Edits under **Teams** apply to newly created sets. Each existing set keeps the roster it started with.

For each set choose the team serving first, then assign six starters per team. P1 is right back, P2–P4 run across the front from right to left, P5 is left back and P6 is middle back. You may designate a libero from the remaining roster. The same player serves again if the serving team wins. When the receiving team wins it rotates, moving its previous P2 to P1 to serve.

Rows stay in starting lineup order throughout the set. On a side-out the **Serve** marker moves to the new server’s row. A substitute takes the outgoing player’s row.

Between rallies, choose **Substitute** on the outgoing player's row. The replacement inherits that slot in the service order. Use the same control to bring the designated libero into the back row. When the libero would move to the front row or serve, the original player returns automatically. The set statistics include starters and everyone who entered, even with zero touches. For older sets without a lineup, the report can identify players only by their recorded actions.

![English team management screen showing player codes and positions](images/roster-en.png)

## Record one rally

Each row belongs to a player. Each click adds one to the cell for the **current rally**. Suppose Blue 07 serves to Orange 12, Orange attacks, Blue digs, then Blue wins the rally on a counterattack. With rotations enabled, these four clicks capture the play.

| Player | Click | What RallyDesk records |
| --- | --- | --- |
| Blue 07 | Automatic | One serve in play |
| Orange 12 | **Reception → Good** | One good pass and one reception |
| Orange 11 | **Attack → Total** | One attack that Blue keeps in play |
| Blue 04 | **Defense → Dig** | One dig |
| Blue 09 | **Attack → Kill** | One kill, one attack attempt and the point for Blue |

Check **Point winner** and the scoreboard, then press **Enter** or choose **Next point**. A fresh entry grid opens for the next rally. Earlier counts remain in the set totals.

| When the play is… | What to click |
| --- | --- |
| An ace or service error | Choose **Serve → Ace** for an ace. If the serve goes into the net or lands out, choose **Serve → Error**. The opponent gets the point immediately and there is no reception to enter. Both outcomes include the serve. |
| A regular serve | With rotations enabled, enter the opponent’s reception before confirming. In a manually scored set also enter the server’s **Total**. Choose **Error**, **Poor**, **Good** or **Perfect** for the pass. Each outcome includes the reception. |
| An attack that scores, goes out, hits the net or is blocked for a point | Choose **Attack → Kill** or **Error / blocked**. Each adds one attack attempt. Use **Attack → Total** for each separate attack that stays in play. |
| A block | Choose **Block → Point** for a stuff block. Choose **Touch** when the block keeps the rally alive. |
| A net touch or other fault | Choose **Faults → Fault** on the offending player’s row. The opponent gets the point. |

Across both teams, each rally allows one serve and one reception. If you entered a bare serve or reception first, you can add the outcome on that same player’s row.

**After a reception error, follow the rally.** Suppose Orange 12 mishandles a serve and a teammate saves the ball. Click **Reception → Error** for 12. The point stays pending. If Orange 07 then scores a kill, click **Attack → Kill** for 07. Orange wins the point and 12 keeps the reception error without losing a net point. If Blue actually serves an ace, **Serve → Ace** can settle the rally on its own. When the scorer can also identify the receiver whose error directly lost the point, record that error too. The scoreboard advances once. If the reception error is the only outcome you recorded and it directly ended the rally, choose **Award point** and select the opponent. **Use automatic scoring** returns the rally to the winner inferred from its entries.

## Fix a count and finish the set

- **Undo** reverses your last available click, including its linked attempt. To subtract a specific count, right-click its cell. On a touchscreen, choose **Correct −1**, tap the cell, then choose **Exit −1 mode**. Subtracting an outcome also subtracts one attempt.
- To change a serve or reception attributed to the wrong player, remove the original entry first. If it has a recorded outcome, subtract that outcome. Then enter the correct player and result.
- Under **Point history**, choose the set and rally to correct. Its entry grid reopens, and the score progression and totals update as you edit. A lone reception error leaves the point pending until you record the rally-ending play or manually award the point.
- After the final rally, choose **Finish set** and confirm. To continue scoring the same set, select it in Point history and choose **Resume set**. The existing score and rallies carry over. The set counts toward sets won again when it is finished. Choose **New set** for the next one.

## Read and export the statistics

Look below the entry grid for **Team totals**, **Attack performance** and **Player statistics**. Each player has separate **Kills** and **Attack attempts** columns. The **Block points** column counts blocks that immediately win the rally. **Digs** shows how many opponents’ attacks the player kept in play, and **Aces** shows how many points they won directly on serve. Six good or perfect passes out of eight receptions give 8 under **Total receptions** and 75% under **Positive reception %**. The set view includes the current rally. The match report totals the sets in the merged match.

**Highest across both teams (ties included)** compares all players from both teams, one column at a time. A diamond and a tinted background mark every player tied for the lead. In the screenshot, Luca and Nova each served one ace. Everyone else served none, so both players’ **Aces** cells are marked. A count column with all zeros has no mark. Percentage rankings include everyone with at least one relevant attempt, even at 0% or with negative attack efficiency. If the only two attackers have efficiencies of −25% and −50%, the mark goes to −25%. Players with no attempts show a dash and are excluded from that percentage ranking.

- **Attack success** is kills divided by all attack attempts.
- **Attack efficiency** is kills minus attack errors and attacks blocked for a point, divided by all attack attempts. A blocked ball that stays in play is a continuing attack.
- **Positive reception %** is good plus perfect passes, divided by all receptions.
- **Reception efficiency** is (good passes + perfect passes − reception errors) divided by all receptions, shown as a percentage. With three good passes, two perfect passes, one error and two poor passes, positive reception is 5 ÷ 8 = 62.5% and reception efficiency is (5 − 1) ÷ 8 = 50%. An error counts for reception efficiency even if a teammate saves the ball. Both percentages show a dash when the player has no receptions.

For example, four kills and two attack errors on ten attempts give 40% attack success and 20% efficiency. Select the info icon next to **Attack performance** to see the formulas and sources.

**Net points**, beside the player’s name, equals kills plus block points plus aces, minus points the player directly lost. Debits include service errors, attacks hit out or into the net or blocked for a point, faults that cost a point and receptions that directly lose the rally. Two kills, one ace and one serve out give 2 net points. A mishandled serve that a teammate saves leaves that total at 2. The comparison includes players with at least one point won or lost, so a zero or negative total can lead the column.

Each rally can add or subtract at most one net point per player, based on the actual winner and the direct scoring or losing play. For example, a winning block gives the blocker one net point and costs the blocked attacker one when you record both actions. A referee-awarded point with no individual action counts toward the team’s score alone. Older backups keep confirmed points that were originally awarded from a reception error alone, without assigning a personal debit from that record.

![Set statistics with net points next to player names, followed by attack, reception, block, dig and ace figures. Diamonds mark the highest values.](images/stats-en.png)

Use **Match data → Export player stats · CSV** for a spreadsheet with net points, skill counts and percentages for each player in each set. Use a TXT or JSON backup to resume scoring or transfer the rally history.

## Score together in a LAN room

1. On the host computer, extract **RallyDesk-LAN.zip** to a writable folder. The host needs Python 3.8 or newer. The other scorers need a browser and access to the same local network.
2. On Windows, double-click **Start LAN.cmd**. On macOS or Linux, open a terminal in the extracted folder and run `python3 rallydesk_server.py --lang en`.
3. The host’s window prints a link for **other scorers on the same network**. Send that complete link to your scorers, including the room token. Keep the host window open throughout the match. Each scorer can choose English or Chinese independently.
4. Divide up the entries and agree on one person to advance the point. For example, one scorer enters the serve and the other enters the reception. Both see the shared score. A scorer reviewing an earlier rally can stay there while the others advance.

If a teammate cannot open the room, check that the host is running, both devices are on the same network and the link contains the host’s LAN address. A link beginning with `127.0.0.1` opens on the host computer only. On Windows, the host firewall may need to allow Python on the private network. If the desk shows **Disconnected**, reconnect and check the shared counts before repeating a click.

## Combine sets recorded on different devices

**Send a TXT attachment.** Open **Match data → Export match · TXT** or **Export this set · TXT**, then send the downloaded `.txt` file as a chat attachment. On the receiving phone, save the attachment and open **Match data → Import TXT / JSON backup**. Pick the file from **Recent** or the folder where you saved it, review the teams and set count, then choose **Import and replace**. Confirming in a LAN room replaces the match for everyone.

**Send a match code in chat.** On the sending phone, open **Match data → Share match code** or **Share this set’s code**. Copy the entire text and send it to the next scorer. To resume the match, choose **Match data → Paste match code → Preview match**, check the teams and set count, then choose **Import and replace**. In a LAN room, confirming replaces the record for everyone. You can also paste the full text of an existing JSON backup.

To combine several scorers’ records, open **Merge sets into a match → Paste match code** and add one message at a time. You can include files and the current match in the same merge.

If a full match is too long for one chat message, split its code in the sharing window and send each part. The recipient can add the parts in any order in the same paste window. Once all parts arrive, the match can be previewed with its set order and cross-team player links intact.

1. Each scorer finishes their set and opens **Match data**. **Export this set · TXT** sends just the selected set. **Export match · TXT** includes every set on that device or in that room. One scorer can contribute several sets.
2. On the collecting device, choose **Match data → Merge sets into a match → Add TXT / JSON backups**. Use **Add current match** to include local records too. Select the sets from the same matchup, then assign **Match set no.** in actual playing order, starting at 1 with no gaps or repeats. Use **Number in listed order** if the displayed order is already correct.
3. Check the score and status for each set. You can include a new set at 0–0, a tied set, or a set with a rally still being entered. Open sets can resume after merging. Only finished sets with a winner count toward sets won. Choose one copy of each set.
4. Choose **Download merged TXT** or **Download merged JSON** to save the combined record as a separate file, or **Open merged match** to view the report on this device. If names or player codes differ, the desk asks you to **Match team names** first and **Match player codes** next. Match the two teams even if one scorer listed them in reverse. Link each alias to the right player on that team, or choose **Keep as a new player**. For example, if `07` and `Alex` are the same athlete, link them and set their final code if desired. Opponents with the same code remain separate.
5. After matching aliases, choose **Confirm and download** or **Continue to open match**. To open the result, review the replacement prompt before choosing **Replace and open match**. In a LAN room this replaces the shared match for everyone. The **Match report** shows sets won, scores by set and match totals. **View this set’s rallies** opens a set for review. **Export match stats · CSV** exports the match report.

![English set merger showing source backups, set scores and match set numbers](images/merge-en.png)

On a desktop, the **Match report** shows **Team summary** on the left and **Player statistics** grouped by team on the right. The positions beside each player’s code come from that team’s set rosters. In the example below, Sea Breeze wins 2–1. The **Block points** row on the left shows eight for Sea Breeze and twelve for Embers. Read the **Block points** column on the right to see who scored them. On a narrow phone screen, scroll down from the team totals to the player tables.

![Match statistics comparing Sea Breeze and Embers totals on the left, with player statistics grouped by team on the right](images/match-report-en.png)

**Click a metric heading to compare players.** Choose **Reception efficiency** or another heading in **Player statistics** to open its chart. On a narrow screen, choose **Player comparison**, then select the **Statistic**. A set’s player table opens a chart for that set. The default order is **High to low**, so **Service errors** puts players with the most errors first. Players with no relevant attempts show a dash for that percentage and appear last in either order. Choose **Back to stats** to return to the table.

The match chart combines roster entries confirmed under **Edit player links** into one row. In the chart below, Jay also played as J07. Across 11 receptions, Jay had five good passes, two perfect passes and one error, giving a combined reception efficiency of 6 ÷ 11 ≈ 54.55%. Other players keep separate rows, even when opponents share a jersey number. Under each player’s name, positions are listed by team in the order they first appeared on its set rosters. Jay played OH and MB for Sea Breeze and S for Embers.

![Match reception efficiency chart with player values, rostered positions and team affiliation, including one linked player who represented both teams](images/match-chart-en.png)

Merging works on whole sets. To have two people record different skills within the same rally, use a shared LAN room during play.

**Per-set CSV.** The match CSV lists each set’s score and status, then net points, skill counts and percentages for each team and player in that set, followed by match totals. For one set alone, open it and choose **Match data → Export this set’s stats · CSV**.

**Players on both teams.** If one person plays for Blue as 07 and for Orange as Alex, select **Review players who represented both teams** during the merge or **Edit player links** at the bottom of the match report. Pair the two roster entries. Each set still credits the team the player represented. The report and CSV combine that person’s totals at the end. Two kills on two attempts for Blue and two on eight attempts for Orange give four kills on ten attempts overall (40%). Full TXT and JSON backups preserve the links.

**Combined net points** adds the points the player won for either team, then subtracts the points they directly lost for either team. In the screenshot, three kills and one attack error give the linked player 2 combined net points.

![Linked roster entries showing combined net points, attack percentages and positive reception percentage](images/cross-team-en.png)

## Back up or restore your work

Offline records are autosaved in the browser you used. Before changing device, browser or offline file location, open **Match data** and choose **Export match · TXT** or **Export match backup · JSON**. On the destination, choose **Import TXT / JSON backup**, select the saved file, check the team and set counts, then choose **Import and replace**. Export the destination’s existing records first if you want to keep them.

A LAN host also saves the room in **RallyDesk-data.json** beside its server program. Restart the host from that same folder to reopen the room. For a handoff to another scorer, share a TXT or JSON backup exported from **Match data**. If you see **Save failed** in offline mode, export a backup while the current match is still open.
