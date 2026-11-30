# RallyDesk scorer’s guide

[Project README](../README.md) · [中文使用指南](user-guide.zh-CN.md)

## Open the scoring desk

For one scorer, open **RallyDesk-EN.html** in your browser. The first visit opens a demo set you can try immediately. On a Chinese screen, choose **English** above the scoreboard. You can switch languages during a match and keep the current rally.

For several people scoring the **same rally**, use the [shared LAN room](#score-together-in-a-lan-room). If people are recording **different sets** on their own devices, each can use the offline edition and [combine the sets afterward](#combine-sets-recorded-on-different-devices).

![English match desk with scoreboard, point history and both teams’ entry rows](images/desk-en.png)

## Enter your teams and start a set

1. From the demo, open **Match data → Start with empty rosters → Enter first team**. Saving the first new team replaces the demo and its records. To keep any of those records, use **Export match backup · JSON** first.
2. Enter a **Team name**. For each player, enter a **Player code** and select a **Position**. A jersey number, initials or nickname all work. Use a unique code within each team. Opponents may use the same number.
3. Choose **+ Add player** for another row. To enter a whole lineup, choose **Paste roster**, enter one player per line and choose **Add to roster**. For example, paste `07 S` on one line and `11 OH` on the next.
4. Use **+ Add team** for the other roster, then **Save rosters**. Choose **New set**, select **Team A** and **Team B**, and choose **Start set**. You can keep more teams in the list and choose a different matchup for a later set.

The position codes are **S** for setter, **OH** for outside hitter, **OPP** for opposite, **MB** for middle blocker, **L** for libero and **DS** for defensive specialist. Edits under **Teams** apply to newly created sets. Each existing set keeps the roster it started with.

![English team management screen showing player codes and positions](images/roster-en.png)

## Record one rally

Each row belongs to a player. Each click adds one to the cell for the **current rally**. Suppose Blue 07 serves to Orange 12, Orange attacks, Blue digs, then Blue wins the rally on a counterattack. These five clicks capture the play.

| Player | Click | What RallyDesk records |
| --- | --- | --- |
| Blue 07 | **Serve → Total** | One serve in play |
| Orange 12 | **Reception → Good** | One good pass and one reception |
| Orange 11 | **Attack → Total** | One attack that Blue keeps in play |
| Blue 04 | **Defense → Dig** | One dig |
| Blue 09 | **Attack → Kill** | One kill, one attack attempt and the point for Blue |

Check **Point winner** and the scoreboard, then press **Enter** or choose **Next point**. A fresh entry grid opens for the next rally. Earlier counts remain in the set totals.

| When the play is… | What to click |
| --- | --- |
| An ace or service error | Choose **Serve → Ace** or **Error**. The serve is included. An ace can be confirmed on its own. A service error ends the rally with no reception. |
| A regular serve | Record the server’s **Total** and the opponent’s reception before confirming. Choose **Error**, **Poor**, **Good** or **Perfect** for the pass. Each outcome includes the reception. |
| An attack that scores, goes out, hits the net or is blocked for a point | Choose **Attack → Kill** or **Error / blocked**. Each adds one attack attempt. Use **Attack → Total** for each separate attack that stays in play. |
| A block | Choose **Block → Point** for a stuff block. Choose **Touch** when the block keeps the rally alive. |
| A net touch or other fault | Choose **Faults → Fault** on the offending player’s row. The opponent gets the point. |

Across both teams, each rally allows one serve and one reception. If you entered a bare serve or reception first, you can add the outcome on that same player’s row. Recording an ace and the opponent’s reception error still awards only one point. For a referee’s decision, choose **Award point**, then the team. **Use automatic scoring** returns that rally to the winner inferred from its entries.

## Fix a count and finish the set

- **Undo** reverses your last available click, including its linked attempt. To subtract a specific count, right-click its cell. On a touchscreen, choose **Correct −1**, tap the cell, then choose **Exit −1 mode**. Subtracting an outcome also subtracts one attempt.
- To change a serve or reception attributed to the wrong player, remove the original entry first. If it has a recorded outcome, subtract that outcome. Then enter the correct player and result.
- Under **Point history**, choose the set and rally to correct. Its entry grid reopens, and the score progression and totals update as you edit. An unresolved rally needs a scoring action, an error or a manual point winner.
- After the final rally, choose **Finish set** and confirm. The trailing blank entry is removed. You can still review and correct a finished set. Choose **New set** for the next one.

## Read and export the statistics

Look below the entry grid for **Team totals**, **Attack performance** and **Player attack and reception**. The set totals include the current entries.

- **Attack success** is kills divided by all attack attempts.
- **Attack efficiency** is kills minus attack errors and attacks blocked for a point, divided by all attack attempts. A blocked ball that stays in play is a continuing attack.
- **Positive reception %** is good plus perfect passes, divided by all receptions. A dash means there were no attempts for that percentage.

For example, four kills and two attack errors on ten attempts give 40% attack success and 20% efficiency. Select the info icon next to **Attack performance** to see the formulas and sources.

![Set statistics showing the teams’ results and each player’s attack success, attack efficiency and positive reception percentage](images/stats-en.png)

Use **Match data → Export player stats · CSV** for a spreadsheet with one row per player per set. Use a JSON backup to resume scoring or transfer the rally history.

## Score together in a LAN room

1. On the host computer, extract **RallyDesk-LAN.zip** to a writable folder. The host needs Python 3.8 or newer. The other scorers need a browser and access to the same local network.
2. On Windows, double-click **Start LAN.cmd**. On macOS or Linux, open a terminal in the extracted folder and run `python3 rallydesk_server.py --lang en`.
3. The host’s window prints a link for **other scorers on the same network**. Send that complete link to your scorers, including the room token. Keep the host window open throughout the match. Each scorer can choose English or Chinese independently.
4. Divide up the entries and agree on one person to advance the point. For example, one scorer enters the serve and the other enters the reception. Both see the shared score. A scorer reviewing an earlier rally can stay there while the others advance.

If a teammate cannot open the room, check that the host is running, both devices are on the same network and the link contains the host’s LAN address. A link beginning with `127.0.0.1` opens on the host computer only. On Windows, the host firewall may need to allow Python on the private network. If the desk shows **Disconnected**, reconnect and check the shared counts before repeating a click.

## Combine sets recorded on different devices

1. Each scorer finishes their set and opens **Match data**. **Export this set · JSON** sends just the selected set. **Export match backup · JSON** includes every set on that device or in that room. One scorer can contribute several sets.
2. On the collecting device, choose **Match data → Merge sets into a match → Add JSON backups**. Use **Add current match** to include local records too. Select the sets from the same matchup, then assign **Match set no.** in actual playing order, starting at 1 with no gaps or repeats. Use **Number in listed order** if the displayed order is already correct.
3. Check the final scores. A set needs recorded rallies, valid entries and a winner. You can select a set still open in a backup if play actually finished. An empty trailing rally is ignored. Two copies of a set with the same ID cannot both be included.
4. Choose **Download merged JSON** to save a separate file, or **Open merged match** to view the report on this device. If names or player codes differ, the desk asks you to **Match team names** first and **Match player codes** next. Match the two teams even if one scorer listed them in reverse. Link each alias to the right player on that team, or choose **Keep as a new player**. For example, if `07` and `Alex` are the same athlete, link them and set their final code if desired. Opponents with the same code remain separate.
5. After matching aliases, choose **Confirm and download** or **Continue to open match**. To open the result, review the replacement prompt before choosing **Replace and open match**. In a LAN room this replaces the shared match for everyone. The **Match report** shows sets won, scores by set and match totals. **View this set’s rallies** opens a set for review. **Export match stats · CSV** exports the match report.

![English set merger showing source backups, set scores and match set numbers](images/merge-en.png)

Merging works on whole sets. To have two people record different skills within the same rally, use a shared LAN room during play.

## Back up or restore your work

Offline records are autosaved in the browser you used. Before changing device, browser or offline file location, use **Match data → Export match backup · JSON**. On the destination, choose **Import match backup**, select the JSON file, check the team and set counts, then choose **Import and replace**. Export the destination’s existing records first if you want to keep them.

A LAN host also saves the room in **RallyDesk-data.json** beside its server program. Restart the host from that same folder to reopen the room. For a handoff to another scorer, share a JSON backup exported from **Match data**. If you see **Save failed** in offline mode, export a backup while the current match is still open.
